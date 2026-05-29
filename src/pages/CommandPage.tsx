import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { AnimatedOrb } from '../components/AnimatedOrb';
import { SystemStatus } from '../components/SystemStatus';
import { ActivityLog } from '../components/ActivityLog';
import { ChatInterface } from '../components/ChatInterface';
import { TelemetryPanel } from '../components/TelemetryPanel';
export function CommandPage() {
  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const formatTime = (date: Date) => {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  };
  const getGreeting = () => {
    const hour = currentTime.getHours();
    if (hour < 5) return 'Good night';
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };
  return (
    <div className="w-full h-screen relative overflow-hidden flex flex-col">
      {/* Corner brackets for screen */}
      <div className="fixed top-4 left-4 w-12 h-12 border-l border-t border-cyan-dim/60 pointer-events-none z-50" />
      <div className="fixed top-4 right-4 w-12 h-12 border-r border-t border-cyan-dim/60 pointer-events-none z-50" />
      <div className="fixed bottom-4 left-4 w-12 h-12 border-l border-b border-cyan-dim/60 pointer-events-none z-50" />
      <div className="fixed bottom-4 right-4 w-12 h-12 border-r border-b border-cyan-dim/60 pointer-events-none z-50" />

      {/* Compact header */}
      <motion.header
        initial={{
          opacity: 0,
          y: -10
        }}
        animate={{
          opacity: 1,
          y: 0
        }}
        className="flex items-center justify-between px-6 pt-5 pb-4 relative z-30 flex-shrink-0">
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div
              className="w-1.5 h-1.5 rounded-full bg-[#a78bfa] animate-pulse"
              style={{
                boxShadow: '0 0 6px #a78bfa'
              }} />
            
            <span className="font-mono text-xs tracking-[0.3em] uppercase text-white">
              CEREBRUM
            </span>
          </div>
          <div className="h-3 w-px bg-cyan-dim/50" />
          <nav className="flex items-center gap-1">
            <Link
              to="/"
              className="px-2.5 py-1 rounded text-[10px] font-mono tracking-widest uppercase text-[#4a9eff] bg-[#4a9eff]/10 border border-[#4a9eff]/40">
              
              COMMAND
            </Link>
            <Link
              to="/features"
              className="px-2.5 py-1 rounded text-[10px] font-mono tracking-widest uppercase text-cyan-soft/50 hover:text-cyan-soft hover:bg-bg-secondary/50 transition-colors">
              
              PIPELINE
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-4 text-[10px] font-mono tracking-wider">
          <span className="text-[#34d399]">◉ ONLINE</span>
          <span className="text-cyan-soft/40">SESSION A7F2-9C3E</span>
          <span className="text-cyan-soft/80 tracking-widest">
            {formatTime(currentTime)}
          </span>
        </div>
      </motion.header>

      {/* Main layout grid — fills remaining height */}
      <div className="relative z-20 grid grid-cols-12 gap-5 px-6 pb-6 flex-1 min-h-0">
        {/* Left rail */}
        <motion.aside
          initial={{
            opacity: 0,
            x: -10
          }}
          animate={{
            opacity: 1,
            x: 0
          }}
          transition={{
            delay: 0.15
          }}
          className="col-span-2 space-y-3 self-start">
          
          <SystemStatus />
          <ActivityLog />
        </motion.aside>

        {/* CENTER column — greeting top, orb middle, chat bottom */}
        <main className="col-span-8 flex flex-col items-center justify-between min-h-0 relative">
          {/* Greeting at top */}
          <motion.div
            initial={{
              opacity: 0,
              y: -10
            }}
            animate={{
              opacity: 1,
              y: 0
            }}
            transition={{
              delay: 0.3
            }}
            className="text-center pt-2 pb-4">
            
            <div className="flex items-center justify-center gap-2 mb-3">
              <div className="h-px w-12 bg-gradient-to-r from-transparent to-[#a78bfa]/60" />
              <span className="font-mono text-[10px] tracking-[0.4em] uppercase text-[#a78bfa]">
                CEREBRUM ONLINE
              </span>
              <div className="h-px w-12 bg-gradient-to-l from-transparent to-[#a78bfa]/60" />
            </div>

            <h1 className="text-3xl font-light text-white tracking-wide">
              {getGreeting()}, Commander.
            </h1>
            <p className="text-cyan-soft/60 text-sm mt-1">
              The agent network is synchronized. What shall we build today?
            </p>
          </motion.div>

          {/* Orb in the middle */}
          <motion.div
            initial={{
              opacity: 0,
              scale: 0.85
            }}
            animate={{
              opacity: 1,
              scale: 1
            }}
            transition={{
              delay: 0.2,
              duration: 0.8
            }}
            className="flex-1 flex items-center justify-center pointer-events-none w-full">
            
            <div className="scale-90">
              <AnimatedOrb />
            </div>
          </motion.div>

          {/* Chat input pinned to the bottom */}
          <motion.div
            initial={{
              opacity: 0,
              y: 20
            }}
            animate={{
              opacity: 1,
              y: 0
            }}
            transition={{
              delay: 0.5
            }}
            className="w-full pb-2">
            
            <ChatInterface />
          </motion.div>
        </main>

        {/* Right rail */}
        <motion.aside
          initial={{
            opacity: 0,
            x: 10
          }}
          animate={{
            opacity: 1,
            x: 0
          }}
          transition={{
            delay: 0.15
          }}
          className="col-span-2 self-start">
          
          <TelemetryPanel />
        </motion.aside>
      </div>
    </div>);

}