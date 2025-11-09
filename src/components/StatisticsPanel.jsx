import React, { useState, useEffect } from 'react'

export default function StatisticsPanel({ userId }) {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchStatistics()
    const interval = setInterval(fetchStatistics, 30000)
    return () => clearInterval(interval)
  }, [userId])

  const fetchStatistics = async () => {
    try {
      setLoading(true)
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
          setStats(data)
          setError(null)
          setLoading(false)
          return
        }
      } catch {
        console.log('API not available, using localStorage fallback')
      }
      
      // Fallback: Use localStorage data
      const sessionHistory = localStorage.getItem('asm_session_history_v1')
      if (sessionHistory) {
        const sessions = JSON.parse(sessionHistory)
        const totalSessions = sessions.length
        const totalFocusTime = sessions.reduce((sum, s) => sum + (s.duration || 0), 0)
        const avgFocus = totalSessions > 0 
          ? Math.round(sessions.reduce((sum, s) => sum + (s.avgFocus || 0), 0) / totalSessions)
          : 0
        const totalTasksCompleted = sessions.reduce((sum, s) => sum + (s.tasksCompleted || 0), 0)
        
        setStats({
          total_sessions: totalSessions,
          total_focus_time: totalFocusTime,
          avg_focus: avgFocus,
          total_tasks_completed: totalTasksCompleted
        })
        setError(null)
      } else {
        setStats(null)
        setError(null)
      }
    } catch (err) {
      console.error('Error fetching statistics:', err)
      setError(null) // Don't show error, just use empty state
      setStats(null)
    } finally {
      setLoading(false)
    }
  }

  const formatTime = (seconds) => {
    if (!seconds) return '0m'
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    if (hours > 0) {
      return `${hours}h ${minutes}m`
    }
    return `${minutes}m`
  }

  if (loading) {
    return (
      <div className="card">
        <h3 style={{ margin: "0 0 8px 0", display: "flex", alignItems: "center", gap: "10px" }}>
          <span>📊</span>
          Statistics
        </h3>
        <div className="small">Loading statistics...</div>
      </div>
    )
  }

  if (error || !stats) {
    return (
      <div className="card">
        <h3 style={{ margin: "0 0 8px 0", display: "flex", alignItems: "center", gap: "10px" }}>
          <span>📊</span>
          Statistics
        </h3>
        <div className="small">No session data available yet. Start your first session!</div>
      </div>
    )
  }

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h3 style={{ margin: 0, display: "flex", alignItems: "center", gap: "10px" }}>
          <span>📊</span>
          Statistics
        </h3>
        <button
          onClick={fetchStatistics}
          style={{
            padding: "6px 12px",
            fontSize: "12px",
            background: "var(--accent)",
            color: "white",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer"
          }}
        >
          🔄 Refresh
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "12px" }}>
        <div style={{
          padding: "12px",
          background: "linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(139, 92, 246, 0.1) 100%)",
          borderRadius: "var(--radius-sm)",
          border: "1px solid rgba(99, 102, 241, 0.2)"
        }}>
          <div className="small" style={{ opacity: 0.7, marginBottom: "4px" }}>Total Sessions</div>
          <div style={{ fontSize: "24px", fontWeight: 700, color: "#6366f1" }}>
            {stats.total_sessions || 0}
          </div>
        </div>

        <div style={{
          padding: "12px",
          background: "linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(5, 150, 105, 0.1) 100%)",
          borderRadius: "var(--radius-sm)",
          border: "1px solid rgba(16, 185, 129, 0.2)"
        }}>
          <div className="small" style={{ opacity: 0.7, marginBottom: "4px" }}>Total Focus Time</div>
          <div style={{ fontSize: "24px", fontWeight: 700, color: "#10b981" }}>
            {formatTime(stats.total_focus_time || 0)}
          </div>
        </div>

        <div style={{
          padding: "12px",
          background: "linear-gradient(135deg, rgba(245, 158, 11, 0.1) 0%, rgba(217, 119, 6, 0.1) 100%)",
          borderRadius: "var(--radius-sm)",
          border: "1px solid rgba(245, 158, 11, 0.2)"
        }}>
          <div className="small" style={{ opacity: 0.7, marginBottom: "4px" }}>Avg Focus</div>
          <div style={{ fontSize: "24px", fontWeight: 700, color: "#f59e0b" }}>
            {Math.round(stats.avg_focus || 0)}%
          </div>
        </div>

        <div style={{
          padding: "12px",
          background: "linear-gradient(135deg, rgba(236, 72, 153, 0.1) 0%, rgba(219, 39, 119, 0.1) 100%)",
          borderRadius: "var(--radius-sm)",
          border: "1px solid rgba(236, 72, 153, 0.2)"
        }}>
          <div className="small" style={{ opacity: 0.7, marginBottom: "4px" }}>Best Streak</div>
          <div style={{ fontSize: "24px", fontWeight: 700, color: "#ec4899" }}>
            {stats.total_sessions || 0}
          </div>
        </div>
      </div>
    </div>
  )
}
