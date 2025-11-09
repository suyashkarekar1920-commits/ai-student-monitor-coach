// src/hooks/useCoachAutoUpdate.js
import { useEffect, useRef } from "react"

/**
 * useCoachAutoUpdate
 * - sends small session summary to /api/coach periodically (rate-limited)
 * - setCoachText: function to update UI with returned coach message
 *
 * payload: { focusPercent, recentTrendArray, tasksSummaryString, sessionSeconds }
 */
export default function useCoachAutoUpdate({
  focusPercent,
  recentTrend,
  tasksSummary,
  sessionSeconds,
  setCoachText,
  enabled = true,
}) {
  const lastSent = useRef(0)
  const lastValuesRef = useRef({ focusPercent: 0, sessionSeconds: 0, tasksSummary: '' })
  const intervalRef = useRef(null)
  
  // Use refs to store latest values (avoid closure issues)
  const valuesRef = useRef({ focusPercent, tasksSummary, sessionSeconds, setCoachText, recentTrend })
  
  // Update refs when values change (doesn't trigger re-render)
  // We update the ref on every render, but this doesn't cause re-renders itself
  valuesRef.current = { focusPercent, tasksSummary, sessionSeconds, setCoachText, recentTrend }

  useEffect(() => {
    if (!enabled) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      return
    }

    // Use interval instead of effect with dependencies to avoid infinite loops
    if (!intervalRef.current) {
      intervalRef.current = setInterval(() => {
        const now = Date.now()
        // Rate limit: at most once every 8 seconds
        if (now - lastSent.current < 8000) return
        
        // Get latest values from ref (always gets current values)
        const { focusPercent: currentFocus, sessionSeconds: currentSeconds, tasksSummary: currentTasks, setCoachText: updateCoach, recentTrend: currentTrend } = valuesRef.current
        
        const roundedFocus = Math.round(currentFocus || 0)
        const roundedSeconds = Math.round(currentSeconds || 0)
        const tasks = currentTasks || ""
        
        const lastValues = lastValuesRef.current
        // Only update if focus changed by more than 5% or session seconds changed by more than 5 seconds
        const focusChanged = Math.abs(roundedFocus - lastValues.focusPercent) > 5
        const timeChanged = Math.abs(roundedSeconds - lastValues.sessionSeconds) > 5
        const tasksChanged = tasks !== lastValues.tasksSummary
        
        if (!focusChanged && !timeChanged && !tasksChanged) {
          return // Skip if no significant change
        }
        
        lastSent.current = now
        lastValuesRef.current = {
          focusPercent: roundedFocus,
          sessionSeconds: roundedSeconds,
          tasksSummary: tasks
        }

        const payload = {
          focusPercent: roundedFocus,
          recentTrend: Array.isArray(currentTrend) ? currentTrend.slice(-30) : [],
          tasksSummary: tasks,
          sessionSeconds: roundedSeconds,
        }

        fetch("/api/coach", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
          .then((r) => r.json())
          .then((j) => {
            if (j && j.coach && updateCoach) {
              updateCoach(String(j.coach))
            }
          })
          .catch((err) => {
            console.warn("Coach fetch error", err)
          })
      }, 2000) // Check every 2 seconds
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [enabled]) // Only depend on enabled flag
}
