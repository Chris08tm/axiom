import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  SearchIcon,
  FilterIcon,
  PlusIcon,
  TrendingUpIcon,
  GitBranchIcon,
  CheckCircleIcon,
  ClockIcon,
  AlertTriangleIcon } from
'lucide-react';
import { PipelineMap, PipelineData } from '../components/PipelineMap';
interface Feature {
  id: string;
  title: string;
  description: string;
  tasks: number;
  progress: number;
  priority: 'critical' | 'high' | 'medium' | 'low';
  currentAgent: string;
  status: 'active' | 'blocked' | 'done';
  pipeline: PipelineData;
}
const STAGES_TEMPLATE = [
'PLANNER',
'PRODUCT',
'ARCHITECT',
'IMPLEMENTER',
'REVIEWER',
'DEPLOY'];

function buildPipeline(progress: number, blocked = false): PipelineData {
  const stages = STAGES_TEMPLATE.map((name, i) => {
    let status: 'completed' | 'active' | 'pending' | 'blocked';
    if (blocked && i === progress) status = 'blocked';else
    if (i < progress) status = 'completed';else
    if (i === progress) status = 'active';else
    status = 'pending';
    return {
      id: `${name}-${i}`,
      name,
      status
    };
  });
  const gates = STAGES_TEMPLATE.slice(0, -1).map((_, i) => {
    let status: 'approved' | 'pending' | 'rejected' | 'locked';
    if (blocked && i === progress - 1) status = 'rejected';else
    if (i < progress - 1) status = 'approved';else
    if (i === progress - 1) status = 'approved';else
    if (i === progress) status = 'pending';else
    status = 'locked';
    return {
      status
    };
  });
  return {
    stages,
    gates
  };
}
const features: Feature[] = [
{
  id: 'FTR-001',
  title: 'User Authentication Flow',
  description:
  'OAuth2 + magic-link sign-in with session handoff to the gateway',
  tasks: 5,
  progress: 73,
  priority: 'high',
  currentAgent: 'IMPLEMENTER',
  status: 'active',
  pipeline: buildPipeline(3)
},
{
  id: 'FTR-002',
  title: 'Real-time Notifications',
  description: 'WebSocket fanout layer with per-user channel routing',
  tasks: 4,
  progress: 92,
  priority: 'critical',
  currentAgent: 'REVIEWER',
  status: 'active',
  pipeline: buildPipeline(4)
},
{
  id: 'FTR-003',
  title: 'PDF Export Pipeline',
  description: 'Server-side rendering of report bundles to signed S3 URLs',
  tasks: 3,
  progress: 45,
  priority: 'medium',
  currentAgent: 'ARCHITECT',
  status: 'active',
  pipeline: buildPipeline(2)
},
{
  id: 'FTR-004',
  title: 'Payment Webhook Handler',
  description:
  'Stripe + Adyen webhook ingestion with retry semantics — gate rejected',
  tasks: 6,
  progress: 38,
  priority: 'critical',
  currentAgent: 'IMPLEMENTER',
  status: 'blocked',
  pipeline: buildPipeline(3, true)
},
{
  id: 'FTR-005',
  title: 'Admin Analytics Dashboard',
  description: 'Cohort retention + revenue waterfall with drilldowns',
  tasks: 7,
  progress: 12,
  priority: 'low',
  currentAgent: 'PRODUCT',
  status: 'active',
  pipeline: buildPipeline(1)
},
{
  id: 'FTR-006',
  title: 'Dark Mode Toggle',
  description: 'System-aware theme switcher with persistent preference',
  tasks: 2,
  progress: 100,
  priority: 'low',
  currentAgent: 'DEPLOY',
  status: 'done',
  pipeline: buildPipeline(5)
}];

