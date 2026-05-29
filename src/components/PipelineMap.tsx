import React from 'react';
import { motion } from 'framer-motion';
import {
  BrainIcon,
  ClipboardListIcon,
  LayersIcon,
  CodeIcon,
  EyeIcon,
  RocketIcon,
  CheckIcon,
  ClockIcon,
  LockIcon,
  XIcon } from
'lucide-react';
export interface PipelineStage {
  id: string;
  name: string;
  status: 'completed' | 'active' | 'pending' | 'blocked';
}
export interface PipelineGate {
  status: 'approved' | 'pending' | 'rejected' | 'locked';
}
export interface PipelineData {
  stages: PipelineStage[];
  gates: PipelineGate[];
}
// Muted state palette — used for lines + pending/done states
const STATE = {
  done: '#4a8b6f',
  active: '#4a9eff',
  pending: '#475569',
  blocked: '#b14a4a',
  gateApproved: '#4a8b6f',
  gatePending: '#a07a3a',
  gateRejected: '#b14a4a',
  gateLocked: '#334155'
};
// Agent-specific accent colors — muted versions of the rich palette
// Only applied to the active stage so the screen has a touch of identity
// without going rainbow.
const AGENT_ACCENT: Record<string, string> = {
  PLANNER: '#4a9eff',
  PRODUCT: '#8b7ac2',
  ARCHITECT: '#4a8b6f',
  IMPLEMENTER: '#c08a3a',
  REVIEWER: '#b87a96',
  DEPLOY: '#4d9596' // muted teal
};
const STAGE_META: Record<
  string,
  {
    icon: React.ReactNode;
    label: string;
  }> =
{
  PLANNER: {
    icon: <BrainIcon className="w-4 h-4" />,
    label: 'PLANNER'
  },
  PRODUCT: {
    icon: <ClipboardListIcon className="w-4 h-4" />,
    label: 'PRODUCT'
  },
  ARCHITECT: {
    icon: <LayersIcon className="w-4 h-4" />,
    label: 'ARCHITECT'
  },
  IMPLEMENTER: {
    icon: <CodeIcon className="w-4 h-4" />,
    label: 'IMPL'
  },
  REVIEWER: {
    icon: <EyeIcon className="w-4 h-4" />,
    label: 'REVIEW'
  },
  DEPLOY: {
    icon: <RocketIcon className="w-4 h-4" />,
    label: 'DEPLOY'
  }
};
function GateNode({
  gate,
  x,
  y




}: {gate: PipelineGate;x: number;y: number;}) {
  const config = {
    approved: {
      color: STATE.gateApproved,
      icon: <CheckIcon className="w-2.5 h-2.5" />
    },
    pending: {
      color: STATE.gatePending,
      icon: <ClockIcon className="w-2.5 h-2.5" />
    },
    rejected: {
      color: STATE.gateRejected,
      icon: <XIcon className="w-2.5 h-2.5" />
    },
    locked: {
      color: STATE.gateLocked,
      icon: <LockIcon className="w-2.5 h-2.5" />
    }
  }[gate.status];
  return (
    <div
      className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
      style={{
        left: `${x}%`,
        top: y
      }}>
      
      <motion.div
        animate={
        gate.status === 'pending' ?
        {
          scale: [1, 1.12, 1],
          opacity: [0.85, 1, 0.85]
        } :
        {}
        }
        transition={{
          duration: 1.8,
          repeat: Infinity
        }}
        className="relative">
        
        <div
          className="w-7 h-7 flex items-center justify-center rotate-45 border"
          style={{
            backgroundColor: `${config.color}1a`,
            borderColor: `${config.color}b3`,
            boxShadow:
            gate.status !== 'locked' ? `0 0 8px ${config.color}55` : 'none'
          }}>
          
          <div
            className="-rotate-45"
            style={{
              color: config.color
            }}>
            
            {config.icon}
          </div>
        </div>
        <div
          className="absolute -bottom-5 left-1/2 -translate-x-1/2 font-mono text-[8px] tracking-widest whitespace-nowrap"
          style={{
            color: config.color
          }}>
          
          PTX
        </div>
      </motion.div>
    </div>);

}
function StageNode({
  stage,
  x,
  y,
  index





}: {stage: PipelineStage;x: number;y: number;index: number;}) {
  const meta = STAGE_META[stage.name] || STAGE_META.PLANNER;
  const agentAccent = AGENT_ACCENT[stage.name] || STATE.active;
  const isActive = stage.status === 'active';
  const isDone = stage.status === 'completed';
  const isBlocked = stage.status === 'blocked';
  // Active stage uses its agent accent. Done stages share a muted "done" color.
  // Pending = slate. Blocked = red.
  const color = isActive ?
  agentAccent :
  isDone ?
  STATE.done :
  isBlocked ?
  STATE.blocked :
  STATE.pending;
  return (
    <div
      className="absolute -translate-x-1/2 -translate-y-1/2 z-30"
      style={{
        left: `${x}%`,
        top: y
      }}>
      
      {/* Pulsing outer ring for active stage */}
      {isActive &&
      <>
          <motion.div
          animate={{
            scale: [1, 1.7, 1],
            opacity: [0.5, 0, 0.5]
          }}
          transition={{
            duration: 2.2,
            repeat: Infinity
          }}
          className="absolute inset-0 rounded-full border"
          style={{
            borderColor: color
          }} />
        
          <motion.div
          animate={{
            scale: [1, 2.0, 1],
            opacity: [0.3, 0, 0.3]
          }}
          transition={{
            duration: 2.2,
            repeat: Infinity,
            delay: 0.6
          }}
          className="absolute inset-0 rounded-full border"
          style={{
            borderColor: color
          }} />
        
        </>
      }

      <motion.div
        initial={{
          scale: 0
        }}
        animate={{
          scale: 1
        }}
        transition={{
          delay: index * 0.05
        }}
        className="relative w-11 h-11 rounded-full flex items-center justify-center border backdrop-blur-sm"
        style={{
          backgroundColor: isActive ?
          `${color}26` :
          isDone ?
          `${color}14` :
          isBlocked ?
          `${color}1a` :
          'rgba(15, 23, 42, 0.6)',
          borderColor: isActive ?
          color :
          isDone || isBlocked ?
          `${color}cc` :
          '#334155',
          boxShadow: isActive ? `0 0 12px ${color}66` : 'none',
          color: isActive || isDone ? color : isBlocked ? color : '#64748b'
        }}>
        
        {meta.icon}

        {/* Done checkmark badge */}
        {isDone &&
        <div
          className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full flex items-center justify-center border"
          style={{
            backgroundColor: '#0f172a',
            borderColor: color
          }}>
          
            <CheckIcon
            className="w-2 h-2"
            style={{
              color
            }}
            strokeWidth={3} />
          
          </div>
        }
      </motion.div>

      {/* Label */}
      <div
        className="absolute left-1/2 -translate-x-1/2 font-mono text-[9px] tracking-widest whitespace-nowrap"
        style={{
          top: '52px',
          color: isActive ?
          color :
          isDone ?
          '#94a3b8' :
          isBlocked ?
          color :
          '#475569'
        }}>
        
        {meta.label}
      </div>
    </div>);

}
function ConnectionLine({
  fromX,
  toX,
  y,
  status





}: {fromX: number;toX: number;y: number;status: 'done' | 'active' | 'pending';}) {
  const color =
  status === 'done' ?
  STATE.done :
  status === 'active' ?
  STATE.active :
  STATE.gateLocked;
  const opacity = status === 'pending' ? 0.5 : 0.9;
  return (
    <div
      className="absolute z-10"
      style={{
        left: `${fromX}%`,
        width: `${toX - fromX}%`,
        top: y - 1,
        height: 1.5,
        backgroundColor: color,
        opacity
      }} />);


}
export function PipelineMap({ data }: {data: PipelineData;}) {
  const { stages, gates } = data;
  const n = stages.length;
  const y = 56;
  const stageX = stages.map((_, i) => 6 + i * 88 / (n - 1));
  const gateX = gates.map((_, i) => (stageX[i] + stageX[i + 1]) / 2);
  return (
    <div className="relative w-full h-32">
      {stages.slice(0, -1).map((stage, i) => {
        const next = stages[i + 1];
        let lineStatus: 'done' | 'active' | 'pending' = 'pending';
        if (
        stage.status === 'completed' && (
        next.status === 'completed' || next.status === 'active'))
        {
          lineStatus = next.status === 'active' ? 'active' : 'done';
        } else if (stage.status === 'completed') {
          lineStatus = 'active';
        }
        return (
          <ConnectionLine
            key={i}
            fromX={stageX[i]}
            toX={stageX[i + 1]}
            y={y}
            status={lineStatus} />);


      })}

      {gates.map((gate, i) =>
      <GateNode key={i} gate={gate} x={gateX[i]} y={y} />
      )}

      {stages.map((stage, i) =>
      <StageNode key={stage.id} stage={stage} x={stageX[i]} y={y} index={i} />
      )}
    </div>);

}