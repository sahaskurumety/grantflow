'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';

interface Particle {
  id: string;
  x: number;
  y: number;
  cluster: number;
}

interface GranNode {
  x: number;
  y: number;
}

interface ClosestCluster {
  clusterId: number;
  distance: number;
  centerX: number;
  centerY: number;
}

const VectorAlignmentDemo: React.FC = () => {
  const [dimensions, setDimensions] = useState({ width: 1000, height: 600 });
  const [connected, setConnected] = useState(false);

  // Generate researcher particles with natural clustering
  const particles = useMemo((): Particle[] => {
    const clusters = [
      { cx: 200, cy: 150, count: 5 },
      { cx: 350, cy: 400, count: 5 },
      { cx: 600, cy: 200, count: 5 },
      { cx: 750, cy: 380, count: 5 },
    ];

    const result: Particle[] = [];
    let id = 0;

    clusters.forEach((cluster, idx) => {
      for (let i = 0; i < cluster.count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * 60;
        result.push({
          id: `particle-${id++}`,
          x: cluster.cx + Math.cos(angle) * radius,
          y: cluster.cy + Math.sin(angle) * radius,
          cluster: idx,
        });
      }
    });

    return result;
  }, []);

  // Grant node position
  const grantNode: GranNode = { x: 900, y: 300 };

  // Calculate closest cluster to grant node
  const closestCluster = useMemo((): ClosestCluster | null => {
    const clusters = [
      { id: 0, cx: 200, cy: 150 },
      { id: 1, cx: 350, cy: 400 },
      { id: 2, cx: 600, cy: 200 },
      { id: 3, cx: 750, cy: 380 },
    ];

    let closest = null;
    let minDistance = Infinity;

    clusters.forEach((cluster) => {
      const distance = Math.hypot(grantNode.x - cluster.cx, grantNode.y - cluster.cy);
      if (distance < minDistance) {
        minDistance = distance;
        closest = {
          clusterId: cluster.id,
          distance,
          centerX: cluster.cx,
          centerY: cluster.cy,
        };
      }
    });

    return closest;
  }, []);

  // Update dimensions on mount/resize
  useEffect(() => {
    const handleResize = () => {
      if (typeof window !== 'undefined') {
        setDimensions({
          width: Math.min(window.innerWidth - 40, 1000),
          height: 600,
        });
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="w-full h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
      {/* Title */}
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-white mb-2">Vector Alignment Engine</h1>
        <p className="text-slate-400 text-sm">Real-time semantic matching of researchers and opportunities</p>
      </div>

      {/* Visualization Container */}
      <div className="relative w-full max-w-5xl bg-gradient-to-br from-slate-900 to-slate-950 rounded-lg border border-slate-700 overflow-hidden shadow-2xl">
        <svg
          width={dimensions.width}
          height={dimensions.height}
          className="w-full bg-slate-900"
          style={{ aspectRatio: `${dimensions.width}/${dimensions.height}` }}
        >
          {/* Grid background */}
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(71, 85, 105, 0.2)" strokeWidth="0.5" />
            </pattern>
            <radialGradient id="scanGradient" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(251, 191, 36, 0.4)" />
              <stop offset="100%" stopColor="rgba(251, 191, 36, 0)" />
            </radialGradient>
          </defs>

          <rect width={dimensions.width} height={dimensions.height} fill="url(#grid)" />

          {/* Connection line from grant to closest cluster */}
          {connected && closestCluster && (
            <motion.line
              x1={grantNode.x}
              y1={grantNode.y}
              x2={closestCluster.centerX}
              y2={closestCluster.centerY}
              stroke="rgba(251, 191, 36, 0.6)"
              strokeWidth="2"
              strokeDasharray="1000"
              initial={{ strokeDashoffset: 1000 }}
              animate={{ strokeDashoffset: 0 }}
              transition={{ duration: 1.5, ease: 'easeInOut' }}
            />
          )}

          {/* Researcher particles (blue nodes) */}
          {particles.map((particle) => (
            <motion.g key={particle.id}>
              {/* Particle glow */}
              <circle
                cx={particle.x}
                cy={particle.y}
                r="6"
                fill="rgba(59, 130, 246, 0.2)"
              />
              {/* Particle core */}
              <motion.circle
                cx={particle.x}
                cy={particle.y}
                r="3"
                fill="#3b82f6"
                initial={{ opacity: 0.6 }}
                animate={{
                  opacity: connected && closestCluster?.clusterId === particle.cluster ? 1 : 0.6,
                  r: connected && closestCluster?.clusterId === particle.cluster ? 4 : 3,
                }}
                transition={{ duration: 0.6 }}
              />
            </motion.g>
          ))}

          {/* Proximity scan effect */}
          <motion.circle
            cx={grantNode.x}
            cy={grantNode.y}
            r="0"
            fill="url(#scanGradient)"
            initial={{ r: 0, opacity: 0 }}
            animate={connected ? { r: 200, opacity: 0 } : { r: 0, opacity: 0 }}
            transition={{ duration: 1.5, ease: 'easeOut' }}
          />

          {/* Grant opportunity node (gold pulsing star) */}
          <motion.g
            initial={{ x: dimensions.width + 50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 1.5, ease: 'easeOut', onComplete: () => setConnected(true) }}
          >
            {/* Grant glow */}
            <motion.circle
              cx={grantNode.x}
              cy={grantNode.y}
              r="20"
              fill="rgba(251, 191, 36, 0.1)"
              animate={{
                r: connected ? [20, 40, 20] : 20,
              }}
              transition={{
                duration: 2,
                repeat: connected ? Infinity : 0,
                ease: 'easeInOut',
              }}
            />

            {/* Star shape (grant opportunity) */}
            <motion.path
              d={`M ${grantNode.x} ${grantNode.y - 12} L ${grantNode.x + 3.6} ${grantNode.y - 3.6} L ${grantNode.x + 12} ${grantNode.y - 1.2} L ${grantNode.x + 4.4} ${grantNode.y + 4.4} L ${grantNode.x + 6.8} ${grantNode.y + 12} L ${grantNode.x} ${grantNode.y + 7.2} L ${grantNode.x - 6.8} ${grantNode.y + 12} L ${grantNode.x - 4.4} ${grantNode.y + 4.4} L ${grantNode.x - 12} ${grantNode.y - 1.2} L ${grantNode.x - 3.6} ${grantNode.y - 3.6} Z`}
              fill="#fbbf24"
              animate={{
                scale: connected ? [1, 1.1, 1] : 1,
              }}
              transition={{
                duration: 1.5,
                repeat: connected ? Infinity : 0,
                ease: 'easeInOut',
              }}
            />

            {/* Star core */}
            <circle cx={grantNode.x} cy={grantNode.y} r="2" fill="#fef3c7" />
          </motion.g>
        </svg>
      </div>

      {/* Status indicator */}
      <div className="mt-6 flex items-center gap-2">
        <motion.div
          className="w-2 h-2 rounded-full bg-emerald-500"
          animate={{ opacity: [1, 0.5, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
        />
        <span className="text-slate-400 text-sm">
          {connected ? '✓ Alignment detected' : 'Scanning...'}
        </span>
      </div>

      {/* Legend */}
      <div className="mt-8 grid grid-cols-2 gap-6 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-blue-500" />
          <span className="text-slate-400">Researcher Nodes</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-yellow-400" style={{ clipPath: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)' }} />
          <span className="text-slate-400">Grant Opportunity</span>
        </div>
      </div>
    </div>
  );
};

export default VectorAlignmentDemo;