const PRIORITY_META = {
  critical: {
    label: 'CRITICAL',
    color: '#b14a4a'
  },
  high: {
    label: 'HIGH',
    color: '#c08a3a'
  },
  medium: {
    label: 'MEDIUM',
    color: '#4a9eff'
  },
  low: {
    label: 'LOW',
    color: '#64748b'
  }
};
const STATUS_META: Record<
  string,
  {
    color: string;
    label: string;
  }> =
{
  active: {
    color: '#4a9eff',
    label: 'IN PROGRESS'
  },
  blocked: {
    color: '#b14a4a',
    label: 'BLOCKED'
  },
  done: {
    color: '#4a8b6f',
    label: 'SHIPPED'
  }
};
const AGENT_ACCENT: Record<string, string> = {
  PLANNER: '#4a9eff',
  PRODUCT: '#8b7ac2',
  ARCHITECT: '#4a8b6f',
  IMPLEMENTER: '#c08a3a',
  REVIEWER: '#b87a96',
  DEPLOY: '#4d9596'
};
const KPIS = [
{
  label: 'IN FLIGHT',
  value: '6',
  icon: <GitBranchIcon className="w-3.5 h-3.5" />,
  color: '#4a9eff'
},
{
  label: 'SHIPPED TODAY',
  value: '8',
  icon: <CheckCircleIcon className="w-3.5 h-3.5" />,
  color: '#4a8b6f'
},
{
  label: 'PTX PENDING',
  value: '3',
  icon: <ClockIcon className="w-3.5 h-3.5" />,
  color: '#c08a3a'
},
{
  label: 'BLOCKED',
  value: '1',
  icon: <AlertTriangleIcon className="w-3.5 h-3.5" />,
  color: '#b14a4a'
},
{
  label: 'VELOCITY',
  value: '+24%',
  icon: <TrendingUpIcon className="w-3.5 h-3.5" />,
  color: '#8b7ac2'
}];

