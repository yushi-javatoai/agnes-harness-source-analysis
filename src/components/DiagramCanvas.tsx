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
  const short = !compact && (node.size?.height ?? 200) < 120;
  const kind = node.kind ?? 'system';
  return (
    <div
      className={`graph-node kind-${kind} ${compact ? 'is-compact' : ''} ${short ? 'is-short' : ''}`.trim()}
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
  call: '#C0481E',
  sync: '#C0481E',
  network: '#3E6B8F',
  transition: '#7D5A83',
  data: '#5B7A4A',
  approval: '#B5721F',
  event: '#8C8676',
};

export function DiagramCanvas({
  diagram,
  onSelect,
  height = 620,
  reading = false,
}: {
  diagram: DiagramData;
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
      const color = EDGE_COLORS[edge.kind ?? ''] ?? '#8C8676';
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
          fill: '#57544E',
          fontSize: 12.5,
          fontFamily: '"JetBrains Mono", "Cascadia Code", Consolas, monospace',
        },
        labelBgStyle: {
          fill: '#FFFDF8',
          fillOpacity: 0.94,
        },
        labelBgPadding: [6, 4] as [number, number],
        markerEnd: { type: MarkerType.ArrowClosed, color, width: 16, height: 16 },
      };
    });
  }, [diagram.edges]);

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
          color="#D8CEB6"
        />
        <Controls showInteractive={false} />
        <MiniMap
          pannable
          zoomable
          nodeStrokeWidth={2}
          maskColor="rgba(245,237,219,.68)"
          nodeColor={(node) => {
            const kind = (node.data as { kind?: string }).kind ?? 'system';
            const colors: Record<string, string> = {
              system: '#3E6B8F',
              actor: '#C0481E',
              process: '#9A3010',
              store: '#5B7A4A',
              external: '#8C8676',
              device: '#B5721F',
              initial: '#1C1C1C',
              final: '#1C1C1C',
              runtime: '#3E6B8F',
            };
            return colors[kind] ?? '#8C8676';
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
