// src/components/PomodoroTimer.jsx
import React, { useState, useEffect, useRef, useCallback } from 'react'

export default function PomodoroTimer({ onBreakStart, onBreakEnd }) {
  const [minutes, setMinutes] = useState(25)
  const [seconds, setSeconds] = useState(0)
  const [isRunning, setIsRunning] = useState(false)
  const [isBreak, setIsBreak] = useState(false)
  const [pomodoroCount, setPomodoroCount] = useState(0)
  const intervalRef = useRef(null)

  const playNotificationSound = useCallback(() => {
    // Create a simple beep sound
    const audioContext = new (window.AudioContext || window.webkitAudioContext)()
    const oscillator = audioContext.createOscillator()
    const gainNode = audioContext.createGain()
    
    oscillator.connect(gainNode)
    gainNode.connect(audioContext.destination)
    
    oscillator.frequency.value = isBreak ? 400 : 600
    oscillator.type = 'sine'
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)
    
    oscillator.start(audioContext.currentTime)
    oscillator.stop(audioContext.currentTime + 0.5)
  }, [isBreak])

  const handleTimerComplete = useCallback(() => {
    setIsRunning(false)
    if (!isBreak) {
      // Work session completed - start break
      setPomodoroCount(prev => prev + 1)
      setIsBreak(true)
      setMinutes(pomodoroCount === 3 ? 15 : 5) // Long break after 4 pomodoros
      setSeconds(0)
      if (onBreakStart) onBreakStart()
      // Auto-start break timer
      setTimeout(() => setIsRunning(true), 1000)
    } else {
      // Break completed - start work session
      setIsBreak(false)
      setMinutes(25)
      setSeconds(0)
      if (onBreakEnd) onBreakEnd()
    }
    // Play notification sound
    playNotificationSound()
  }, [isBreak, pomodoroCount, onBreakStart, onBreakEnd, playNotificationSound])

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setSeconds(prev => {
          if (prev === 0) {
            setMinutes(prevMin => {
              if (prevMin === 0) {
                // Timer finished
                handleTimerComplete()
                return prevMin
              }
              return prevMin - 1
            })
            return 59
          }
          return prev - 1
        })
      }, 1000)
    } else {
      clearInterval(intervalRef.current)
    }

    return () => clearInterval(intervalRef.current)
  }, [isRunning, handleTimerComplete])

  const reset = () => {
    setIsRunning(false)
    setIsBreak(false)
    setMinutes(25)
    setSeconds(0)
  }

  const toggle = () => {
    setIsRunning(!isRunning)
  }

  const formatTime = (min, sec) => {
    return `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`
  }

  // Progress calculation (may be used for visual progress bar in future)
  // const progress = isBreak 
  //   ? ((minutes * 60 + seconds) / (pomodoroCount === 3 ? 15 * 60 : 5 * 60)) * 100
  //   : ((minutes * 60 + seconds) / (25 * 60)) * 100

  return (
    <div className="card">
      <h3 style={{ margin: "0 0 8px 0", display: "flex", alignItems: "center", gap: "10px" }}>
        <span>🍅</span>
        Pomodoro Timer
      </h3>
      <div className="small" style={{ marginBottom: "16px" }}>
        {isBreak ? `Break time! (${pomodoroCount === 3 ? 'Long break' : 'Short break'})` : `Focus session - Pomodoro ${pomodoroCount + 1}`}
      </div>

      <div style={{
        textAlign: "center",
        padding: "32px 24px",
        background: isBreak ? "var(--success-light)" : "var(--accent-light)",
        borderRadius: "var(--radius-md)",
        border: `2px solid ${isBreak ? "var(--success)" : "var(--accent)"}60`,
        marginBottom: "20px",
        position: "relative",
        transition: "all var(--transition-base)"
      }}>
        <div style={{
          fontSize: "64px",
          fontWeight: 700,
          fontFamily: "monospace",
          letterSpacing: "4px",
          color: isBreak ? "var(--success)" : "var(--accent)",
          marginBottom: "12px",
          lineHeight: "1",
          transition: "color var(--transition-base)",
          textShadow: `0 2px 8px ${isBreak ? "rgba(34, 197, 94, 0.3)" : "rgba(99, 102, 241, 0.3)"}`
        }}>
          {formatTime(minutes, seconds)}
        </div>
        
        <div className="small" style={{ 
          color: isBreak ? "var(--success)" : "var(--accent)",
          fontWeight: 600,
          opacity: 0.9
        }}>
          {isRunning ? "⏸️ Running" : isBreak ? "💤 Break Time" : "🎯 Focus Mode"}
        </div>
      </div>

      <div style={{ display: "flex", gap: "12px", justifyContent: "center" }}>
        <button
          className="btn"
          onClick={toggle}
          style={{ minWidth: "120px" }}
        >
          {isRunning ? "⏸️ Pause" : "▶️ Start"}
        </button>
        <button
          className="btn ghost"
          onClick={reset}
          style={{ minWidth: "120px" }}
        >
          🔄 Reset
        </button>
      </div>

      {pomodoroCount > 0 && (
        <div style={{
          marginTop: "16px",
          padding: "12px",
          background: "var(--glass)",
          borderRadius: "var(--radius-sm)",
          textAlign: "center"
        }}>
          <div className="small" style={{ opacity: 0.8 }}>
            Completed: {pomodoroCount} pomodoro{pomodoroCount !== 1 ? 's' : ''}
          </div>
        </div>
      )}
    </div>
  )
}


