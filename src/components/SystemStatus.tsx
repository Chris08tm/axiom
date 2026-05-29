import React from 'react';
import { motion } from 'framer-motion';
const agents = [
{
  name: 'PLANNER',
  load: 78,
  color: '#4a9eff',
  status: 'ACTIVE'
},
{
  name: 'PRODUCT',
  load: 42,
  color: '#a78bfa',
  status: 'IDLE'
},
{
  name: 'ARCHITECT',
  load: 91,
  color: '#34d399',
  status: 'ACTIVE'
},
{
  name: 'IMPLEMENTER',
  load: 64,
  color: '#f59e0b',
  status: 'ACTIVE'
},
{
  name: 'REVIEWER',
  load: 23,
  color: '#f472b6',
  status: 'IDLE'
},
{
  name: 'DEPLOY',
  load: 0,
  color: '#64748b',
  status: 'STANDBY'
}];

export function SystemStatus() {
  return (
    <div className="corner-brackets bg-bg-secondary/40 border border-cyan-dim/30 p-3 backdrop-blur-sm">
      <div className="corner-bottom-left" />
      <div className="corner-bottom-right" />

      <h3 className="text-cyan-soft/70 font-mono text-[10px] tracking-widest uppercase mb-3">
        ◉ AGENT NETWORK
      </h3>

      <div className="space-y-2.5">
        {agents.map((agent, index) =>
        <motion.div
          key={agent.name}
          initial={{
            opacity: 0,
            x: -8
          }}
          animate={{
            opacity: 1,
            x: 0
          }}
          transition={{
            delay: index * 0.05
          }}>
          
            <div className="flex justify-between items-center mb-1">
              <div className="flex items-center gap-1.5">
                <motion.div
                animate={
                agent.status === 'ACTIVE' ?
                {
                  opacity: [0.4, 1, 0.4]
                } :
                {}
                }
                transition={{
                  duration: 1.8,
                  repeat: Infinity
                }}
                className="w-1 h-1 rounded-full"
                style={{
                  backgroundColor: agent.color,
                  boxShadow:
                  agent.status === 'ACTIVE' ?
                  `0 0 4px ${agent.color}` :
                  'none'
                }} />
              
                <span
                className="font-mono text-[10px] tracking-wider"
                style={{
                  color: agent.color
                }}>
                
                  {agent.name}
                </span>
              </div>
              <span className="text-cyan-soft/50 font-mono text-[9px] tracking-wider">
                {agent.load}%
              </span>
            </div>
            <div className="h-0.5 bg-bg-primary rounded-full overflow-hidden">
              <motion.div
              initial={{
                width: 0
              }}
              animate={{
                width: `${agent.load}%`
              }}
              transition={{
                duration: 1,
                delay: index * 0.05
              }}
              className="h-full"
              style={{
                backgroundColor: agent.color,
                boxShadow: `0 0 4px ${agent.color}80`
              }} />
            
            </div>
          </motion.div>
        )}
      </div>
    </div>);

}