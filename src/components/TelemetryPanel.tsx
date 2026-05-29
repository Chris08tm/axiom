import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
const stats = [
{
  label: 'TASKS',
  value: '47',
  color: '#4a9eff'
},
{
  label: 'GATES',
  value: '12',
  color: '#a78bfa'
},
{
  label: 'MERGED',
  value: '8',
  color: '#34d399'
},
{
  label: 'PENDING',
  value: '3',
  color: '#f59e0b'
}];

export function TelemetryPanel() {
  const [waveData, setWaveData] = useState<number[]>(
    Array(24).
    fill(0).
    map(() => Math.random())
  );
  useEffect(() => {
    const interval = setInterval(() => {
      setWaveData((prev) => [...prev.slice(1), Math.random()]);
    }, 250);
    return () => clearInterval(interval);
  }, []);
  return (
    <div className="space-y-3">
      {/* KPI grid */}
      <div className="corner-brackets bg-bg-secondary/40 border border-cyan-dim/30 p-3 backdrop-blur-sm">
        <div className="corner-bottom-left" />
        <div className="corner-bottom-right" />

        <h3 className="text-cyan-soft/70 font-mono text-[10px] tracking-widest uppercase mb-3">
          ◉ TODAY
        </h3>

        <div className="grid grid-cols-2 gap-2">
          {stats.map((stat, i) =>
          <motion.div
            key={stat.label}
            initial={{
              opacity: 0,
              scale: 0.9
            }}
            animate={{
              opacity: 1,
              scale: 1
            }}
            transition={{
              delay: i * 0.06
            }}
            className="border rounded p-2"
            style={{
              borderColor: `${stat.color}40`,
              backgroundColor: `${stat.color}08`
            }}>
            
              <div
              className="font-mono text-lg leading-none"
              style={{
                color: stat.color
              }}>
              
                {stat.value}
              </div>
              <div className="font-mono text-[9px] tracking-wider text-cyan-soft/50 mt-1">
                {stat.label}
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Mini waveform */}
      <div className="corner-brackets bg-bg-secondary/40 border border-cyan-dim/30 p-3 backdrop-blur-sm">
        <div className="corner-bottom-left" />
        <div className="corner-bottom-right" />

        <div className="flex items-center justify-between mb-2">
          <h3 className="text-cyan-soft/70 font-mono text-[10px] tracking-widest uppercase">
            ◉ SIGNAL
          </h3>
          <span className="font-mono text-[9px] text-[#34d399]">NOMINAL</span>
        </div>

        <div className="h-10 flex items-end gap-0.5">
          {waveData.map((v, i) =>
          <div
            key={i}
            className="flex-1 rounded-sm transition-all duration-200"
            style={{
              height: `${15 + v * 85}%`,
              background: `linear-gradient(to top, #4a9eff, #a78bfa)`,
              opacity: 0.4 + v * 0.6
            }} />

          )}
        </div>
      </div>

      {/* Diagnostics — compact */}
      <div className="corner-brackets bg-bg-secondary/40 border border-cyan-dim/30 p-3 backdrop-blur-sm">
        <div className="corner-bottom-left" />
        <div className="corner-bottom-right" />

        <h3 className="text-cyan-soft/70 font-mono text-[10px] tracking-widest uppercase mb-2">
          ◉ DIAGNOSTICS
        </h3>

        <div className="space-y-1 text-[10px] font-mono leading-relaxed">
          <div className="flex justify-between">
            <span className="text-cyan-soft/50">UPTIME</span>
            <span className="text-[#34d399]">847H 23M</span>
          </div>
          <div className="flex justify-between">
            <span className="text-cyan-soft/50">THROUGHPUT</span>
            <span className="text-[#4a9eff]">1.8K/S</span>
          </div>
          <div className="flex justify-between">
            <span className="text-cyan-soft/50">LATENCY</span>
            <span className="text-[#a78bfa]">12MS</span>
          </div>
          <div className="flex justify-between">
            <span className="text-cyan-soft/50">LAST PTX</span>
            <span className="text-[#f59e0b]">04:12 AGO</span>
          </div>
        </div>
      </div>
    </div>);

}