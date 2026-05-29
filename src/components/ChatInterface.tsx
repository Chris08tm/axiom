import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SendIcon, SparklesIcon, MicIcon, PaperclipIcon } from 'lucide-react';
interface Message {
  id: string;
  role: 'user' | 'assistant';
  agent?: string;
  agentColor?: string;
  content: string;
  timestamp: Date;
}
const AGENTS = {
  CEREBRUM: {
    color: '#a78bfa',
    label: 'CEREBRUM'
  },
  PLANNER: {
    color: '#4a9eff',
    label: 'PLANNER'
  },
  ARCHITECT: {
    color: '#34d399',
    label: 'ARCHITECT'
  },
  IMPLEMENTER: {
    color: '#f59e0b',
    label: 'IMPLEMENTER'
  },
  REVIEWER: {
    color: '#f472b6',
    label: 'REVIEWER'
  }
};
export function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Keep newest message in view at the bottom
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth'
    });
  }, [messages, isThinking]);
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isThinking) return;
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date()
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsThinking(true);
    setTimeout(() => {
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        agent: 'CEREBRUM',
        agentColor: AGENTS.CEREBRUM.color,
        content:
        "Acknowledged. Dispatching to the planner agent for decomposition. I'll route follow-ups through the pipeline and surface PtX gates as they appear.",
        timestamp: new Date()
      };
      setMessages((prev) => [...prev, aiMessage]);
      setIsThinking(false);
    }, 1400);
  };
  const formatTime = (d: Date) =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const suggestions = [
  {
    text: 'Decompose a new feature',
    color: '#4a9eff'
  },
  {
    text: 'Review pending PtX gates',
    color: '#a78bfa'
  },
  {
    text: 'Show pipeline status',
    color: '#34d399'
  },
  {
    text: 'Brief me on blockers',
    color: '#f59e0b'
  }];

  const hasMessages = messages.length > 0 || isThinking;
  return (
    <div className="w-full max-w-3xl mx-auto relative">
      {/* Message history — absolutely positioned ABOVE the input so the input stays put */}
      {hasMessages &&
      <div
        className="absolute bottom-full left-0 right-0 mb-3 pointer-events-none"
        style={{
          // Fade the top so older messages fade out as they scroll up
          maskImage:
          'linear-gradient(to bottom, transparent 0%, black 25%, black 100%)',
          WebkitMaskImage:
          'linear-gradient(to bottom, transparent 0%, black 25%, black 100%)'
        }}>
        
          <div
          ref={scrollRef}
          className="overflow-y-auto px-2 space-y-3 pointer-events-auto"
          style={{
            height: 220
          }}>
          
            {/* Spacer that pushes content down so latest sits at the bottom */}
            <div className="min-h-[220px]" />
            <AnimatePresence initial={false}>
              {messages.map((message) =>
            <motion.div
              key={message.id}
              initial={{
                opacity: 0,
                y: 10
              }}
              animate={{
                opacity: 1,
                y: 0
              }}
              exit={{
                opacity: 0
              }}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              
                  <div
                className={`max-w-[80%] ${message.role === 'user' ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
                
                    {message.role === 'assistant' &&
                <div className="flex items-center gap-2 px-1">
                        <div
                    className="w-1.5 h-1.5 rounded-full"
                    style={{
                      backgroundColor: message.agentColor,
                      boxShadow: `0 0 6px ${message.agentColor}`
                    }} />
                  
                        <span
                    className="font-mono text-[10px] tracking-widest uppercase"
                    style={{
                      color: message.agentColor
                    }}>
                    
                          {message.agent}
                        </span>
                        <span className="font-mono text-[10px] text-cyan-soft/40">
                          {formatTime(message.timestamp)}
                        </span>
                      </div>
                }
                    <div
                  className={`px-4 py-2.5 rounded-lg text-sm leading-relaxed ${message.role === 'user' ? 'bg-[#4a9eff]/15 border border-[#4a9eff]/40 text-cyan-soft rounded-tr-sm' : 'bg-bg-secondary/80 border border-cyan-dim/40 text-cyan-soft rounded-tl-sm'}`}
                  style={
                  message.role === 'assistant' && message.agentColor ?
                  {
                    borderColor: `${message.agentColor}40`
                  } :
                  undefined
                  }>
                  
                      {message.content}
                    </div>
                  </div>
                </motion.div>
            )}

              {isThinking &&
            <motion.div
              key="thinking"
              initial={{
                opacity: 0,
                y: 8
              }}
              animate={{
                opacity: 1,
                y: 0
              }}
              exit={{
                opacity: 0
              }}
              className="flex justify-start">
              
                  <div className="flex items-center gap-2 px-4 py-2.5 bg-bg-secondary/80 border border-[#a78bfa]/40 rounded-lg rounded-tl-sm">
                    <span className="font-mono text-[10px] tracking-widest uppercase text-[#a78bfa]">
                      CEREBRUM THINKING
                    </span>
                    {[0, 1, 2].map((i) =>
                <motion.div
                  key={i}
                  animate={{
                    opacity: [0.3, 1, 0.3]
                  }}
                  transition={{
                    duration: 1.2,
                    repeat: Infinity,
                    delay: i * 0.2
                  }}
                  className="w-1.5 h-1.5 rounded-full bg-[#a78bfa]" />

                )}
                  </div>
                </motion.div>
            }
            </AnimatePresence>
          </div>
        </div>
      }

      {/* Quick suggestions when no messages */}
      {!hasMessages &&
      <motion.div
        initial={{
          opacity: 0,
          y: 8
        }}
        animate={{
          opacity: 1,
          y: 0
        }}
        transition={{
          delay: 0.4
        }}
        className="flex flex-wrap gap-2 justify-center mb-3 px-2">
        
          {suggestions.map((s, i) =>
        <button
          key={i}
          onClick={() => setInput(s.text)}
          className="px-3 py-1.5 rounded-full border bg-bg-secondary/40 hover:bg-bg-secondary/70 transition-colors text-xs font-mono tracking-wide"
          style={{
            borderColor: `${s.color}50`,
            color: s.color
          }}>
          
              <SparklesIcon className="w-3 h-3 inline mr-1.5" />
              {s.text}
            </button>
        )}
        </motion.div>
      }

      {/* Input box — fixed position, never moves */}
      <form onSubmit={handleSubmit} className="relative">
        <div
          className="corner-brackets relative bg-bg-secondary/70 backdrop-blur-md rounded-xl border-2 transition-all"
          style={{
            borderColor: input ? '#4a9eff' : 'rgba(74, 158, 255, 0.35)',
            boxShadow: input ?
            '0 0 24px rgba(74, 158, 255, 0.25), 0 0 50px rgba(167, 139, 250, 0.1)' :
            '0 0 20px rgba(74, 158, 255, 0.1)'
          }}>
          
          <div className="corner-bottom-left" />
          <div className="corner-bottom-right" />

          <div className="flex items-center gap-3 px-5 py-4">
            <button
              type="button"
              className="p-1.5 rounded-md text-cyan-soft/50 hover:text-[#a78bfa] hover:bg-[#a78bfa]/10 transition-colors">
              
              <PaperclipIcon className="w-4 h-4" />
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Issue a command to the agent network..."
              className="flex-1 bg-transparent text-cyan-soft placeholder:text-cyan-soft/35 focus:outline-none text-base"
              autoFocus />
            

            <button
              type="button"
              className="p-1.5 rounded-md text-cyan-soft/50 hover:text-[#34d399] hover:bg-[#34d399]/10 transition-colors">
              
              <MicIcon className="w-4 h-4" />
            </button>

            <button
              type="submit"
              disabled={!input.trim() || isThinking}
              className="p-2 rounded-md transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              style={{
                background: input.trim() ?
                'linear-gradient(135deg, #4a9eff, #a78bfa)' :
                'rgba(74, 158, 255, 0.1)',
                boxShadow: input.trim() ?
                '0 0 12px rgba(74, 158, 255, 0.6)' :
                'none'
              }}>
              
              <SendIcon className="w-4 h-4 text-white" />
            </button>
          </div>

          <div className="flex items-center justify-between px-5 pb-2 text-[10px] font-mono tracking-wider">
            <div className="flex items-center gap-3">
              <span className="text-cyan-soft/40">
                CHANNEL <span className="text-[#a78bfa]">◉ CEREBRUM</span>
              </span>
              <span className="text-cyan-soft/40">⌘ + K for commands</span>
            </div>
            <span className="text-cyan-soft/40">{input.length}/2000</span>
          </div>
        </div>
      </form>
    </div>);

}