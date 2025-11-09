// src/hooks/useSessionStorage.js
import { useState } from 'react'

/**
 * Custom hook to persist session data to localStorage
 */
export function useSessionStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key)
      return item ? JSON.parse(item) : initialValue
    } catch (error) {
      console.error(`Error reading localStorage key "${key}":`, error)
      return initialValue
    }
  })

  const setValue = (value) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value
      setStoredValue(valueToStore)
      window.localStorage.setItem(key, JSON.stringify(valueToStore))
    } catch (error) {
      console.error(`Error setting localStorage key "${key}":`, error)
    }
  }

  return [storedValue, setValue]
}

/**
 * Save session data to history
 */
export function saveSessionToHistory(sessionData) {
  try {
    const history = JSON.parse(localStorage.getItem('asm_session_history') || '[]')
    const session = {
      id: Date.now(),
      date: new Date().toISOString(),
      duration: sessionData.duration,
      avgFocus: sessionData.avgFocus,
      maxFocus: sessionData.maxFocus,
      minFocus: sessionData.minFocus,
      drowsyEvents: sessionData.drowsyEvents,
      tasksCompleted: sessionData.tasksCompleted,
      tasksTotal: sessionData.tasksTotal,
    }
    history.push(session)
    // Keep last 100 sessions
    if (history.length > 100) {
      history.shift()
    }
    localStorage.setItem('asm_session_history', JSON.stringify(history))
    return session
  } catch (error) {
    console.error('Error saving session to history:', error)
    return null
  }
}

/**
 * Get session history
 */
export function getSessionHistory(limit = 30) {
  try {
    const history = JSON.parse(localStorage.getItem('asm_session_history') || '[]')
    return history.slice(-limit).reverse()
  } catch (error) {
    console.error('Error reading session history:', error)
    return []
  }
}

/**
 * Get statistics from session history
 */
export function getSessionStatistics(days = 7) {
  try {
    const history = getSessionHistory(365)
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - days)
    
    const recentSessions = history.filter(session => {
      return new Date(session.date) >= cutoffDate
    })
    
    if (recentSessions.length === 0) {
      return {
        totalSessions: 0,
        totalTime: 0,
        avgFocus: 0,
        avgSessionDuration: 0,
        totalTasksCompleted: 0,
        totalDrowsyEvents: 0,
      }
    }
    
    const totalTime = recentSessions.reduce((sum, s) => sum + (s.duration || 0), 0)
    const totalFocus = recentSessions.reduce((sum, s) => sum + (s.avgFocus || 0), 0)
    const totalTasks = recentSessions.reduce((sum, s) => sum + (s.tasksCompleted || 0), 0)
    const totalDrowsy = recentSessions.reduce((sum, s) => sum + (s.drowsyEvents || 0), 0)
    
    return {
      totalSessions: recentSessions.length,
      totalTime,
      avgFocus: totalFocus / recentSessions.length,
      avgSessionDuration: totalTime / recentSessions.length,
      totalTasksCompleted: totalTasks,
      totalDrowsyEvents: totalDrowsy,
    }
  } catch (error) {
    console.error('Error calculating statistics:', error)
    return null
  }
}


