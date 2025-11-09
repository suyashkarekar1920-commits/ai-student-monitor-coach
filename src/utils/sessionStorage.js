// Session storage utility for persisting productivity data via SQLite backend
const API_URL = import.meta.env.VITE_API_URL || ''

// Helper to get auth headers
function getAuthHeaders() {
  const token = localStorage.getItem('token')
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  }
}

export const SessionStorage = {
  // Save a session snapshot
  async saveSession(sessionData) {
    try {
      const response = await fetch(`${API_URL}/api/sessions`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(sessionData)
      })
      
      const result = await response.json()
      if (result.success) {
        return result.session
      }
      throw new Error(result.error || 'Failed to save session')
    } catch (error) {
      console.error('Failed to save session:', error)
      // Fallback to localStorage
      return this.saveSessionLocal(sessionData)
    }
  },

  // Fallback to localStorage
  saveSessionLocal(sessionData) {
    try {
      const sessions = JSON.parse(localStorage.getItem('asm_sessions_backup') || '[]')
      const newSession = {
        id: Date.now(),
        timestamp: new Date().toISOString(),
        date: new Date().toLocaleDateString(),
        ...sessionData
      }
      sessions.push(newSession)
      localStorage.setItem('asm_sessions_backup', JSON.stringify(sessions.slice(-50)))
      return newSession
    } catch {
      return null
    }
  },

  // Get all sessions
  async getAllSessions() {
    try {
      const response = await fetch(`${API_URL}/api/sessions`, {
        headers: getAuthHeaders()
      })
      const result = await response.json()
      if (result.success) {
        return result.sessions
      }
      throw new Error(result.error)
    } catch (error) {
      console.error('Failed to fetch sessions:', error)
      // Fallback to localStorage
      return JSON.parse(localStorage.getItem('asm_sessions_backup') || '[]')
    }
  },

  // Get sessions from last N days
  async getRecentSessions(days = 7) {
    try {
      const response = await fetch(`${API_URL}/api/sessions?days=${days}`, {
        headers: getAuthHeaders()
      })
      const result = await response.json()
      if (result.success) {
        return result.sessions
      }
      throw new Error(result.error)
    } catch (error) {
      console.error('Failed to fetch recent sessions:', error)
      const sessions = await this.getAllSessions()
      const cutoff = Date.now() - (days * 24 * 60 * 60 * 1000)
      return sessions.filter(s => new Date(s.timestamp).getTime() >= cutoff)
    }
  },

  // Get weekly stats
  async getWeeklyStats() {
    try {
      const response = await fetch(`${API_URL}/api/weekly-stats`, {
        headers: getAuthHeaders()
      })
      const result = await response.json()
      if (result.success) {
        const statsObj = {}
        result.stats.forEach(stat => {
          statsObj[stat.date] = {
            date: stat.date,
            totalSessions: stat.total_sessions,
            totalDuration: stat.total_duration,
            totalFocusTime: stat.total_focus_time,
            avgFocus: stat.avg_focus,
            avgProductivity: stat.avg_productivity,
            sleepyAlerts: stat.sleepy_alerts
          }
        })
        return statsObj
      }
      throw new Error(result.error)
    } catch (error) {
      console.error('Failed to fetch weekly stats:', error)
      return {}
    }
  },

  // Get last 7 days for graphing
  async getLast7Days() {
    try {
      const response = await fetch(`${API_URL}/api/weekly-stats/last7`, {
        headers: getAuthHeaders()
      })
      const result = await response.json()
      if (result.success) {
        return result.stats
      }
      throw new Error(result.error)
    } catch (error) {
      console.error('Failed to fetch last 7 days:', error)
      // Return empty 7 days
      const result = []
      for (let i = 6; i >= 0; i--) {
        const date = new Date()
        date.setDate(date.getDate() - i)
        result.push({
          date: date.toLocaleDateString(),
          dayName: date.toLocaleDateString('en-US', { weekday: 'short' }),
          totalSessions: 0,
          totalDuration: 0,
          totalFocusTime: 0,
          avgFocus: 0,
          avgProductivity: 0,
          sleepyAlerts: 0
        })
      }
      return result
    }
  },

  // Clear all data
  async clearAll() {
    try {
      const response = await fetch(`${API_URL}/api/sessions/all`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      })
      const result = await response.json()
      if (result.success) {
        localStorage.removeItem('asm_sessions_backup')
        return true
      }
      throw new Error(result.error)
    } catch (error) {
      console.error('Failed to clear data:', error)
      return false
    }
  },

  // Export data as JSON
  async exportData() {
    try {
      const response = await fetch(`${API_URL}/api/export`, {
        headers: getAuthHeaders()
      })
      const result = await response.json()
      if (result.success) {
        return result.data
      }
      throw new Error(result.error)
    } catch (error) {
      console.error('Failed to export data:', error)
      return {
        sessions: [],
        weekly: {},
        exportedAt: new Date().toISOString()
      }
    }
  },

  // Import data from JSON
  async importData(data) {
    try {
      const response = await fetch(`${API_URL}/api/import`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(data)
      })
      const result = await response.json()
      return result.success
    } catch (error) {
      console.error('Failed to import data:', error)
      return false
    }
  }
}
