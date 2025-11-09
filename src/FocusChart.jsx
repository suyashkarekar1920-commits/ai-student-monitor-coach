import React, { useEffect, useRef, useState } from 'react'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts'

/**
 * FocusChart
 * - accepts prop `focus` (number 0..100)
 * - keeps last N samples (default 60)
 * - debounces updates to ~1 sample/sec to avoid flood
 */

export default function FocusChart({ focus }) {
  const MAX_POINTS = 60
  const [data, setData] = useState(() => {
    // pre-fill empty chart with zeros
    return Array.from({length: MAX_POINTS}, (_, i) => ({ t: i - MAX_POINTS + 1, focus: 0 }))
  })
  const [hasError, setHasError] = useState(false)
  const lastPushRef = useRef(0)

  useEffect(() => {
    try {
    // rate-limit pushes to ~1 per 1000ms
    const now = Date.now()
    if (now - lastPushRef.current < 900) return // skip if less than ~0.9s since last push
      
      const roundedFocus = Math.round(focus)
    lastPushRef.current = now

    setData(prev => {
        // Avoid updating if the focus value hasn't changed significantly
        const lastEntry = prev[prev.length - 1]
        if (lastEntry && Math.abs(lastEntry.focus - roundedFocus) < 1) {
          return prev
        }
        
        const next = [...prev]
        next.push({ t: now, focus: roundedFocus })
      if (next.length > MAX_POINTS) next.shift()
      return next
    })
    } catch (error) {
      console.warn('FocusChart update error:', error)
      setHasError(true)
    }
  }, [focus]) // Use focus directly, not Math.round(focus)

  // create nicely formatted X labels (relative seconds) for tooltip only
  const displayData = data.map((d, idx) => ({ ...d, idx }))

  if (hasError) {
    return (
      <div style={{ 
        width: '100%', 
        height: 180, 
        marginTop: 8,
        padding: "12px",
        background: "var(--glass)",
        borderRadius: "var(--radius-md)",
        border: "1px solid rgba(255,255,255,0.05)",
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--muted)'
      }}>
        <div>
          <div>📊 Chart loading...</div>
          <button 
            onClick={() => setHasError(false)} 
            style={{ marginTop: '8px', padding: '4px 8px', fontSize: '12px' }}
            className="btn ghost"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ 
      width: '100%', 
      height: 180, 
      marginTop: 8,
      padding: "12px",
      background: "var(--glass)",
      borderRadius: "var(--radius-md)",
      border: "1px solid rgba(255,255,255,0.05)"
    }}>
      <ResponsiveContainer width="100%" height={156} minWidth={200} minHeight={100}>
        <LineChart data={displayData}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
          <XAxis 
            dataKey="idx" 
            hide 
            stroke="rgba(255,255,255,0.2)"
          />
          <YAxis 
            domain={[0, 100]} 
            tickFormatter={(v) => `${v}%`} 
            width={45}
            stroke="rgba(255,255,255,0.2)"
            tick={{ fill: 'var(--muted)', fontSize: 11 }}
          />
          <Tooltip 
            contentStyle={{
              background: 'var(--card)',
              border: '1px solid var(--card-border)',
              borderRadius: 'var(--radius-md)',
              color: '#e2e8f0',
              boxShadow: 'var(--shadow-lg)'
            }}
            formatter={(value) => [`${Math.round(value)}%`, 'Focus']} 
            labelFormatter={() => ''} 
          />
          <Line 
            type="monotone" 
            dataKey="focus" 
            stroke="url(#focusGradient)" 
            strokeWidth={3} 
            dot={false} 
            isAnimationActive={false}
            activeDot={{ r: 5, fill: '#818cf8' }}
          />
          <defs>
            <linearGradient id="focusGradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#6366f1" />
              <stop offset="100%" stopColor="#818cf8" />
            </linearGradient>
          </defs>
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
