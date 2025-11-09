import React, { useEffect, useState, useRef } from 'react'

export default function SessionAnalytics({ 
  focusPercent, 
  faceDetected, 
  sleepyCount,
  sessionSeconds 
}) {
  const [stats, setStats] = useState({
    totalSamples: 0,
    focusedSamples: 0,
    distractedSamples: 0,
    noFaceSamples: 0
  })

  const lastSampleTimeRef = useRef(0)
  const sessionStartTimeRef = useRef(null)
  // Use refs to track current values (avoid closure issues)
  const focusPercentRef = useRef(focusPercent)
  const faceDetectedRef = useRef(faceDetected)

  // Keep refs in sync with props
  useEffect(() => {
    focusPercentRef.current = focusPercent
    faceDetectedRef.current = faceDetected
  }, [focusPercent, faceDetected])

  // Reset when session resets
  useEffect(() => {
    if (sessionSeconds === 0) {
      setStats({
        totalSamples: 0,
        focusedSamples: 0,
        distractedSamples: 0,
        noFaceSamples: 0
      })
      lastSampleTimeRef.current = 0
      sessionStartTimeRef.current = null
    } else if (!sessionStartTimeRef.current) {
      // Initialize session start time when session starts
      sessionStartTimeRef.current = Date.now()
      lastSampleTimeRef.current = Date.now()
    }
  }, [sessionSeconds])

  // Track samples every second using interval
  useEffect(() => {
    if (sessionSeconds === 0) return

    const interval = setInterval(() => {
      // Read current values from refs (always up-to-date)
      const currentFocus = focusPercentRef.current
      const currentFaceDetected = faceDetectedRef.current
      
      setStats(prev => {
        const newStats = {
          totalSamples: prev.totalSamples + 1,
          focusedSamples: prev.focusedSamples + (currentFocus >= 60 && currentFaceDetected ? 1 : 0),
          distractedSamples: prev.distractedSamples + (currentFocus < 60 && currentFocus > 0 && currentFaceDetected ? 1 : 0),
          noFaceSamples: prev.noFaceSamples + (!currentFaceDetected ? 1 : 0)
        }
        return newStats
      })
    }, 1000) // Sample every second

    return () => clearInterval(interval)
  }, [sessionSeconds]) // Only depend on sessionSeconds, read current values from refs

  // Calculate percentages
  const focusedPercent = stats.totalSamples > 0 
    ? Math.round((stats.focusedSamples / stats.totalSamples) * 100) 
    : 0
  const distractedPercent = stats.totalSamples > 0 
    ? Math.round((stats.distractedSamples / stats.totalSamples) * 100) 
    : 0
  const noFacePercent = stats.totalSamples > 0 
    ? Math.round((stats.noFaceSamples / stats.totalSamples) * 100) 
    : 0

  // Productivity score: weighted formula
  // 100% if always focused, penalty for distraction and no face
  const productivityScore = Math.max(0, Math.min(100, Math.round(
    focusedPercent - (distractedPercent * 0.5) - (noFacePercent * 0.8) - (sleepyCount * 5)
  )))

  // Get score color and label
  const getScoreColor = (score) => {
    if (score >= 80) return '#22c55e'
    if (score >= 60) return '#facc15'
    if (score >= 40) return '#f97316'
    return '#ef4444'
  }

  const getScoreLabel = (score) => {
    if (score >= 90) return 'Excellent 🌟'
    if (score >= 75) return 'Great 💪'
    if (score >= 60) return 'Good 👍'
    if (score >= 40) return 'Fair 😐'
    return 'Needs Work 📈'
  }

  const scoreColor = getScoreColor(productivityScore)
  const scoreLabel = getScoreLabel(productivityScore)

  return (
    <div className="card">
      <h3 style={{ margin: "0 0 16px 0" }}>📊 Session Analytics</h3>
      
      {/* Productivity Score - Big Display */}
      <div style={{
        textAlign: 'center',
        padding: '24px',
        background: `var(--${productivityScore >= 80 ? 'success' : productivityScore >= 60 ? 'warning' : 'danger'}-light)`,
        borderRadius: 'var(--radius-md)',
        border: `2px solid ${scoreColor}`,
        marginBottom: '20px',
        transition: 'all var(--transition-base)',
        animation: 'scaleIn 0.5s ease-out'
      }}>
        <div className="small" style={{ 
          marginBottom: '12px',
          textTransform: 'uppercase',
          letterSpacing: '1px',
          opacity: 0.8,
          fontWeight: 600,
          color: scoreColor
        }}>
          Productivity Score
        </div>
        <div style={{
          fontSize: '56px',
          fontWeight: '700',
          color: scoreColor,
          lineHeight: '1',
          marginBottom: '12px',
          fontFamily: 'monospace',
          transition: 'color var(--transition-base)'
        }}>
          {productivityScore}
        </div>
        <div style={{
          fontSize: '18px',
          fontWeight: '600',
          color: scoreColor,
          transition: 'color var(--transition-base)'
        }}>
          {scoreLabel}
        </div>
      </div>

      {/* Time Distribution */}
      <div style={{ marginBottom: '20px' }}>
        <div className="small" style={{ 
          marginBottom: '12px',
          fontWeight: '600',
          color: '#f1f5f9'
        }}>
          Time Distribution
        </div>
        
        {/* Focused Time */}
        <div style={{ marginBottom: '12px' }}>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between',
            marginBottom: '6px',
            fontSize: '13px'
          }}>
            <span style={{ color: 'var(--success)', fontWeight: 500 }}>✅ Focused</span>
            <span style={{ fontWeight: '600', color: 'var(--success)' }}>{focusedPercent}%</span>
          </div>
          <div style={{
            width: '100%',
            height: '10px',
            background: 'var(--glass)',
            borderRadius: 'var(--radius-full)',
            overflow: 'hidden',
            border: '1px solid rgba(255,255,255,0.05)'
          }}>
            <div style={{
              width: `${focusedPercent}%`,
              height: '100%',
              background: 'linear-gradient(90deg, var(--success), #16a34a)',
              transition: 'width var(--transition-base)',
              borderRadius: 'var(--radius-full)'
            }} />
          </div>
        </div>

        {/* Distracted Time */}
        <div style={{ marginBottom: '12px' }}>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between',
            marginBottom: '6px',
            fontSize: '13px'
          }}>
            <span style={{ color: 'var(--warning)', fontWeight: 500 }}>⚠️ Distracted</span>
            <span style={{ fontWeight: '600', color: 'var(--warning)' }}>{distractedPercent}%</span>
          </div>
          <div style={{
            width: '100%',
            height: '10px',
            background: 'var(--glass)',
            borderRadius: 'var(--radius-full)',
            overflow: 'hidden',
            border: '1px solid rgba(255,255,255,0.05)'
          }}>
            <div style={{
              width: `${distractedPercent}%`,
              height: '100%',
              background: 'linear-gradient(90deg, var(--warning), #eab308)',
              transition: 'width var(--transition-base)',
              borderRadius: 'var(--radius-full)'
            }} />
          </div>
        </div>

        {/* No Face Time */}
        <div>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between',
            marginBottom: '6px',
            fontSize: '13px'
          }}>
            <span style={{ color: 'var(--danger)', fontWeight: 500 }}>🚫 Away from Desk</span>
            <span style={{ fontWeight: '600', color: 'var(--danger)' }}>{noFacePercent}%</span>
          </div>
          <div style={{
            width: '100%',
            height: '10px',
            background: 'var(--glass)',
            borderRadius: 'var(--radius-full)',
            overflow: 'hidden',
            border: '1px solid rgba(255,255,255,0.05)'
          }}>
            <div style={{
              width: `${noFacePercent}%`,
              height: '100%',
              background: 'linear-gradient(90deg, var(--danger), #dc2626)',
              transition: 'width var(--transition-base)',
              borderRadius: 'var(--radius-full)'
            }} />
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: '12px',
        marginTop: '20px'
      }}>
        <div style={{
          padding: '16px',
          background: 'var(--glass)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--card-border)',
          textAlign: 'center',
          transition: 'all var(--transition-base)'
        }}>
          <div className="small" style={{ marginBottom: '8px', opacity: 0.8, fontWeight: 600 }}>
            Sleepy Alerts
          </div>
          <div style={{
            fontSize: '32px',
            fontWeight: '700',
            color: sleepyCount > 3 ? 'var(--danger)' : sleepyCount > 0 ? 'var(--warning)' : 'var(--success)',
            fontFamily: 'monospace',
            transition: 'color var(--transition-base)'
          }}>
            {sleepyCount}
          </div>
        </div>

        <div style={{
          padding: '16px',
          background: 'var(--glass)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--card-border)',
          textAlign: 'center',
          transition: 'all var(--transition-base)'
        }}>
          <div className="small" style={{ marginBottom: '8px', opacity: 0.8, fontWeight: 600 }}>
            Current Focus
          </div>
          <div style={{
            fontSize: '32px',
            fontWeight: '700',
            color: focusPercent >= 80 ? 'var(--success)' : focusPercent >= 50 ? 'var(--warning)' : 'var(--danger)',
            fontFamily: 'monospace',
            transition: 'color var(--transition-base)'
          }}>
            {focusPercent}%
          </div>
        </div>
      </div>

      {/* Session Duration */}
      <div style={{
        marginTop: '16px',
        padding: '16px',
        background: 'var(--accent-light)',
        border: `1px solid var(--accent)40`,
        borderRadius: 'var(--radius-md)',
        textAlign: 'center',
        transition: 'all var(--transition-base)'
      }}>
        <div className="small" style={{ marginBottom: '8px', opacity: 0.8, fontWeight: 600, color: 'var(--accent)' }}>
          Session Duration
        </div>
        <div style={{
          fontSize: '24px',
          fontWeight: '600',
          color: 'var(--accent)',
          fontFamily: 'monospace'
        }}>
          {Math.floor(sessionSeconds / 60)}:{(sessionSeconds % 60).toString().padStart(2, '0')}
        </div>
      </div>

      {/* Insights */}
      {stats.totalSamples > 60 && (
        <div style={{
          marginTop: '16px',
          padding: '16px',
          background: 'var(--success-light)',
          border: `1px solid var(--success)40`,
          borderRadius: 'var(--radius-md)',
          fontSize: '13px',
          lineHeight: '1.7',
          transition: 'all var(--transition-base)',
          animation: 'fadeIn 0.5s ease-out'
        }}>
          <div style={{ fontWeight: '600', marginBottom: '10px', color: 'var(--success)', fontSize: '14px' }}>
            💡 Quick Insights
          </div>
          <div style={{ color: 'var(--text-secondary)' }}>
            {productivityScore >= 80 && <div>• You're crushing it! Maintain this rhythm 🎯</div>}
            {productivityScore < 80 && productivityScore >= 60 && <div>• Good progress! Try to minimize distractions 🎧</div>}
            {productivityScore < 60 && <div>• Consider taking a short break to recharge ☕</div>}
            {sleepyCount > 2 && <div>• Multiple sleepy alerts - hydrate and get some fresh air 💧</div>}
            {noFacePercent > 30 && <div>• High away time - stay at your desk for better focus 📍</div>}
          </div>
        </div>
      )}
    </div>
  )
}
