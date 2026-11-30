import { useCallback, useEffect, useState } from 'react';
import type { DatasetKey, SearchEntry, SearchIndexResponse } from './types';

export const DATA_SOURCE: 'api' | 'static' =
  typeof __DATA_SOURCE__ === 'string'
    ? __DATA_SOURCE__
    : import.meta.env.DEV
      ? 'api'
      : 'static';

const PUBLIC_BASE = import.meta.env.BASE_URL;

export class DatasetError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = 'DatasetError';
  }
}

export async function loadDataset<T>(key: DatasetKey, signal?: AbortSignal): Promise<T> {
  const url = DATA_SOURCE === 'api' ? `/api/${key}` : `${PUBLIC_BASE}data/${key}.json`;
  const response = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) {
    throw new DatasetError(`加载 ${key} 失败（HTTP ${response.status}）`, response.status);
  }
  return (await response.json()) as T;
}

export async function searchEntries(query: string, signal?: AbortSignal): Promise<SearchEntry[]> {
  if (DATA_SOURCE === 'api') {
    const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal });
    if (!response.ok) throw new DatasetError(`搜索失败（HTTP ${response.status}）`, response.status);
    const payload = (await response.json()) as { entries: SearchEntry[] };
    return payload.entries;
  }
  const response = await fetch(`${PUBLIC_BASE}data/search-index.json`, { signal });
  if (!response.ok) throw new DatasetError(`搜索索引加载失败（HTTP ${response.status}）`, response.status);
  const payload = (await response.json()) as SearchIndexResponse;
  return payload.entries;
}

export interface DatasetState<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
  reload: () => void;
}

export function useDataset<T>(key: DatasetKey): DatasetState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    loadDataset<T>(key, controller.signal)
      .then((payload) => setData(payload))
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setError(cause instanceof Error ? cause : new Error(String(cause)));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [key, nonce]);

  const reload = useCallback(() => setNonce((value) => value + 1), []);
  return { data, loading, error, reload };
}

export function useDatasets(keys: DatasetKey[]): {
  data: Record<string, unknown>;
  loading: boolean;
  error: Error | null;
  reload: () => void;
} {
  const signature = keys.join('|');
  const [data, setData] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    Promise.all(keys.map(async (key) => [key, await loadDataset(key, controller.signal)] as const))
      .then((entries) => setData(Object.fromEntries(entries)))
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setError(cause instanceof Error ? cause : new Error(String(cause)));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, nonce]);

  const reload = useCallback(() => setNonce((value) => value + 1), []);
  return { data, loading, error, reload };
}
