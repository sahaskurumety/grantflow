'use client'

import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'

interface Particle {
  id: string
  x: number
  y: number
  cluster: 'air' | 'water' | 'health'
  label?: string
}

interface Grant {
  id: string
  name: string
  startX: number
  startY: number
  targetX: number
  targetY: number
  matchScore?: number
  matchColor?: string
  nearestCluster?: string
  insight?: string
}

export default function VectorAlignmentDemo() {
  const [step, setStep] = useState(0)
  const [hoveredGrant, setHoveredGrant] = useState<string | null>(null)
  const [clickedGrant, setClickedGrant] = useState<string | null>(null)

  // Generate particles for three clusters
  const particles = useMemo(() => {
    const air: Particle[] = []
    const water: Particle[] = []
    const health: Particle[] = []

    // Air Quality cluster (top left)
    for (let i = 0; i < 8; i++) {
      const angle = Math.random() * Math.PI * 2
      const radius = Math.random() * 60 + 20
      air.push({
        id: `air-${i}`,
        x: 150 + Math.cos(angle) * radius,
        y: 150 + Math.sin(angle) * radius,
        cluster: 'air',
        label: i === 0 ? 'Nepal Air Monitoring' : i === 3 ? 'Engine Exhaust Study' : undefined,
      })
    }

    // Water Quality cluster (top right)
    for (let i = 0; i < 8; i++) {
      const angle = Math.random() * Math.PI * 2
      const radius = Math.random() * 60 + 20
      water.push({
        id: `water-${i}`,
        x: 450 + Math.cos(angle) * radius,
        y: 150 + Math.sin(angle) * radius,
        cluster: 'water',
      })
    }

    // Public Health cluster (bottom center)
    for (let i = 0; i < 8; i++) {
      const angle = Math.random() * Math.PI * 2
      const radius = Math.random() * 60 + 20
      health.push({
        id: `health-${i}`,
        x: 300 + Math.cos(angle) * radius,
        y: 380 + Math.sin(angle) * radius,
        cluster: 'health',
      })
    }

    return [...air, ...water, ...health]
  }, [])

  // Grant opportunities
  const grants: Grant[] = [
    {
      id: 'grant-1',
      name: 'Global Urban Atmosphere Initiative',
      startX: 700,
      startY: 100,
      targetX: 150,
      targetY: 150,
      matchScore: 98,
      matchColor: '#10b981',
      nearestCluster: 'Air Quality',
      insight: 'Matched via publication: Nepal Air Monitoring.',
    },
    {
      id: 'grant-2',
      name: 'Eco-Health Nexus Fellowship',
      startX: 800,
      startY: 250,
      targetX: 375,
      targetY: 265,
      matchScore: 82,
      matchColor: '#fbbf24',
      nearestCluster: 'Bridge (Air + Health)',
      insight: 'Strong alignment with interdisciplinary research between atmospheric and health studies.',
    },
    {
      id: 'grant-3',
      name: 'Deep Sea Tectonic Research Grant',
      startX: 750,
      startY: 450,
      targetX: 550,
      targetY: 380,
      matchScore: 12,
      matchColor: '#ef4444',
      nearestCluster: 'None',
      insight: 'Low alignment; technical focus (Submarine Geophysics) not found in research profile.',
    },
  ]

  const getClusterColor = (cluster: string) => {
    switch (cluster) {
      case 'air':
        return '#3b82f6' // blue
      case 'water':
        return '#06b6d4' // cyan
      case 'health':
        return '#ec4899' // pink
      default:
        return '#94a3b8'
    }
  }

  const getClusterLabel = (cluster: string) => {
    switch (cluster) {
      case 'air':
        return 'Air Quality'
      case 'water':
        return 'Water Quality'
      case 'health':
        return 'Public Health'
      default:
        return ''
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6">
      {/* Dot grid background */}
      <div className="fixed inset-0 pointer-events-none opacity-20">
        <svg width="100%" height="100%" className="w-full h-full">
          <defs>
            <pattern id="dots" x="20" y="20" width="20" height="20" patternUnits="userSpaceOnUse">
              <circle cx="10" cy="10" r="1" fill="#64748b" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#dots)" />
        </svg>
      </div>

      {/* Main content */}
      <div className="relative z-10 w-full max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-100 mb-2">Vector Alignment Engine</h1>
          <p className="text-slate-400">Step-by-step semantic mapping of research to grants</p>
        </div>

        {/* SVG Canvas */}
        <div className="bg-slate-900 rounded-lg border border-slate-800 p-4 mb-6 relative overflow-hidden">
          <svg
            width="100%"
            height="500"
            viewBox="0 0 800 500"
            className="bg-slate-900 rounded"
            preserveAspectRatio="xMidYMid meet"
          >
            {/* Step 0-3: Particle clusters */}
            {particles.map((particle) => (
              <motion.g key={particle.id}>
                <motion.circle
                  cx={particle.x}
                  cy={particle.y}
                  r={5}
                  fill={getClusterColor(particle.cluster)}
                  opacity={
                    step >= 1 && particle.label
                      ? 1
                      : step >= 1 && (particle.id === 'air-0' || particle.id === 'air-3')
                      ? 0.8
                      : 0.6
                  }
                  animate={
                    step >= 1 && particle.label
                      ? {
                        r: [5, 8, 5],
                        opacity: [1, 0.8, 1],
                      }
                      : {}
                  }
                  transition={{ duration: 2, repeat: step >= 1 ? Infinity : 0 }}
                />
                {/* Labels for specific particles */}
                {particle.label && step >= 1 && (
                  <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
                    <text
                      x={particle.x}
                      y={particle.y - 15}
                      textAnchor="middle"
                      className="text-xs font-semibold fill-slate-200"
                      style={{ pointerEvents: 'none' }}
                    >
                      {particle.label}
                    </text>
                  </motion.g>
                )}
              </motion.g>
            ))}

            {/* Cluster labels */}
            {step >= 0 && (
              <>
                <text x="150" y="250" textAnchor="middle" className="text-sm font-semibold fill-slate-400">
                  Air Quality
                </text>
                <text x="450" y="250" textAnchor="middle" className="text-sm font-semibold fill-slate-400">
                  Water Quality
                </text>
                <text x="300" y="450" textAnchor="middle" className="text-sm font-semibold fill-slate-400">
                  Public Health
                </text>
              </>
            )}

            {/* Step 2-3: Grant nodes */}
            {step >= 2 &&
              grants.map((grant) => {
                const isActive = step >= 2
                const position = isActive && step >= 3 ? { x: grant.targetX, y: grant.targetY } : { x: grant.startX, y: grant.startY }

                return (
                  <motion.g
                    key={grant.id}
                    initial={{ opacity: 0, x: grant.startX, y: grant.startY }}
                    animate={isActive ? { opacity: 1, x: position.x, y: position.y } : { opacity: 0 }}
                    transition={{ duration: 1.5, ease: 'easeInOut' }}
                  >
                    {/* Star shape */}
                    <motion.g
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                      style={{ cursor: 'pointer' }}
                      onMouseEnter={() => setHoveredGrant(grant.id)}
                      onMouseLeave={() => setHoveredGrant(null)}
                      onClick={() => setClickedGrant(clickedGrant === grant.id ? null : grant.id)}
                    >
                      <text
                        x={position.x}
                        y={position.y}
                        textAnchor="middle"
                        dy="0.3em"
                        className="text-2xl"
                        style={{ pointerEvents: 'none' }}
                      >
                        ⭐
                      </text>
                      <filter id={`glow-${grant.id}`}>
                        <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                        <feMerge>
                          <feMergeNode in="coloredBlur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                      <circle
                        cx={position.x}
                        cy={position.y}
                        r="20"
                        fill="none"
                        stroke="#fbbf24"
                        strokeWidth="2"
                        opacity={hoveredGrant === grant.id ? 0.8 : 0.3}
                        filter={`url(#glow-${grant.id})`}
                      />
                    </motion.g>

                    {/* Match score label */}
                    {step >= 3 && (
                      <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
                        <text
                          x={position.x + 30}
                          y={position.y - 10}
                          className="text-sm font-bold"
                          style={{ fill: grant.matchColor, pointerEvents: 'none' }}
                        >
                          Score: {grant.matchScore}%
                        </text>
                      </motion.g>
                    )}

                    {/* Connection lines to nearest cluster */}
                    {step >= 3 && grant.matchScore! > 20 && (
                      <motion.line
                        x1={position.x}
                        y1={position.y}
                        x2={grant.id === 'grant-1' ? 150 : grant.id === 'grant-2' ? 375 : 550}
                        y2={grant.id === 'grant-1' ? 150 : grant.id === 'grant-2' ? 265 : 380}
                        stroke={grant.matchColor}
                        strokeWidth="2"
                        opacity={0.6}
                        strokeDasharray="5,5"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 1, delay: 0.3 }}
                        style={{ filter: `drop-shadow(0 0 8px ${grant.matchColor})` }}
                      />
                    )}

                    {/* Tooltip */}
                    {hoveredGrant === grant.id && (
                      <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        <rect
                          x={position.x - 60}
                          y={position.y - 50}
                          width="120"
                          height="40"
                          rx="4"
                          fill="#1e293b"
                          stroke="#64748b"
                          strokeWidth="1"
                        />
                        <text
                          x={position.x}
                          y={position.y - 28}
                          textAnchor="middle"
                          className="text-xs font-semibold fill-slate-200"
                          style={{ pointerEvents: 'none' }}
                        >
                          {grant.name.substring(0, 16)}...
                        </text>
                      </motion.g>
                    )}
                  </motion.g>
                )
              })}
          </svg>
        </div>

        {/* Insight Popup */}
        {clickedGrant && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-slate-800 border border-slate-700 rounded-lg p-4 mb-6"
          >
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-lg font-bold text-slate-100 mb-2">
                  {grants.find((g) => g.id === clickedGrant)?.name}
                </h3>
                <p className="text-slate-300 text-sm">{grants.find((g) => g.id === clickedGrant)?.insight}</p>
              </div>
              <button
                onClick={() => setClickedGrant(null)}
                className="text-slate-400 hover:text-slate-200 transition-colors"
              >
                ✕
              </button>
            </div>
          </motion.div>
        )}

        {/* Step descriptions */}
        <div className="bg-slate-800 border border-slate-700 rounded-lg p-4 mb-6">
          <h2 className="text-sm font-bold text-slate-300 mb-2">Step {step}</h2>
          {step === 0 && <p className="text-slate-400 text-sm">Initial clusters of Research DNA across different domains.</p>}
          {step === 1 && <p className="text-slate-400 text-sm">Ingesting and labeling key research data points.</p>}
          {step === 2 && <p className="text-slate-400 text-sm">Grant opportunities entering the semantic space.</p>}
          {step === 3 && <p className="text-slate-400 text-sm">Mapping and scoring alignments between grants and research.</p>}
        </div>

        {/* Controls */}
        <div className="flex gap-3">
          <Button
            onClick={() => setStep(Math.max(0, step - 1))}
            variant="outline"
            className="flex-1 border-slate-700 text-slate-300 hover:text-slate-100"
          >
            Previous
          </Button>
          <Button
            onClick={() => setStep(Math.min(3, step + 1))}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
          >
            Next Step
          </Button>
        </div>
      </div>
    </div>
  )
}
