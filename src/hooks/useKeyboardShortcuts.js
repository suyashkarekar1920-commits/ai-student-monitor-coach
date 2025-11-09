// src/hooks/useKeyboardShortcuts.js
import { useEffect } from 'react'

/**
 * Custom hook for keyboard shortcuts
 */
export function useKeyboardShortcuts({
  onTimerToggle,
  onTimerReset,
  onStatsToggle,
  onDebugToggle,
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ignore if typing in input/textarea
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
        return
      }

      // Space: Toggle timer
      if (e.key === ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault()
        if (onTimerToggle) onTimerToggle()
      }

      // Ctrl/Cmd + R: Reset timer
      if ((e.ctrlKey || e.metaKey) && e.key === 'r' && !e.shiftKey) {
        e.preventDefault()
        if (onTimerReset) onTimerReset()
      }

      // Ctrl/Cmd + S: Toggle stats
      if ((e.ctrlKey || e.metaKey) && e.key === 's' && !e.shiftKey) {
        e.preventDefault()
        if (onStatsToggle) onStatsToggle()
      }

      // Ctrl/Cmd + D: Toggle debug
      if ((e.ctrlKey || e.metaKey) && e.key === 'd' && !e.shiftKey) {
        e.preventDefault()
        if (onDebugToggle) onDebugToggle()
      }

      // ?: Show help
      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault()
        if (onDebugToggle) onDebugToggle()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onTimerToggle, onTimerReset, onStatsToggle, onDebugToggle])
}

