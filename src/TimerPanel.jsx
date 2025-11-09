import React, { useEffect, useState } from 'react'

// src/TimerPanel.jsx (modify)
export default function TimerPanel({ onStart = () => {}, onStop = () => {} }) {
  const [running, setRunning] = useState(false)
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    let t
    if (running) {
      t = setInterval(() => setSeconds(s => s + 1), 1000)
    }
    return () => clearInterval(t)
  }, [running])

  const toggle = () => {
    setRunning(r => {
      const next = !r
      if (next) onStart()
      else onStop()
      return next
    })
  }

  return (
    <div>
      <div className="small" style={{ 
        fontSize: "12px",
        textTransform: "uppercase",
        letterSpacing: "1px",
        marginBottom: "8px",
        opacity: 0.7
      }}>
        Timer
      </div>
      <div className="timer" style={{ 
        fontSize: "48px",
        fontFamily: "monospace",
        letterSpacing: "4px",
        marginBottom: "20px",
        textAlign: "center",
        padding: "20px",
        background: "var(--glass)",
        borderRadius: "var(--radius-md)",
        border: "1px solid rgba(255,255,255,0.05)"
      }}>
        {Math.floor(seconds/60).toString().padStart(2,'0')}:{(seconds%60).toString().padStart(2,'0')}
      </div>
      <div style={{
        display: "flex",
        gap: "12px",
        justifyContent: "center",
        flexWrap: "wrap"
      }}>
        <button 
          className="btn" 
          onClick={toggle}
          style={{
            minWidth: "120px",
            fontSize: "15px",
            padding: "12px 24px"
          }}
        >
          {running ? '⏸️ Pause' : '▶️ Start'}
        </button>
        <button 
          className="btn ghost" 
          onClick={() => { setSeconds(0); setRunning(false); onStop(); }}
          style={{
            minWidth: "120px",
            fontSize: "15px",
            padding: "12px 24px"
          }}
        >
          🔄 Reset
        </button>
      </div>
    </div>
  )
}
