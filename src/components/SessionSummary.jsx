import React from 'react'

export default function SessionSummary({ focusPercent, faceDetected, sleepyCount }) {
  return (
    <div className="card">
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: '10px', 
        marginBottom: '16px' 
      }}>
        <span style={{ fontSize: '20px' }}>📈</span>
        <h3 style={{ margin: 0, fontSize: '20px', fontWeight: 700 }}>
          Session Summary
        </h3>
      </div>

      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '10px',
        marginBottom: '12px'
      }}>
        {/* Focus */}
        <div style={{
          padding: '10px 16px',
          borderRadius: 'var(--radius-md)',
          background: 'rgba(99, 102, 241, 0.2)',
          border: '1px solid rgba(99, 102, 241, 0.4)',
          display: 'inline-block'
        }}>
          <span style={{ 
            fontWeight: 600, 
            color: '#e2e8f0',
            fontSize: '14px'
          }}>
            Focus: {Math.round(focusPercent || 0)}%
          </span>
        </div>

        {/* Face */}
        <div style={{
          padding: '10px 16px',
          borderRadius: 'var(--radius-md)',
          background: faceDetected 
            ? 'rgba(16, 185, 129, 0.2)' 
            : 'rgba(107, 114, 128, 0.2)',
          border: `1px solid ${faceDetected ? 'rgba(16, 185, 129, 0.4)' : 'rgba(107, 114, 128, 0.4)'}`,
          display: 'inline-block'
        }}>
          <span style={{ 
            fontWeight: 600, 
            color: '#e2e8f0',
            fontSize: '14px'
          }}>
            Face: {faceDetected ? 'Present' : 'Absent'}
          </span>
        </div>

        {/* Drowsy events */}
        <div style={{
          padding: '10px 16px',
          borderRadius: 'var(--radius-md)',
          background: 'rgba(107, 114, 128, 0.2)',
          border: '1px solid rgba(107, 114, 128, 0.4)',
          display: 'inline-block'
        }}>
          <span style={{ 
            fontWeight: 600, 
            color: '#e2e8f0',
            fontSize: '14px'
          }}>
            Drowsy events: {sleepyCount || 0}
          </span>
        </div>
      </div>

      <div className="small" style={{ 
        opacity: 0.7,
        color: 'var(--text-secondary)',
        fontSize: '12px'
      }}>
        Current session statistics
      </div>
    </div>
  )
}

