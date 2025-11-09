import React, { useEffect, useState } from 'react'

export default function WeeklyProductivityGraph({ userId }) {
  const [weeklyData, setWeeklyData] = useState([])
  const [selectedMetric, setSelectedMetric] = useState('avgProductivity')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
    const interval = setInterval(loadData, 30000)
    return () => clearInterval(interval)
  }, [userId])

  const loadData = async () => {
    try {
      setLoading(true)
      // Try API first
      try {
        const token = localStorage.getItem('token')
        const response = await fetch('/api/weekly-stats/last7', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        })

        if (response.ok) {
          const data = await response.json()
          setWeeklyData(data.stats || [])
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
        // Group by day
        const dayMap = {}
        sessions.forEach(session => {
          const date = new Date(session.date)
          const dayKey = date.toISOString().split('T')[0]
          if (!dayMap[dayKey]) {
            dayMap[dayKey] = {
              dayName: date.toLocaleDateString('en-US', { weekday: 'short' }),
              avgProductivity: 0,
              avgFocus: 0,
              totalDuration: 0,
              totalSessions: 0
            }
          }
          dayMap[dayKey].avgFocus += session.avgFocus || 0
          dayMap[dayKey].totalDuration += session.duration || 0
          dayMap[dayKey].totalSessions += 1
        })
        
        // Calculate averages and get last 7 days
        const last7Days = []
        for (let i = 6; i >= 0; i--) {
          const date = new Date()
          date.setDate(date.getDate() - i)
          const dayKey = date.toISOString().split('T')[0]
          const dayData = dayMap[dayKey] || {
            dayName: date.toLocaleDateString('en-US', { weekday: 'short' }),
            avgProductivity: 0,
            avgFocus: 0,
            totalDuration: 0,
            totalSessions: 0
          }
          if (dayData.totalSessions > 0) {
            dayData.avgFocus = Math.round(dayData.avgFocus / dayData.totalSessions)
            dayData.avgProductivity = dayData.avgFocus // Use focus as productivity proxy
          }
          last7Days.push(dayData)
        }
        setWeeklyData(last7Days)
      } else {
        setWeeklyData([])
      }
    } catch (err) {
      console.error('Error fetching weekly data:', err)
      setWeeklyData([])
    } finally {
      setLoading(false)
    }
  }

  const metrics = {
    avgProductivity: { 
      label: 'Avg Productivity Score', 
      color: 'var(--accent)', 
      unit: '',
      format: v => Math.round(v)
    },
    avgFocus: { 
      label: 'Avg Focus %', 
      color: 'var(--success)', 
      unit: '%',
      format: v => Math.round(v)
    },
    totalDuration: { 
      label: 'Total Study Time', 
      color: 'var(--warning)', 
      unit: 'min',
      format: v => Math.round(v / 60)
    },
    totalSessions: { 
      label: 'Sessions Count', 
      color: '#ec4899', 
      unit: '',
      format: v => v
    }
  }

  const currentMetric = metrics[selectedMetric]
  const maxValue = Math.max(...weeklyData.map(d => currentMetric.format(d[selectedMetric] || 0)), 1)

  if (loading) {
    return (
      <div className="card">
        <h3 style={{ margin: 0 }}>📈 Weekly Productivity</h3>
        <div className="small" style={{ marginTop: '12px' }}>Loading weekly data...</div>
      </div>
    )
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h3 style={{ margin: 0 }}>📈 Weekly Productivity</h3>
      </div>

      {/* Metric Selector */}
      <div style={{
        display: 'flex',
        gap: '8px',
        marginBottom: '20px',
        flexWrap: 'wrap'
      }}>
        {Object.entries(metrics).map(([key, metric]) => (
          <button
            key={key}
            onClick={() => setSelectedMetric(key)}
            className={selectedMetric === key ? "btn" : "btn ghost"}
            style={{
              padding: '8px 14px',
              fontSize: '12px',
              minWidth: 'auto',
              background: selectedMetric === key ? `linear-gradient(135deg, ${metric.color}, ${metric.color}CC)` : 'transparent',
              border: `1px solid ${selectedMetric === key ? metric.color : 'var(--card-border)'}`,
              borderRadius: 'var(--radius-sm)',
              color: selectedMetric === key ? 'white' : 'var(--text-secondary)',
              fontWeight: selectedMetric === key ? '600' : '500',
              transition: 'all var(--transition-base)'
            }}
          >
            {metric.label}
          </button>
        ))}
      </div>

      {/* Bar Chart */}
      <div style={{
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'space-around',
        height: '200px',
        gap: '8px',
        padding: '0 4px',
        marginBottom: '12px',
        borderBottom: '2px solid rgba(255,255,255,0.1)'
      }}>
        {weeklyData.map((day, idx) => {
          const value = currentMetric.format(day[selectedMetric] || 0)
          const heightPercent = maxValue > 0 ? (value / maxValue) * 100 : 0

          return (
            <div
              key={idx}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              {/* Value label */}
              <div style={{
                fontSize: '11px',
                fontWeight: '600',
                color: currentMetric.color,
                minHeight: '16px'
              }}>
                {value > 0 ? `${value}${currentMetric.unit}` : ''}
              </div>

              {/* Bar */}
              <div style={{
                width: '100%',
                height: `${heightPercent}%`,
                minHeight: value > 0 ? '4px' : '0',
                background: `linear-gradient(180deg, ${currentMetric.color}, ${currentMetric.color}CC)`,
                borderRadius: '4px 4px 0 0',
                transition: 'all 0.3s ease',
                position: 'relative',
                boxShadow: value > 0 ? `0 0 12px ${currentMetric.color}40` : 'none'
              }}>
                {/* Shine effect */}
                {value > 0 && (
                  <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: '50%',
                    background: 'linear-gradient(180deg, rgba(255,255,255,0.2), transparent)',
                    borderRadius: '4px 4px 0 0'
                  }} />
                )}
              </div>

              {/* Day label */}
              <div style={{
                fontSize: '11px',
                color: '#94a3b8',
                fontWeight: '500'
              }}>
                {day.dayName}
              </div>
            </div>
          )
        })}
      </div>

      {/* Summary Stats */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: '12px',
        marginTop: '16px'
      }}>
        <div style={{
          padding: '14px',
          background: 'var(--glass)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--card-border)',
          transition: 'all var(--transition-base)'
        }}>
          <div className="small" style={{ marginBottom: '6px', opacity: 0.8, fontWeight: 600 }}>
            This Week Total
          </div>
          <div style={{
            fontSize: '22px',
            fontWeight: '700',
            color: currentMetric.color,
            fontFamily: 'monospace',
            transition: 'color var(--transition-base)'
          }}>
            {weeklyData.reduce((sum, d) => sum + currentMetric.format(d[selectedMetric] || 0), 0)}
            {currentMetric.unit}
          </div>
        </div>

        <div style={{
          padding: '14px',
          background: 'var(--glass)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--card-border)',
          transition: 'all var(--transition-base)'
        }}>
          <div className="small" style={{ marginBottom: '6px', opacity: 0.8, fontWeight: 600 }}>
            Daily Average
          </div>
          <div style={{
            fontSize: '22px',
            fontWeight: '700',
            color: currentMetric.color,
            fontFamily: 'monospace',
            transition: 'color var(--transition-base)'
          }}>
            {Math.round(weeklyData.reduce((sum, d) => sum + currentMetric.format(d[selectedMetric] || 0), 0) / 7)}
            {currentMetric.unit}
          </div>
        </div>
      </div>

      {/* Quick insights */}
      {weeklyData.length > 0 && (
        <div style={{
          marginTop: '16px',
          padding: '16px',
          background: 'var(--accent-light)',
          border: '1px solid var(--accent)40',
          borderRadius: 'var(--radius-md)',
          fontSize: '13px',
          lineHeight: '1.7',
          transition: 'all var(--transition-base)',
          animation: 'fadeIn 0.5s ease-out'
        }}>
          <div style={{ fontWeight: '600', marginBottom: '10px', color: 'var(--accent)', fontSize: '14px' }}>
            📊 Weekly Insights
          </div>
          <div style={{ color: 'var(--text-secondary)' }}>
            {weeklyData.some(d => d.totalSessions > 0) ? (
              <>
                <div>• Active days: {weeklyData.filter(d => d.totalSessions > 0).length}/7</div>
                <div>• Total sessions: {weeklyData.reduce((s, d) => s + d.totalSessions, 0)}</div>
                <div>• Study time: {Math.round(weeklyData.reduce((s, d) => s + d.totalDuration, 0) / 60)} minutes</div>
              </>
            ) : (
              <div style={{ opacity: 0.8 }}>Start your first session to see insights here!</div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