export function FeaturesPage() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [search, setSearch] = useState('');
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const formatTime = (date: Date) => {
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');
    const s = String(date.getSeconds()).padStart(2, '0');
    return `${h}:${m}:${s}`;
  };
  const filtered = features.filter(
    (f) =>
    f.title.toLowerCase().includes(search.toLowerCase()) ||
    f.id.toLowerCase().includes(search.toLowerCase())
  );
  return (
    <div className="w-full min-h-screen relative">
      {/* Screen corner brackets */}
      <div className="fixed top-4 left-4 w-12 h-12 border-l border-t border-cyan-dim/60 pointer-events-none z-50" />
      <div className="fixed top-4 right-4 w-12 h-12 border-r border-t border-cyan-dim/60 pointer-events-none z-50" />
      <div className="fixed bottom-4 left-4 w-12 h-12 border-l border-b border-cyan-dim/60 pointer-events-none z-50" />
      <div className="fixed bottom-4 right-4 w-12 h-12 border-r border-b border-cyan-dim/60 pointer-events-none z-50" />

      {/* Header */}
      <motion.header
        initial={{
          opacity: 0,
          y: -10
        }}
        animate={{
          opacity: 1,
          y: 0
        }}
        className="flex items-center justify-between px-6 pt-5 pb-4 relative z-20">
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div
              className="w-1.5 h-1.5 rounded-full bg-[#4a9eff] animate-pulse"
              style={{
                boxShadow: '0 0 6px #4a9eff'
              }} />
            
            <span className="font-mono text-xs tracking-[0.3em] uppercase text-white">
              CEREBRUM
            </span>
          </div>
          <div className="h-3 w-px bg-cyan-dim/50" />
          <nav className="flex items-center gap-1">
            <Link
              to="/"
              className="px-2.5 py-1 rounded text-[10px] font-mono tracking-widest uppercase text-cyan-soft/50 hover:text-cyan-soft hover:bg-bg-secondary/50 transition-colors">
              
              COMMAND
            </Link>
            <Link
              to="/features"
              className="px-2.5 py-1 rounded text-[10px] font-mono tracking-widest uppercase text-[#4a9eff] bg-[#4a9eff]/10 border border-[#4a9eff]/40">
              
              PIPELINE
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-4 text-[10px] font-mono tracking-wider">
          <span className="text-[#4a8b6f]">◉ ONLINE</span>
          <span className="text-cyan-soft/40">SESSION A7F2-9C3E</span>
          <span className="text-cyan-soft/80 tracking-widest">
            {formatTime(currentTime)}
          </span>
        </div>
      </motion.header>

      <div className="px-6 pb-8 max-w-[1400px] mx-auto">
        {/* Page intro */}
        <motion.div
          initial={{
            opacity: 0,
            y: 10
          }}
          animate={{
            opacity: 1,
            y: 0
          }}
          transition={{
            delay: 0.1
          }}
          className="mb-6">
          
          <div className="flex items-center gap-2 mb-2">
            <div className="h-px w-12 bg-gradient-to-r from-transparent to-[#4a9eff]/50" />
            <span className="font-mono text-[10px] tracking-[0.4em] uppercase text-[#4a9eff]/80">
              FEATURE PIPELINE
            </span>
            <div className="h-px flex-1 bg-gradient-to-r from-[#4a9eff]/50 via-cyan-dim/30 to-transparent" />
          </div>
          <h1 className="text-3xl font-light text-white tracking-wide">
            What the network is building.
          </h1>
          <p className="text-cyan-soft/60 text-sm mt-1">
            Live view of every feature in flight, the agent currently working on
            it, and which PtX gates are open.
          </p>
        </motion.div>

        {/* KPI strip — each tile gets a muted accent color */}
        <motion.div
          initial={{
            opacity: 0,
            y: 10
          }}
          animate={{
            opacity: 1,
            y: 0
          }}
          transition={{
            delay: 0.15
          }}
          className="grid grid-cols-5 gap-3 mb-6">
          
          {KPIS.map((kpi) =>
          <div
            key={kpi.label}
            className="corner-brackets relative border rounded-md px-4 py-3 backdrop-blur-sm"
            style={{
              backgroundColor: `${kpi.color}0d`,
              borderColor: `${kpi.color}40`
            }}>
            
              <div className="corner-bottom-left" />
              <div className="corner-bottom-right" />
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-mono text-[9px] tracking-widest text-cyan-soft/50">
                  {kpi.label}
                </span>
                <div
                style={{
                  color: kpi.color
                }}>
                
                  {kpi.icon}
                </div>
              </div>
              <div
              className="font-mono text-2xl"
              style={{
                color: kpi.color
              }}>
              
                {kpi.value}
              </div>
            </div>
          )}
        </motion.div>

        {/* Toolbar */}
        <motion.div
          initial={{
            opacity: 0
          }}
          animate={{
            opacity: 1
          }}
          transition={{
            delay: 0.2
          }}
          className="flex items-center gap-3 mb-5">
          
          <div className="relative flex-1 max-w-md">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-cyan-soft/40" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search features or IDs..."
              className="w-full bg-bg-secondary/50 border border-cyan-dim/40 rounded-md pl-9 pr-3 py-2 text-xs font-mono text-cyan-soft placeholder:text-cyan-soft/30 focus:outline-none focus:border-[#4a9eff] transition-colors" />
            
          </div>
          <button className="flex items-center gap-2 px-3 py-2 bg-bg-secondary/50 border border-cyan-dim/40 rounded-md text-xs font-mono tracking-wider text-cyan-soft/70 hover:border-[#4a9eff] hover:text-[#4a9eff] transition-colors">
            <FilterIcon className="w-3.5 h-3.5" />
            FILTER
          </button>
          <button className="flex items-center gap-2 px-3 py-2 rounded-md text-xs font-mono tracking-wider text-white transition-all border border-[#4a9eff]/60 bg-[#4a9eff]/15 hover:bg-[#4a9eff]/25">
            <PlusIcon className="w-3.5 h-3.5" />
            NEW FEATURE
          </button>
        </motion.div>

        {/* Feature list */}
        <div className="space-y-3">
          {filtered.map((feature, index) => {
            const statusMeta = STATUS_META[feature.status];
            const priorityMeta = PRIORITY_META[feature.priority];
            const agentColor =
            AGENT_ACCENT[feature.currentAgent] || statusMeta.color;
            const isBlocked = feature.status === 'blocked';
            return (
              <motion.div
                key={feature.id}
                initial={{
                  opacity: 0,
                  y: 12
                }}
                animate={{
                  opacity: 1,
                  y: 0
                }}
                transition={{
                  delay: 0.25 + index * 0.05
                }}
                className="corner-brackets relative bg-bg-secondary/30 border border-cyan-dim/30 rounded-md backdrop-blur-sm overflow-hidden hover:border-cyan-dim/60 transition-colors">
                
                <div className="corner-bottom-left" />
                <div className="corner-bottom-right" />

                {/* Subtle top stripe — only for blocked */}
                {isBlocked &&
                <div
                  className="absolute top-0 left-0 right-0 h-px"
                  style={{
                    backgroundColor: '#b14a4a'
                  }} />

                }

                <div className="p-5">
                  {/* Feature header row */}
                  <div className="flex items-start justify-between gap-6 mb-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1.5">
                        <span className="font-mono text-[10px] tracking-widest text-cyan-soft/50">
                          {feature.id}
                        </span>
                        <span
                          className="font-mono text-[9px] tracking-widest px-1.5 py-0.5 rounded border"
                          style={{
                            color: priorityMeta.color,
                            borderColor: `${priorityMeta.color}40`,
                            backgroundColor: `${priorityMeta.color}12`
                          }}>
                          
                          {priorityMeta.label}
                        </span>
                        <span className="font-mono text-[10px] tracking-widest text-cyan-soft/40">
                          {feature.tasks} TASKS
                        </span>
                        <span
                          className="font-mono text-[9px] tracking-widest"
                          style={{
                            color: statusMeta.color
                          }}>
                          
                          · {statusMeta.label}
                        </span>
                      </div>
                      <h3 className="text-white text-base font-normal mb-1">
                        {feature.title}
                      </h3>
                      <p className="text-cyan-soft/55 text-xs">
                        {feature.description}
                      </p>
                    </div>

                    {/* Right-side status block */}
                    <div className="flex items-center gap-5">
                      <div className="text-right">
                        <div className="font-mono text-[9px] tracking-widest text-cyan-soft/40 mb-1">
                          WITH AGENT
                        </div>
                        <div className="flex items-center gap-1.5 justify-end">
                          {!isBlocked &&
                          <motion.div
                            animate={{
                              opacity: [0.4, 1, 0.4]
                            }}
                            transition={{
                              duration: 1.8,
                              repeat: Infinity
                            }}
                            className="w-1.5 h-1.5 rounded-full"
                            style={{
                              backgroundColor: agentColor,
                              boxShadow: `0 0 6px ${agentColor}`
                            }} />

                          }
                          <span
                            className="font-mono text-xs tracking-wider"
                            style={{
                              color: isBlocked ? statusMeta.color : agentColor
                            }}>
                            
                            {feature.currentAgent}
                          </span>
                        </div>
                      </div>

                      <div className="w-px h-10 bg-cyan-dim/30" />

                      <div className="text-right min-w-[60px]">
                        <div className="font-mono text-[9px] tracking-widest text-cyan-soft/40 mb-1">
                          PROGRESS
                        </div>
                        <div className="font-mono text-lg text-white">
                          {feature.progress}
                          <span className="text-cyan-soft/50 text-sm">%</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Pipeline map */}
                  <div className="pt-3 pb-2">
                    <PipelineMap data={feature.pipeline} />
                  </div>
                </div>
              </motion.div>);

          })}

          {filtered.length === 0 &&
          <div className="text-center py-12 text-cyan-soft/40 font-mono text-sm">
              No features match "{search}"
            </div>
          }
        </div>
      </div>
    </div>);

}