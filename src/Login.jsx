// src/Login.jsx
import React, { useState } from 'react'
import './Login.css'

export default function Login({ onLoginSuccess }) {
  const [isLogin, setIsLogin] = useState(true)
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    confirmPassword: ''
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [leaderboard, setLeaderboard] = useState([])
  const [showLeaderboard, setShowLeaderboard] = useState(true)

  // Fetch leaderboard on component mount
  React.useEffect(() => {
    fetchLeaderboard()
  }, [])

  const fetchLeaderboard = async () => {
    try {
      const response = await fetch('/api/leaderboard')
      if (!response.ok) {
        throw new Error('API not available')
      }
      const contentType = response.headers.get('content-type')
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Invalid response type')
      }
      const data = await response.json()
      setLeaderboard(data)
    } catch (err) {
      // API not available - use localStorage fallback or show empty leaderboard
      console.log('API not available, using localStorage fallback for leaderboard')
      try {
        const sessionHistory = localStorage.getItem('asm_session_history_v1')
        if (sessionHistory) {
          const sessions = JSON.parse(sessionHistory)
          if (sessions.length > 0) {
            // Create a simple leaderboard from localStorage data
            const userStats = {
              id: 'local-user',
              username: 'You',
              total_focus_time: sessions.reduce((sum, s) => sum + (s.duration || 0), 0),
              total_sessions: sessions.length,
              avg_focus: sessions.length > 0 
                ? Math.round(sessions.reduce((sum, s) => sum + (s.avgFocus || 0), 0) / sessions.length)
                : 0
            }
            setLeaderboard([userStats])
          }
        }
      } catch (localErr) {
        // Ignore localStorage errors
        console.log('Could not load leaderboard from localStorage')
      }
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    // Validation
    if (formData.username.length < 3) {
      setError('Username must be at least 3 characters')
      setLoading(false)
      return
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters')
      setLoading(false)
      return
    }

    if (!isLogin && formData.password !== formData.confirmPassword) {
      setError('Passwords do not match')
      setLoading(false)
      return
    }

    try {
      // Try API first
      try {
        const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register'
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: formData.username,
            password: formData.password
          })
        })

        if (response.ok) {
          const contentType = response.headers.get('content-type')
          if (contentType && contentType.includes('application/json')) {
            const data = await response.json()
            // Store token and user info
            localStorage.setItem('token', data.token || 'local-token')
            localStorage.setItem('user', JSON.stringify(data.user))
            onLoginSuccess(data.user)
            setLoading(false)
            return
          }
        }
      } catch (apiErr) {
        // API not available, fall back to localStorage-based auth
        console.log('API not available, using localStorage fallback')
      }

      // Fallback: Use localStorage-based authentication
      if (isLogin) {
        // For login, check if user exists in localStorage
        const storedUser = localStorage.getItem('user')
        if (storedUser) {
          const user = JSON.parse(storedUser)
          if (user.username === formData.username) {
            // User exists, allow login (simplified - no password check in localStorage mode)
            localStorage.setItem('token', 'local-token')
            onLoginSuccess(user)
            setLoading(false)
            return
          }
        }
        // New user or user doesn't match - create/update user in localStorage
        const newUser = {
          id: Date.now().toString(),
          username: formData.username,
          totalFocusTime: 0,
          totalSessions: 0,
          avgFocus: 0
        }
        localStorage.setItem('user', JSON.stringify(newUser))
        localStorage.setItem('token', 'local-token')
        onLoginSuccess(newUser)
      } else {
        // Registration - create new user
        const newUser = {
          id: Date.now().toString(),
          username: formData.username,
          totalFocusTime: 0,
          totalSessions: 0,
          avgFocus: 0
        }
        localStorage.setItem('user', JSON.stringify(newUser))
        localStorage.setItem('token', 'local-token')
        onLoginSuccess(newUser)
      }
    } catch (err) {
      setError(err.message || 'Authentication failed')
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
    setError('')
  }

  return (
    <div className="login-container">
      <div className="login-background">
        <div className="floating-circle circle-1"></div>
        <div className="floating-circle circle-2"></div>
        <div className="floating-circle circle-3"></div>
      </div>

      <div className="login-content">
        <div className="login-header">
          <div className="logo-container">
            <div className="logo-icon">🎓</div>
            <h1 className="app-title">AI Student Monitor</h1>
          </div>
          <p className="app-subtitle">Track your focus. Boost your productivity. Achieve your goals.</p>
        </div>

        <div className="login-main">
          <div className="form-card">
            <div className="card-header">
              <h2>{isLogin ? 'Welcome Back!' : 'Join Us Today'}</h2>
              <p>{isLogin ? 'Login to continue your journey' : 'Create an account to get started'}</p>
            </div>

            <form onSubmit={handleSubmit} className="auth-form">
              <div className="form-group">
                <label htmlFor="username">
                  <span className="label-icon">👤</span>
                  Username
                </label>
                <input
                  type="text"
                  id="username"
                  name="username"
                  value={formData.username}
                  onChange={handleInputChange}
                  placeholder="Enter your username"
                  required
                  disabled={loading}
                />
              </div>

              <div className="form-group">
                <label htmlFor="password">
                  <span className="label-icon">🔒</span>
                  Password
                </label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  placeholder="Enter your password"
                  required
                  disabled={loading}
                />
              </div>

              {!isLogin && (
                <div className="form-group">
                  <label htmlFor="confirmPassword">
                    <span className="label-icon">🔐</span>
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    id="confirmPassword"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    placeholder="Confirm your password"
                    required
                    disabled={loading}
                  />
                </div>
              )}

              {error && (
                <div className="error-message animate-shake">
                  <span className="error-icon">⚠️</span>
                  {error}
                </div>
              )}

              <button type="submit" className="submit-btn" disabled={loading}>
                {loading ? (
                  <span className="loading-spinner"></span>
                ) : (
                  <>
                    <span>{isLogin ? 'Login' : 'Sign Up'}</span>
                    <span className="btn-icon">→</span>
                  </>
                )}
              </button>

              <div className="form-footer">
                <p>
                  {isLogin ? "Don't have an account?" : "Already have an account?"}
                  <button
                    type="button"
                    className="switch-btn"
                    onClick={() => {
                      setIsLogin(!isLogin)
                      setError('')
                      setFormData({ username: '', password: '', confirmPassword: '' })
                    }}
                    disabled={loading}
                  >
                    {isLogin ? 'Sign Up' : 'Login'}
                  </button>
                </p>
              </div>
            </form>
          </div>

          <div className="leaderboard-card">
            <div className="card-header">
              <h2>
                <span className="header-icon">🏆</span>
                Top Performers
              </h2>
              <button
                className="toggle-btn"
                onClick={() => setShowLeaderboard(!showLeaderboard)}
              >
                {showLeaderboard ? '▼' : '▶'}
              </button>
            </div>

            <div className={`leaderboard-content ${showLeaderboard ? 'expanded' : ''}`}>
              {leaderboard.length > 0 ? (
                <div className="leaderboard-list">
                  {leaderboard.map((user, index) => (
                    <div
                      key={user.id}
                      className={`leaderboard-item rank-${index + 1}`}
                      style={{ animationDelay: `${index * 0.1}s` }}
                    >
                      <div className="rank-badge">
                        {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`}
                      </div>
                      <div className="user-info">
                        <div className="username">{user.username}</div>
                        <div className="stats">
                          <span className="focus-time">⏱️ {Math.floor(user.total_focus_time / 60)}h {user.total_focus_time % 60}m</span>
                          <span className="sessions">📚 {user.total_sessions} sessions</span>
                        </div>
                      </div>
                      <div className="focus-score">{user.avg_focus}%</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-leaderboard">
                  <p>No data yet. Be the first to top the leaderboard! 🚀</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <footer className="login-footer">
          <div className="footer-content">
            <p className="copyright">
              © {new Date().getFullYear()} AI Student Monitor. All rights reserved.
            </p>
            <div className="footer-links">
              <a href="#privacy">Privacy</a>
              <span className="separator">•</span>
              <a href="#terms">Terms</a>
              <span className="separator">•</span>
              <a href="#contact">Contact</a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}
