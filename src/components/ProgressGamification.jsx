import React, { useEffect, useState, useRef } from 'react'

export default function ProgressGamification({ focusPercent, sessionSeconds, userId }) {
  const [xp, setXp] = useState(0)
  const [level, setLevel] = useState(1)
  const [streak, setStreak] = useState(0)
  const [totalFocusTime, setTotalFocusTime] = useState(0)
  const [loaded, setLoaded] = useState(false)
  
  // Use refs to track current values in interval without causing re-renders
  const xpRef = useRef(0)
  const levelRef = useRef(1)
  const streakRef = useRef(0)
  const focusPercentRef = useRef(0)
  
  // Keep refs in sync with state
  useEffect(() => {
    xpRef.current = xp
    levelRef.current = level
    streakRef.current = streak
    focusPercentRef.current = focusPercent
  }, [xp, level, streak, focusPercent])

  // Load user's total focus time from backend or localStorage on mount
  useEffect(() => {
    const fetchUserProgress = async () => {
      try {
        // Try API first
        try {
          const token = localStorage.getItem('token')
          const response = await fetch('/api/user/progress', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          })
          
          if (response.ok) {
            const data = await response.json()
            // Calculate level and XP based on total focus time (in minutes)
            const totalMinutes = Math.floor(data.total_focus_time / 60) || 0
            setTotalFocusTime(totalMinutes)
            
            // Level calculation: 1 level per 10 minutes of focus
            const calculatedLevel = Math.floor(totalMinutes / 10) + 1
            const minutesIntoCurrentLevel = totalMinutes % 10
            const calculatedXp = minutesIntoCurrentLevel * 10 // 0-100 XP per level
            
            setLevel(calculatedLevel)
            setXp(calculatedXp)
            levelRef.current = calculatedLevel
            xpRef.current = calculatedXp
            setLoaded(true)
            return
          }
        } catch {
          console.log('API not available, using localStorage fallback')
        }
        
        // Fallback: Use localStorage data
        const sessionHistory = localStorage.getItem('asm_session_history_v1')
        if (sessionHistory) {
          const sessions = JSON.parse(sessionHistory)
          const totalSeconds = sessions.reduce((sum, s) => sum + (s.duration || 0), 0)
          const totalMinutes = Math.floor(totalSeconds / 60)
          setTotalFocusTime(totalMinutes)
          
          // Level calculation: 1 level per 10 minutes of focus
          const calculatedLevel = Math.floor(totalMinutes / 10) + 1
          const minutesIntoCurrentLevel = totalMinutes % 10
          const calculatedXp = minutesIntoCurrentLevel * 10
          
          setLevel(calculatedLevel)
          setXp(calculatedXp)
          levelRef.current = calculatedLevel
          xpRef.current = calculatedXp
        }
        setLoaded(true)
      } catch (err) {
        console.error('Failed to fetch user progress:', err)
        setLoaded(true)
      }
    }
    
    fetchUserProgress()
  }, [userId])

  // XP and level system - use interval to avoid infinite loops
  useEffect(() => {
    // Reset streak when session starts
    if (sessionSeconds === 0) {
      setStreak(0)
      streakRef.current = 0
      return
    }

    // Only award XP if session is active (sessionSeconds > 0)
    if (sessionSeconds <= 0) {
      return
    }

    // Set up interval to award XP every second
    const interval = setInterval(() => {
      // Use refs to get current values without causing dependency issues
      const currentFocus = focusPercentRef.current
      const currentStreak = streakRef.current
      const currentXp = xpRef.current
      const currentLevel = levelRef.current
      
      let xpGain = 0
      let newStreak = currentStreak
      
      if (currentFocus >= 90) {
        xpGain = 10 // Excellent focus
        newStreak = currentStreak + 1
      } else if (currentFocus >= 70) {
        xpGain = 6 // Good focus
        newStreak = Math.max(0, currentStreak - 1)
      } else if (currentFocus >= 50) {
        xpGain = 3 // Medium focus
        newStreak = 0
      } else {
        xpGain = 1 // Low focus - still get something
        newStreak = 0
      }

      // Streak bonus: +50% XP if streak >= 10 seconds
      if (newStreak >= 10) {
        xpGain = Math.floor(xpGain * 1.5)
      }

      // Calculate new XP
      const newXp = currentXp + xpGain
      const xpForNextLevel = currentLevel * 100
      
      // Check for level up
        if (newXp >= xpForNextLevel) {
        const newLevel = currentLevel + 1
        const carryoverXp = newXp - xpForNextLevel
        setLevel(newLevel)
        levelRef.current = newLevel
        setXp(carryoverXp)
        xpRef.current = carryoverXp
      } else {
        setXp(newXp)
        xpRef.current = newXp
      }

      // Update streak
      if (newStreak !== currentStreak) {
        setStreak(newStreak)
        streakRef.current = newStreak
      }
    }, 1000) // Award XP every second

    return () => clearInterval(interval)
  }, [sessionSeconds]) // Only depend on sessionSeconds - focusPercent is tracked via ref

  const xpForNextLevel = level * 100
  const progressPercent = Math.min(100, (xp / xpForNextLevel) * 100)

  // Get level tier and color
  const getLevelTier = (lvl) => {
    if (lvl >= 20) return { name: 'Master', color: '#a855f7', icon: '👑' }
    if (lvl >= 15) return { name: 'Expert', color: '#ec4899', icon: '💎' }
    if (lvl >= 10) return { name: 'Advanced', color: '#3b82f6', icon: '⭐' }
    if (lvl >= 5) return { name: 'Intermediate', color: '#22c55e', icon: '🎯' }
    return { name: 'Beginner', color: '#facc15', icon: '🌱' }
  }

  const tier = getLevelTier(level)

  // Achievements unlocked
  const achievements = []
  if (level >= 5) achievements.push({ icon: '🔥', text: 'First Steps', color: '#22c55e' })
  if (level >= 10) achievements.push({ icon: '⚡', text: 'On Fire', color: '#3b82f6' })
  if (level >= 15) achievements.push({ icon: '💪', text: 'Unstoppable', color: '#ec4899' })
  if (level >= 20) achievements.push({ icon: '👑', text: 'Legend', color: '#a855f7' })
  if (streak >= 30) achievements.push({ icon: '🎯', text: 'Focus Master', color: '#f59e0b' })
  if (sessionSeconds >= 1800) achievements.push({ icon: '⏰', text: '30 Min Session', color: '#10b981' })

  return (
    <div className="card" style={{
      borderLeft: `4px solid ${tier.color}`,
      transition: "all var(--transition-base)"
    }}>
      <h3 style={{ margin: "0 0 8px 0", display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span>🎮</span>
        Progress & Rewards
      </h3>
      <div className="small" style={{ marginBottom: '16px', opacity: 0.8 }}>
        Your personal XP and achievements based on total focus time
      </div>

      {/* Level Display */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '16px',
        padding: '16px',
        background: 'var(--glass)',
        borderRadius: 'var(--radius-md)',
        border: `1px solid ${tier.color}30`
      }}>
        <div>
          <div className="small" style={{ marginBottom: '4px', opacity: 0.7 }}>
            Current Level
          </div>
          <div style={{
            fontSize: '32px',
            fontWeight: '700',
            color: tier.color,
            fontFamily: 'monospace',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <span>{tier.icon}</span>
            {level}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{
            fontSize: '14px',
            fontWeight: '600',
            color: tier.color,
            marginBottom: '4px'
          }}>
            {tier.name}
          </div>
          <div className="small" style={{ opacity: 0.7 }}>
            {xp}/{xpForNextLevel} XP
          </div>
        </div>
      </div>

      {/* XP Progress Bar */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginBottom: '8px',
          fontSize: '13px'
        }}>
          <span style={{ color: tier.color, fontWeight: '600' }}>
            ⚡ Experience Points
          </span>
          <span style={{ color: tier.color }}>
            {progressPercent.toFixed(0)}%
          </span>
        </div>
        <div style={{
          width: '100%',
          height: '20px',
          background: 'rgba(255,255,255,0.1)',
          borderRadius: '10px',
          overflow: 'hidden',
          position: 'relative',
          border: `1px solid ${tier.color}30`
        }}>
          <div style={{
            width: `${progressPercent}%`,
            height: '100%',
            background: `linear-gradient(90deg, ${tier.color}, ${tier.color}CC)`,
            transition: 'width 0.5s ease',
            position: 'relative',
            overflow: 'hidden'
          }}>
            {/* Animated shine effect */}
            <div style={{
              position: 'absolute',
              top: 0,
              left: '-100%',
              width: '100%',
              height: '100%',
              background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)',
              animation: progressPercent > 95 ? 'shine 1s infinite' : 'none'
            }} />
          </div>
        </div>
        {progressPercent > 95 && (
          <div style={{
            marginTop: '8px',
            fontSize: '12px',
            color: tier.color,
            fontWeight: '600',
            textAlign: 'center',
            animation: 'pulse 1s infinite'
          }}>
            🎉 Almost to Level {level + 1}!
          </div>
        )}
      </div>

      {/* Streak Indicator */}
      {streak > 0 && (
        <div style={{
          padding: '14px',
          background: streak >= 10 ? 'var(--warning-light)' : 'var(--accent-light)',
          border: `1px solid ${streak >= 10 ? 'var(--warning)' : 'var(--accent)'}40`,
          borderRadius: 'var(--radius-md)',
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          transition: 'all var(--transition-base)'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}>
            <span style={{ fontSize: '24px' }}>🔥</span>
            <div>
              <div style={{
                fontSize: '13px',
                fontWeight: '600',
                color: streak >= 10 ? 'var(--warning)' : 'var(--accent)'
              }}>
                {streak >= 10 ? 'STREAK BONUS!' : 'Building Streak...'}
              </div>
              <div className="small" style={{ opacity: 0.8, marginTop: '2px' }}>
                {streak}s excellent focus
              </div>
            </div>
          </div>
          {streak >= 10 && (
            <div style={{
              fontSize: '12px',
              fontWeight: '700',
              color: 'var(--warning)',
              padding: '6px 10px',
              background: 'var(--warning-light)',
              borderRadius: 'var(--radius-sm)',
              border: `1px solid var(--warning)40`
            }}>
              +50% XP
            </div>
          )}
        </div>
      )}

      {/* Achievements */}
      {achievements.length > 0 && (
        <div style={{ marginTop: '16px' }}>
          <div className="small" style={{
            marginBottom: '10px',
            fontWeight: '600',
            color: '#f1f5f9'
          }}>
            🏆 Achievements Unlocked
          </div>
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px'
          }}>
            {achievements.map((achievement, idx) => (
              <div
                key={idx}
                style={{
                  padding: '6px 12px',
                  background: `${achievement.color}15`,
                  border: `1px solid ${achievement.color}30`,
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: '600',
                  color: achievement.color,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  animation: 'fadeIn 0.5s ease'
                }}
              >
                <span>{achievement.icon}</span>
                {achievement.text}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Stats */}
      <div style={{
        marginTop: '16px',
        padding: '12px',
        background: 'var(--glass)',
        borderRadius: 'var(--radius-md)',
        fontSize: '12px',
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: '12px'
      }}>
        <div>
          <div className="small" style={{ opacity: 0.7, marginBottom: '4px' }}>
            Total Focus Time
          </div>
          <div style={{ fontWeight: '600', color: tier.color, fontSize: '16px' }}>
            {totalFocusTime} min
          </div>
        </div>
        <div>
          <div className="small" style={{ opacity: 0.7, marginBottom: '4px' }}>
            Current Streak
          </div>
          <div style={{ fontWeight: '600', color: '#fb923c', fontSize: '16px' }}>
            {streak >= 10 ? `${streak}s 🔥` : `${streak}s`}
          </div>
        </div>
      </div>

      {!loaded && (
        <div style={{
          marginTop: '12px',
          textAlign: 'center',
          fontSize: '12px',
          opacity: 0.6
        }}>
          Loading progress...
        </div>
      )}

      <style>{`
        @keyframes shine {
          0% { left: -100%; }
          100% { left: 100%; }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }
      `}</style>
    </div>
  )
}
