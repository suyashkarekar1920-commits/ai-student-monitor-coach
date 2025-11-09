// src/App.jsx
import React, { useEffect, useRef, useState } from "react"
import WebcamMonitor from "./WebcamMonitor"
import TimerPanel from "./TimerPanel"
import TasksPanel from "./TasksPanel"
import FocusChart from "./FocusChart"
import CoachPanel from "./CoachPanel"
import GeminiChatbot from "./GeminiChatbot"
import PomodoroTimer from "./components/PomodoroTimer"
import WeeklyProductivityGraph from "./components/WeeklyProductivityGraph"
import StatisticsPanel from "./components/StatisticsPanel"
import SessionAnalytics from "./components/SessionAnalytics"
import SessionSummary from "./components/SessionSummary"
import ProgressGamification from "./components/ProgressGamification"
import Leaderboard from "./components/Leaderboard"
import useGeminiCoach from "./hooks/useGeminiCoach"
import "./App.css"

export default function App({ user, onLogout }) {
  // core metrics
  const [focusPercent, setFocusPercent] = useState(0)
  const [faceDetected, setFaceDetected] = useState(false)
  const [coachTextFromAI, setCoachTextFromAI] = useState("")
  const [sleepyCount, setSleepyCount] = useState(0)
  const recentTrendRef = useRef([]) // stores recent focus samples (numbers)
  const sessionStartRef = useRef(null)
  const [sessionSeconds, setSessionSeconds] = useState(0)
  const [timerRunning] = useState(true) // Timer always running for session tracking
  const [tasks, setTasks] = useState([]) // Add tasks state for chatbot integration

  // Set Gemini API key in localStorage (if provided via environment variable)
  useEffect(() => {
    const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY
    if (GEMINI_API_KEY) {
      localStorage.setItem('gemini_api_key', GEMINI_API_KEY)
    }
  }, [])

  // Load tasks from localStorage for chatbot integration
  useEffect(() => {
    const updateTasks = () => {
      const raw = localStorage.getItem('asm_tasks_v1')
      if (raw) {
        setTasks(JSON.parse(raw))
      }
    }
    
    updateTasks()
    
    // Listen for storage changes to update tasks in real-time
    const interval = setInterval(updateTasks, 1000)
    return () => clearInterval(interval)
  }, [])

  // update focus buffer whenever focusPercent changes (rate-limited by incoming updates)
  useEffect(() => {
    const buf = recentTrendRef.current
    buf.push(Math.round(focusPercent))
    if (buf.length > 120) buf.shift() // keep last 120 samples (~2 minutes)
  }, [focusPercent])

  // session timer (simple): increments sessionSeconds while timerRunning
  useEffect(() => {
    let t
    if (timerRunning) {
      sessionStartRef.current = sessionStartRef.current || Date.now()
      t = setInterval(() => {
        setSessionSeconds(Math.floor((Date.now() - sessionStartRef.current) / 1000))
      }, 1000)
    } else {
      clearInterval(t)
    }
    return () => clearInterval(t)
  }, [timerRunning])

  // hook: automatically call Gemini API for AI coach messages
  useGeminiCoach({
    focusPercent,
    sessionSeconds,
    tasks,
    faceDetected,
    sleepyCount,
    setCoachText: setCoachTextFromAI,
    enabled: true,
  })

  return (
    <div style={{ minHeight: '100vh' }}>
      {/* Header */}
      <div className="header" style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px', flex: 1 }}>
          <div>
            <div className="title" style={{ fontSize: '24px', marginBottom: '4px' }}>
              🎓 AI Student Monitor & Productivity Coach
            </div>
            <div className="small" style={{ marginTop: '4px', opacity: 0.7 }}>
              By Suyash Shridhar Karekar
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          {user && (
            <div style={{ textAlign: 'right', marginRight: '16px' }}>
              <div className="small" style={{ fontSize: '12px', opacity: 0.7, marginBottom: '4px' }}>
                User: {user.username}
              </div>
              <button 
                onClick={onLogout}
                className="btn"
                style={{ 
                  padding: '8px 16px', 
                  fontSize: '12px',
                  background: 'var(--danger)',
                  border: 'none'
                }}
              >
                Logout
              </button>
            </div>
          )}
          <div style={{ 
            textAlign: 'right', 
            padding: '16px 24px',
            background: 'var(--glass)',
            backdropFilter: 'blur(20px)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--card-border)',
            minWidth: '140px',
            transition: 'all var(--transition-base)'
          }}>
            <div className="small" style={{ 
              fontSize: '12px',
              textTransform: 'uppercase',
              letterSpacing: '1px',
              marginBottom: '8px',
              opacity: 0.8,
              fontWeight: 600
            }}>
              Current Focus
            </div>
            <div className="timer" style={{ 
              fontSize: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: '8px',
              fontWeight: '700',
              fontFamily: 'monospace'
            }}>
              {Math.round(focusPercent)}%
              <span style={{ fontSize: '20px' }}>
                {faceDetected ? "👀" : "🚫"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Three Column Layout */}
      <div className="container">
        <div style={{ 
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
          gap: '24px',
          alignItems: 'start'
        }}>
          
          {/* Column 1: Leaderboard, Progress & Rewards, Weekly Productivity */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div className="card">
              <Leaderboard currentUserId={user?.id} />
            </div>

            <div className="card">
              <ProgressGamification 
                focusPercent={focusPercent}
                sessionSeconds={sessionSeconds}
                userId={user?.id} 
              />
            </div>

            <div className="card">
              <WeeklyProductivityGraph userId={user?.id} />
            </div>
          </div>

          {/* Column 2: Live Monitor, AI Coach, Pomodoro Timer, Focus Graph */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div className="card">
              <h3 style={{ margin: "0 0 8px 0", display: "flex", alignItems: "center", gap: "10px" }}>
                <span>📹</span>
                Live Monitor
              </h3>
              <div className="small" style={{ marginBottom: "16px", opacity: 0.8 }}>
                Face & eye detection runs locally in your browser — no server upload.
              </div>
              <WebcamMonitor
                debug={false}
                onFocusUpdate={(p, face) => {
                  setFocusPercent(p);
                  setFaceDetected(face);
                }}
                onEyeState={(state) => {
                  // Update sleepy count when camera detects drowsiness
                  // The Gemini AI coach will automatically generate appropriate messages based on this
                  if (state === "sleepy") {
                    setSleepyCount(c => c + 1);
                  }
                  // Note: 'awake' state doesn't need to reset count, just let Gemini coach handle it
                }}
              />
            </div>

            <div className="card">
              <CoachPanel 
                focus={focusPercent} 
                faceDetected={faceDetected} 
                coachTextFromAI={coachTextFromAI}
              />
            </div>

            <div className="card">
              <h3 style={{ margin: "0 0 12px 0", display: "flex", alignItems: "center", gap: "10px" }}>
                <span>🍅</span>
                Pomodoro Timer
              </h3>
              <PomodoroTimer />
            </div>

            <div className="card">
              <h4 style={{ margin: "0 0 8px 0", display: "flex", alignItems: "center", gap: "10px" }}>
                <span>📊</span>
                Focus Trend
              </h4>
              <div className="small" style={{ marginBottom: "12px", opacity: 0.8 }}>
                Realtime focus percentage — recent history (last ~1-2 minutes)
              </div>
              <FocusChart focus={focusPercent} />
            </div>
          </div>

          {/* Column 3: Tasks, Statistics, Session Analytics */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div className="card">
              <h3 style={{ margin: "0 0 12px 0", display: "flex", alignItems: "center", gap: "10px" }}>
                <span>✅</span>
                Tasks
              </h3>
              <TasksPanel />
            </div>

            <div className="card">
              <StatisticsPanel userId={user?.id} />
            </div>

            <div className="card">
              <SessionAnalytics 
                focusPercent={focusPercent}
                faceDetected={faceDetected}
                sleepyCount={sleepyCount}
                sessionSeconds={sessionSeconds}
              />
            </div>

            <div className="card">
              <SessionSummary 
                focusPercent={focusPercent}
                faceDetected={faceDetected}
                sleepyCount={sleepyCount}
              />
            </div>
          </div>
        </div>
      </div>
      
      {/* Gemini AI Study Assistant - Floating */}
      <GeminiChatbot 
        focus={focusPercent}
        sessionSeconds={sessionSeconds}
        tasks={tasks}
      />
    </div>
  )
}
