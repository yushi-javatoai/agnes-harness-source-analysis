import { useMemo } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Panel,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import type { DiagramData, DiagramNodeData } from '../data/types';

const KIND_LABELS: Record<string, string> = {
  system: '子系统',
  actor: '参与者',
  process: '进程',
  store: '存储',
  external: '外部端点',
  device: '设备',
  network: '网络',
  host: '工作站',
  initial: '起点',
  state: '状态',
  final: '终点',
  runtime: '运行时',
  service: '服务',
  component: '组件',
  business: '业务模块',
  database: '数据库',
  gateway: '网关',
};

function kindLabel(kind?: string) {
  if (!kind) return '节点';
  return KIND_LABELS[kind] ?? kind;
}

function DiagramNodeView({ data }: NodeProps) {
  const node = data as unknown as DiagramNodeData;
  const compact = (node.size?.width ?? 200) < 80 || (node.size?.height ?? 200) < 70;
  const kind = node.kind ?? 'system';
  return (
    <div
      className={`graph-node kind-${kind} ${compact ? 'is-compact' : ''}`}
      role="group"
      aria-label={`${node.label}，${kindLabel(kind)}`}
    >
      <Handle type="target" position={Position.Top} className="graph-handle" />
      <Handle type="source" position={Position.Bottom} className="graph-handle" />
      <Handle type="target" position={Position.Left} id="left" className="graph-handle" />
      <Handle type="source" position={Position.Right} id="right" className="graph-handle" />
      {compact ? (
        <span className="graph-node__compact-label">{node.label}</span>
      ) : (
        <>
          <div className="graph-node__top">
            <span className="graph-node__kind">{kindLabel(kind)}</span>
            {node.module ? <span className="graph-node__module">{node.module}</span> : null}
          </div>
          <strong className="graph-node__label">{node.label}</strong>
          {node.subtitle ? <span className="graph-node__subtitle">{node.subtitle}</span> : null}
          {node.facts?.length ? (
            <span className="graph-node__facts">{node.facts.length} 条事实 · 点击查看</span>
          ) : null}
        </>
      )}
    </div>
  );
}

function GroupBackgroundView({ data }: NodeProps) {
  const group = data as unknown as { label: string; kind?: string };
  return (
    <div className={`graph-group kind-${group.kind ?? 'default'}`} aria-hidden="true">
      <span>{group.label}</span>
    </div>
  );
}

const nodeTypes = {
  diagramNode: DiagramNodeView,
  groupBackground: GroupBackgroundView,
};

const EDGE_COLORS: Record<string, string> = {
  call: '#4F5BD5',
  sync: '#4F5BD5',
  network: '#2C7F8C',
  transition: '#8A4F9E',
  data: '#3C8C5A',
  approval: '#C77B35',
  event: '#7A6A58',
};

export function DiagramCanvas({
  diagram,
  mode,
  onSelect,
  height = 620,
  reading = false,
}: {
  diagram: DiagramData;
  mode: 'light' | 'dark';
  onSelect?: (node: DiagramNodeData) => void;
  height?: number;
  reading?: boolean;
}) {
  const nodes = useMemo<Node[]>(() => {
    const groupNodes: Node[] = diagram.groups.map((group) => ({
      id: `group:${group.id}`,
      type: 'groupBackground',
      position: group.position,
      data: { label: group.label, kind: group.kind },
      style: { width: group.size.width, height: group.size.height },
      draggable: false,
      selectable: false,
      focusable: false,
      zIndex: -10,
    }));
    const diagramNodes: Node[] = diagram.nodes.map((node) => ({
      id: node.id,
      type: 'diagramNode',
      position: node.position,
      data: node as unknown as Record<string, unknown>,
      style: {
        width: node.size?.width ?? 230,
        minHeight: node.size?.height ?? 92,
        height: node.size?.height,
      },
      draggable: false,
      selectable: true,
    }));
    return [...groupNodes, ...diagramNodes];
  }, [diagram]);

  const edges = useMemo<Edge[]>(() => {
    return diagram.edges.map((edge) => {
      const color = EDGE_COLORS[edge.kind ?? ''] ?? (mode === 'dark' ? '#5E6A7A' : '#9A9384');
      return {
        id: edge.id,
        source: edge.source,
        target: edge.target,
        label: edge.label,
        type: 'smoothstep',
        animated: edge.kind === 'call' || edge.kind === 'sync',
        className: `graph-edge edge-${edge.kind ?? 'default'}`,
        style: { stroke: color, strokeWidth: edge.kind === 'approval' ? 2 : 1.6 },
        labelStyle: {
          fill: mode === 'dark' ? '#C9D2DF' : '#4D5360',
          fontSize: 11,
          fontFamily: '"JetBrains Mono", "Cascadia Code", Consolas, monospace',
        },
        labelBgStyle: {
          fill: mode === 'dark' ? '#111821' : '#FBF9F3',
          fillOpacity: 0.92,
        },
        labelBgPadding: [6, 4] as [number, number],
        markerEnd: { type: MarkerType.ArrowClosed, color, width: 16, height: 16 },
      };
    });
  }, [diagram.edges, mode]);

  const kinds = useMemo(() => {
    const set = new Set(diagram.nodes.map((node) => node.kind ?? 'system'));
    return Array.from(set);
  }, [diagram.nodes]);

  return (
    <div className={`diagram-canvas diagram-${diagram.type}`} style={{ height }}>
      <ReactFlow
        key={`${diagram.id}-${reading ? 'reading' : 'overview'}`}
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable
        fitView={!reading}
        defaultViewport={reading ? { x: 48, y: 72, zoom: 0.95 } : undefined}
        fitViewOptions={{
          padding: 0.1,
          maxZoom: 1.12,
          nodes: diagram.nodes.map((node) => ({ id: node.id })),
        }}
        minZoom={0.15}
        maxZoom={1.8}
        onNodeClick={(_, node) => {
          if (node.type === 'diagramNode') onSelect?.(node.data as unknown as DiagramNodeData);
        }}
        proOptions={{ hideAttribution: false }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={22}
          size={1.2}
          color={mode === 'dark' ? '#26303D' : '#D8D2C2'}
        />
        <Controls showInteractive={false} />
        <MiniMap
          pannable
          zoomable
          nodeStrokeWidth={2}
          maskColor={mode === 'dark' ? 'rgba(6,9,13,.62)' : 'rgba(244,241,232,.62)'}
          nodeColor={(node) => {
            const kind = (node.data as { kind?: string }).kind ?? 'system';
            const colors: Record<string, string> = {
              system: '#4F5BD5',
              actor: '#2C7F8C',
              process: '#C77B35',
              store: '#3C8C5A',
              external: '#7A6A58',
              device: '#8A4F9E',
              initial: '#171B21',
              final: '#171B21',
              runtime: '#2C7F8C',
            };
            return colors[kind] ?? '#7A6A58';
          }}
        />
        <Panel position="bottom-left" className="graph-legend">
          <span className="graph-legend__title">节点类型</span>
          {kinds.map((kind) => (
            <span key={kind} className="graph-legend__item">
              <i className={`legend-dot kind-${kind}`} />
              {kindLabel(kind)}
            </span>
          ))}
        </Panel>
        <Panel position="top-right" className="graph-counter">
          {diagram.nodes.length} 节点 · {diagram.edges.length} 边
        </Panel>
      </ReactFlow>
    </div>
  );
}
