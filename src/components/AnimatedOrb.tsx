import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
export function AnimatedOrb() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const sphereRadius = 140;
    // Generate points on the surface of a sphere using Fibonacci distribution
    const numPoints = 500;
    const points: Array<{
      x: number;
      y: number;
      z: number;
    }> = [];
    const phi = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < numPoints; i++) {
      const y = 1 - i / (numPoints - 1) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = phi * i;
      points.push({
        x: Math.cos(theta) * r,
        y: y,
        z: Math.sin(theta) * r
      });
    }
    let rotationY = 0;
    let rotationX = 0;
    let animationId: number;
    const animate = () => {
      ctx.clearRect(0, 0, width, height);
      rotationY += 0.003;
      rotationX = Math.sin(rotationY * 0.5) * 0.2;
      const cosY = Math.cos(rotationY);
      const sinY = Math.sin(rotationY);
      const cosX = Math.cos(rotationX);
      const sinX = Math.sin(rotationX);
      const projected = points.map((p) => {
        // Rotate around Y
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.x * sinY + p.z * cosY;
        // Rotate around X
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = p.y * sinX + z1 * cosX;
        return {
          x: x1,
          y: y2,
          z: z2
        };
      });
      // Sort by z for proper depth rendering
      projected.sort((a, b) => a.z - b.z);
      projected.forEach((p) => {
        // Perspective projection
        const perspective = 1 / (1.5 - p.z * 0.4);
        const screenX = centerX + p.x * sphereRadius * perspective;
        const screenY = centerY + p.y * sphereRadius * perspective;
        // Depth-based brightness and size
        const depth = (p.z + 1) / 2; // 0 = back, 1 = front
        const alpha = 0.2 + depth * 0.8;
        const size = 0.5 + depth * 1.8;
        ctx.beginPath();
        ctx.arc(screenX, screenY, size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(107, 182, 255, ${alpha})`;
        ctx.fill();
        // Add glow on bright points
        if (depth > 0.7) {
          ctx.beginPath();
          ctx.arc(screenX, screenY, size * 2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(147, 197, 253, ${(depth - 0.7) * 0.3})`;
          ctx.fill();
        }
      });
      animationId = requestAnimationFrame(animate);
    };
    animate();
    return () => cancelAnimationFrame(animationId);
  }, []);
  return (
    <div className="relative w-[460px] h-[460px] flex items-center justify-center">
      {/* Outer rotating dashed ring */}
      <motion.div
        animate={{
          rotate: 360
        }}
        transition={{
          duration: 30,
          repeat: Infinity,
          ease: 'linear'
        }}
        className="absolute inset-0 flex items-center justify-center">
        
        <div className="w-[440px] h-[440px] rounded-full border border-dashed border-[#4a9eff]/25" />
      </motion.div>

      {/* Middle solid ring */}
      <motion.div
        animate={{
          rotate: -360
        }}
        transition={{
          duration: 45,
          repeat: Infinity,
          ease: 'linear'
        }}
        className="absolute inset-0 flex items-center justify-center">
        
        <div className="w-[380px] h-[380px] rounded-full border border-[#4a9eff]/35" />
      </motion.div>

      {/* Inner ring */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-[320px] h-[320px] rounded-full border border-[#4a9eff]/20" />
      </div>

      {/* Orbital markers around outer ring */}
      {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, i) =>
      <motion.div
        key={angle}
        animate={{
          rotate: 360
        }}
        transition={{
          duration: 30,
          repeat: Infinity,
          ease: 'linear'
        }}
        className="absolute inset-0 flex items-center justify-center"
        style={{
          transform: `rotate(${angle}deg)`
        }}>
        
          <div className="absolute top-[10px]">
            <motion.div
            animate={{
              scale: [1, 1.6, 1],
              opacity: [0.6, 1, 0.6]
            }}
            transition={{
              duration: 2.5,
              repeat: Infinity,
              delay: i * 0.2
            }}
            className="w-1.5 h-1.5 bg-[#6bb6ff] rounded-full"
            style={{
              boxShadow: '0 0 8px rgba(107, 182, 255, 0.9)'
            }} />
          
          </div>
        </motion.div>
      )}

      {/* Soft outer glow */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div
          className="w-[300px] h-[300px] rounded-full"
          style={{
            background:
            'radial-gradient(circle, rgba(74, 158, 255, 0.18) 0%, transparent 70%)',
            filter: 'blur(20px)'
          }} />
        
      </div>

      {/* Particle sphere canvas — transparent, no box */}
      <canvas
        ref={canvasRef}
        width={460}
        height={460}
        className="absolute inset-0"
        style={{
          background: 'transparent'
        }} />
      

      {/* Center pulse */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <motion.div
          animate={{
            scale: [1, 1.25, 1],
            opacity: [0.4, 0.7, 0.4]
          }}
          transition={{
            duration: 3.5,
            repeat: Infinity
          }}
          className="w-24 h-24 rounded-full"
          style={{
            background:
            'radial-gradient(circle, rgba(107, 182, 255, 0.5) 0%, transparent 70%)',
            filter: 'blur(15px)'
          }} />
        
      </div>
    </div>);

}