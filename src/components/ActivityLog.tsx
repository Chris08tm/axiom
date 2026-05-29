import React from 'react';
import { motion } from 'framer-motion';
const activities = [
{
  time: '22:18:43',
  agent: 'PLANNER',
  color: '#4a9eff',
  action: 'Decomposing auth feature'
},
{
  time: '22:18:39',
  agent: 'ARCHITECT',
  color: '#34d399',
  action: 'Schema design complete'
},
{
  time: '22:18:31',
  agent: 'IMPLEMENTER',
  color: '#f59e0b',
  action: 'Generating components'
},
{
  time: '22:18:22',
  agent: 'REVIEWER',
  color: '#f472b6',
  action: 'PtX-04 approved'
},
{
  time: '22:18:15',
  agent: 'CEREBRUM',
  color: '#a78bfa',
  action: 'Routing to deploy'
},
{
  time: '22:18:08',
  agent: 'PLANNER',
  color: '#4a9eff',
  action: 'Task breakdown ready'
},
{
  time: '22:17:54',
  agent: 'PRODUCT',
  color: '#a78bfa',
  action: 'Requirements validated'
},
{
  time: '22:17:31',
  agent: 'ARCHITECT',
  color: '#34d399',
  action: 'Reviewing constraints'
}];

export function ActivityLog() {
  return (
    <div className="corner-brackets bg-bg-secondary/40 border border-cyan-dim/30 p-3 backdrop-blur-sm h-[280px] flex flex-col">
      <div className="corner-bottom-left" />
      <div className="corner-bottom-right" />

      <h3 className="text-cyan-soft/70 font-mono text-[10px] tracking-widest uppercase mb-3">
        ◉ PIPELINE FEED
      </h3>

      <div className="flex-1 overflow-y-auto space-y-2 pr-1">
        {activities.map((activity, index) =>
        <motion.div
          key={index}
          initial={{
            opacity: 0,
            y: -4
          }}
          animate={{
            opacity: 1,
            y: 0
          }}
          transition={{
            delay: index * 0.04
          }}
          className="border-l pl-2 py-0.5"
          style={{
            borderColor: `${activity.color}50`
          }}>
          
            <div className="flex items-center gap-1.5">
              <span className="text-cyan-soft/40 font-mono text-[9px]">
                {activity.time.slice(3)}
              </span>
              <span
              className="font-mono text-[9px] tracking-wider"
              style={{
                color: activity.color
              }}>
              
                {activity.agent}
              </span>
            </div>
            <p className="text-cyan-soft/60 text-[10px] leading-tight mt-0.5">
              {activity.action}
            </p>
          </motion.div>
        )}
      </div>
    </div>);

}