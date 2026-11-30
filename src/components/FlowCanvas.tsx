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
import type { FlowData, FlowStep } from '../data/types';

interface FlowNodeData extends Record<string, unknown> {
  step: FlowStep;
  actorLabel: string;
  index: number;
}

const LANE_WIDTH = 300;
const NODE_WIDTH = 244;
const START_X = 96;
const START_Y = 108;
const GAP_Y = 116;

const TONE_COLORS: Record<string, string> = {
  indigo: '#4F5BD5',
  amber: '#C77B35',
  red: '#B04A4A',
};

function FlowStepView({ data }: NodeProps) {
  const { step, actorLabel, index } = data as unknown as FlowNodeData;
  return (
    <div className="flow-node" aria-label={`步骤 ${index + 1}：${step.label}`}>
      <Handle type="target" position={Position.Top} className="graph-handle" />
      <Handle type="source" position={Position.Bottom} className="graph-handle" />
      <div className="flow-node__head">
        <span className="flow-node__index">{String(index + 1).padStart(2, '0')}</span>
        <span className="flow-node__actor">{actorLabel}</span>
      </div>
      <strong className="flow-node__label">{step.label}</strong>
      <span className="flow-node__detail">{step.detail}</span>
      {step.sources?.length ? <span className="flow-node__meta">{step.sources.length} 条来源</span> : null}
    </div>
  );
}

function FlowLaneView({ data }: NodeProps) {
  const lane = data as unknown as { label: string; note: string };
  return (
    <div className="flow-lane" aria-hidden="true">
      <span className="flow-lane__label">{lane.label}</span>
      <span className="flow-lane__note">{lane.note}</span>
    </div>
  );
}

const nodeTypes = {
  flowStep: FlowStepView,
  flowLane: FlowLaneView,
};

export function FlowCanvas({
  flow,
  mode,
  onStepSelect,
  height = 620,
}: {
  flow: FlowData;
  mode: 'light' | 'dark';
  onStepSelect?: (step: FlowStep) => void;
  height?: number;
}) {
  const { nodes, edges } = useMemo(() => {
    const actorIndex = new Map(flow.actors.map((actor, index) => [actor.id, index]));
    const actorById = new Map(flow.actors.map((actor) => [actor.id, actor]));
    const stepIndex = new Map(flow.steps.map((step, index) => [step.id, index]));
    const totalHeight = START_Y + flow.steps.length * GAP_Y + 40;

    const laneNodes: Node[] = flow.actors.map((actor, index) => ({
      id: `lane:${actor.id}`,
      type: 'flowLane',
      position: { x: START_X + index * LANE_WIDTH - 24, y: 40 },
      data: { label: actor.label, note: actor.note },
      style: { width: LANE_WIDTH - 28, height: totalHeight },
      draggable: false,
      selectable: false,
      focusable: false,
      zIndex: -10,
    }));

    const stepNodes: Node[] = flow.steps.map((step, index) => {
      const lane = actorIndex.get(step.actor) ?? 0;
      const actor = actorById.get(step.actor);
      return {
        id: step.id,
        type: 'flowStep',
        position: { x: START_X + lane * LANE_WIDTH, y: START_Y + index * GAP_Y },
        data: { step, actorLabel: actor?.label ?? step.actor, index } satisfies FlowNodeData,
        style: { width: NODE_WIDTH },
        draggable: false,
        selectable: true,
      };
    });

    const sequential: Edge[] = flow.steps.slice(0, -1).map((step, index) => {
      const next = flow.steps[index + 1];
      return {
        id: `seq:${step.id}:${next.id}`,
        source: step.id,
        target: next.id,
        type: 'smoothstep',
        className: 'flow-edge flow-edge--seq',
        style: { stroke: mode === 'dark' ? '#556273' : '#9A9384', strokeWidth: 1.5 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: mode === 'dark' ? '#556273' : '#9A9384',
          width: 15,
          height: 15,
        },
      };
    });

    const branches: Edge[] = flow.branches.map((branch, index) => {
      const color = TONE_COLORS[branch.tone] ?? TONE_COLORS.indigo;
      const from = stepIndex.get(branch.from) ?? 0;
      const to = stepIndex.get(branch.to) ?? 0;
      return {
        id: `branch:${branch.from}:${branch.to}:${index}`,
        source: branch.from,
        target: branch.to,
        label: branch.label,
        type: 'smoothstep',
        className: `flow-edge flow-edge--${branch.tone}`,
        animated: branch.tone !== 'red',
        style: { stroke: color, strokeWidth: 1.8, strokeDasharray: '6 5' },
        labelStyle: {
          fill: color,
          fontSize: 11,
          fontFamily: '"JetBrains Mono", "Cascadia Code", Consolas, monospace',
        },
        labelBgStyle: { fill: mode === 'dark' ? '#111821' : '#FBF9F3', fillOpacity: 0.94 },
        labelBgPadding: [5, 3] as [number, number],
        markerEnd: { type: MarkerType.ArrowClosed, color, width: 16, height: 16 },
        zIndex: 4,
        data: { from, to },
      };
    });

    return { nodes: [...laneNodes, ...stepNodes], edges: [...sequential, ...branches] };
  }, [flow, mode]);

  return (
    <div className="diagram-canvas flow-canvas" style={{ height }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        nodesDraggable={false}
        nodesConnectable={false}
        fitView
        fitViewOptions={{
          padding: 0.1,
          maxZoom: 1.08,
          nodes: flow.steps.map((step) => ({ id: step.id })),
        }}
        minZoom={0.12}
        maxZoom={1.6}
        onNodeClick={(_, node) => {
          if (node.type === 'flowStep') onStepSelect?.((node.data as unknown as FlowNodeData).step);
        }}
        proOptions={{ hideAttribution: false }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={24}
          size={1.1}
          color={mode === 'dark' ? '#26303D' : '#D8D2C2'}
        />
        <Controls showInteractive={false} />
        <MiniMap
          pannable
          zoomable
          nodeStrokeWidth={2}
          maskColor={mode === 'dark' ? 'rgba(6,9,13,.62)' : 'rgba(244,241,232,.62)'}
        />
        <Panel position="bottom-left" className="graph-legend">
          <span className="graph-legend__title">分支</span>
          <span className="graph-legend__item">
            <i className="legend-dot tone-indigo" />主路径
          </span>
          <span className="graph-legend__item">
            <i className="legend-dot tone-amber" />人工 / 保留
          </span>
          <span className="graph-legend__item">
            <i className="legend-dot tone-red" />失败 / 拒绝
          </span>
        </Panel>
        <Panel position="top-right" className="graph-counter">
          {flow.steps.length} 步 · {flow.branches.length} 分支
        </Panel>
      </ReactFlow>
    </div>
  );
}
