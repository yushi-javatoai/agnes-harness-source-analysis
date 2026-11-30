import { createContext, useContext } from 'react';
import type { Overview } from './data/types';

export type RepoMeta = Overview['repo'] | null;
export const RepoMetaContext = createContext<RepoMeta>(null);
export const useRepoMeta = () => useContext(RepoMetaContext);

export type SourceKind = 'file' | 'dir' | 'package';

export function buildGitHubUrl(
  repo: RepoMeta,
  path: string,
  options: {
    kind?: SourceKind;
    lineStart?: number | null;
    lineEnd?: number | null;
  } = {},
) {
  if (!repo?.repoUrl) return null;
  const ref = repo.sourceCommit || 'main';
  const cleanPath = path.replace(/\\/g, '/').replace(/^\/+/, '').replace(/\/+$/, '');
  if (!cleanPath) return null;
  const encodedPath = cleanPath.split('/').map(encodeURIComponent).join('/');
  const isDirectory = options.kind === 'dir' || options.kind === 'package' || /\/$/.test(path);
  const action = isDirectory ? 'tree' : 'blob';
  const base = `${repo.repoUrl.replace(/\/$/, '')}/${action}/${ref}/${encodedPath}`;
  if (isDirectory || !options.lineStart) return base;
  const end = options.lineEnd && options.lineEnd !== options.lineStart ? `-L${options.lineEnd}` : '';
  return `${base}#L${options.lineStart}${end}`;
}

export function sourceLocation(path: string, lineStart?: number | null, lineEnd?: number | null) {
  if (!lineStart) return path;
  return `${path}:${lineStart}${lineEnd && lineEnd !== lineStart ? `-${lineEnd}` : ''}`;
}
