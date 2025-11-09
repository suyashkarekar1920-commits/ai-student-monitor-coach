// src/components/Leaderboard.jsx
import React, { useState, useEffect } from 'react'
import './Leaderboard.css'

export default function Leaderboard({ currentUserId }) {
  const [leaderboard, setLeaderboard] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchLeaderboard()
    // Refresh every 30 seconds
    const interval = setInterval(fetchLeaderboard, 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchLeaderboard = async () => {
    try {
      // Try to fetch from API first
      try {
        const response = await fetch('/api/leaderboard')
        if (response.ok) {
          const data = await response.json()
          setLeaderboard(data)
          setError(null)
          setLoading(false)
          return
        }
      } catch {
        // API not available, fall back to localStorage
        console.log('API not available, using localStorage fallback')
      }
      
      // Fallback: Use localStorage data
      const sessionHistory = localStorage.getItem('asm_session_history_v1')
      if (sessionHistory) {
        const sessions = JSON.parse(sessionHistory)
        
        // Group by user (for now, use a default user since we don't have multi-user)
        const userStats = {
          id: 'default-user',
          username: 'You',
          total_focus_time: sessions.reduce((sum, s) => sum + (s.duration || 0), 0),
          total_sessions: sessions.length,
          avg_focus: sessions.length > 0 
            ? Math.round(sessions.reduce((sum, s) => sum + (s.avgFocus || 0), 0) / sessions.length)
            : 0
        }
        
        setLeaderboard([userStats])
        setError(null)
      } else {
        setLeaderboard([])
        setError(null)
      }
    } catch (err) {
      console.error('Leaderboard error:', err)
      setError(null) // Don't show error, just show empty state
      setLeaderboard([])
    } finally {
      setLoading(false)
    }
  }

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    if (hours > 0) {
      return `${hours}h ${minutes}m`
    }
    return `${minutes}m`
  }

  const getMedalEmoji = (rank) => {
    if (rank === 1) return '🥇'
    if (rank === 2) return '🥈'
    if (rank === 3) return '🥉'
    return `#${rank}`
  }

  if (loading) {
    return (
      <div className="leaderboard-container">
        <div className="leaderboard-loading">Loading leaderboard...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="leaderboard-container">
        <div className="leaderboard-error">{error}</div>
      </div>
    )
  }

  return (
    <div className="leaderboard-container">
      <div className="leaderboard-header">
        <h3>🏆 Leaderboard</h3>
        <p className="leaderboard-subtitle">Top students by total focus time</p>
      </div>

      <div className="leaderboard-list">
        {leaderboard.length === 0 ? (
          <div className="leaderboard-empty">
            No data yet. Start your first study session!
          </div>
        ) : (
          leaderboard.map((user, index) => {
            const rank = index + 1
            const isCurrentUser = user.id === currentUserId
            
            return (
              <div 
                key={user.id} 
                className={`leaderboard-item ${isCurrentUser ? 'current-user' : ''} ${rank <= 3 ? 'top-three' : ''}`}
              >
                <div className="leaderboard-rank">
                  {getMedalEmoji(rank)}
                </div>
                
                <div className="leaderboard-user">
                  <div className="leaderboard-username">
                    {user.username}
                    {isCurrentUser && <span className="you-badge">You</span>}
                  </div>
                  <div className="leaderboard-stats">
                    <span>{user.total_sessions} sessions</span>
                    <span className="separator">•</span>
                    <span>{user.avg_focus}% avg focus</span>
                  </div>
                </div>
                
                <div className="leaderboard-time">
                  {formatTime(user.total_focus_time)}
                </div>
              </div>
            )
          })
        )}
      </div>

      {leaderboard.length > 0 && (
        <div className="leaderboard-footer">
          Showing top {leaderboard.length} students
        </div>
      )}
    </div>
  )
}
