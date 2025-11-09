// src/CoachPanel.jsx
import React, { useEffect, useState } from "react"

export default function CoachPanel({ focus, faceDetected, coachTextFromAI }) {
  // coachTextFromAI: string from Gemini API (auto-updated)
  const [message, setMessage] = useState("Let's start your study session 💪")
  const [level, setLevel] = useState("neutral") // 'good','warn','alert'
  const [isAIResponse, setIsAIResponse] = useState(false)

  // Update message when coachTextFromAI changes
  useEffect(() => {
    if (coachTextFromAI && coachTextFromAI.trim().length > 0) {
      setMessage(coachTextFromAI.trim())
      setIsAIResponse(true)
    } else {
      setIsAIResponse(false)
      // Fallback message while waiting for AI response
      if (!faceDetected || focus === 0) {
        setMessage("I can't see you — please return to your desk 📷")
      } else if (focus > 75) {
        setMessage("Awesome focus! Keep up this momentum 🔥")
      } else if (focus > 40) {
        setMessage("You're doing okay — try to refocus a bit 👀")
      } else {
        setMessage("Focus is dropping — take a 2-min break, then get back 💡")
      }
    }
  }, [coachTextFromAI, focus, faceDetected])

  // Update level/color based on focus (separate effect to always update colors)
  useEffect(() => {
    // Determine level based on focus for styling - always update when focus changes
    if (!faceDetected || focus === 0) {
      setLevel("alert") // Red - no face or 0% focus
    } else if (focus > 75) {
      setLevel("good") // Green - high focus
    } else if (focus > 40) {
      setLevel("warn") // Yellow - medium focus
    } else {
      setLevel("alert") // Red - low focus
    }
  }, [focus, faceDetected])

  const colorMap = {
    good: "var(--success)",
    warn: "var(--warning)",
    alert: "var(--danger)",
    neutral: "var(--text-muted)",
  }

  const bgColorMap = {
    good: "var(--success-light)",
    warn: "var(--warning-light)",
    alert: "var(--danger-light)",
    neutral: "var(--glass)",
  }

  return (
    <div
      className="card"
      style={{
        borderLeft: `4px solid ${colorMap[level]}`,
        transition: "all var(--transition-base)",
      }}
    >
      <h3 style={{ 
        margin: "0 0 16px 0",
        display: "flex",
        alignItems: "center",
        gap: "10px"
      }}>
        <span>🤖</span>
        AI Coach
      </h3>
      <div 
        className="small" 
        style={{ 
          color: colorMap[level], 
          fontSize: "15px",
          lineHeight: "1.7",
          fontWeight: 500,
          padding: "16px",
          background: bgColorMap[level],
          borderRadius: "var(--radius-md)",
          border: `1px solid ${colorMap[level]}40`,
          transition: "all var(--transition-base)",
          position: "relative"
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
          <span style={{ fontSize: "18px", flexShrink: 0 }}>
            {isAIResponse ? "✨" : "🤖"}
          </span>
          <div style={{ flex: 1 }}>
            {message}
          </div>
        </div>
      </div>
    </div>
  )
}
