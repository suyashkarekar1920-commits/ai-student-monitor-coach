import React, { useEffect, useState } from 'react'

const STORAGE_KEY = 'asm_tasks_v1'

export default function TasksPanel() {
  const [tasks, setTasks] = useState([])
  const [text, setText] = useState('')

  useEffect(()=>{
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) setTasks(JSON.parse(raw))
  }, [])

  useEffect(()=> {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
  }, [tasks])

  function addTask() {
    if (!text.trim()) return
    setTasks(t => [{id:Date.now(), text:text.trim(), done:false}, ...t])
    setText('')
  }
  function toggle(id){
    setTasks(t => t.map(x => x.id===id ? {...x, done:!x.done} : x))
  }
  function remove(id){
    setTasks(t => t.filter(x=>x.id!==id))
  }

  return (
    <div>
      <div style={{
        display: 'flex',
        gap: 12,
        marginBottom: 16
      }}>
        <input 
          value={text} 
          onChange={(e)=>setText(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && addTask()}
          placeholder="Add a new study task..." 
          style={{
            flex: 1,
            padding: '12px 16px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--card-border)',
            background: 'var(--glass)',
            color: '#e2e8f0',
            fontSize: '14px',
            transition: 'all 0.2s ease',
            fontFamily: 'inherit'
          }}
          onFocus={(e) => {
            e.target.style.borderColor = 'var(--accent)';
            e.target.style.background = 'var(--glass-strong)';
          }}
          onBlur={(e) => {
            e.target.style.borderColor = 'var(--card-border)';
            e.target.style.background = 'var(--glass)';
          }}
        />
        <button 
          className="btn" 
          onClick={addTask}
          style={{
            padding: '12px 20px',
            fontSize: '14px'
          }}
        >
          ➕ Add
        </button>
      </div>

      <div className="tasks">
        {tasks.length === 0 ? (
          <div 
            className="small" 
            style={{
              textAlign: 'center',
              padding: '32px 16px',
              background: 'var(--glass)',
              borderRadius: 'var(--radius-md)',
              border: '1px dashed rgba(255,255,255,0.1)',
              opacity: 0.6
            }}
          >
            ✨ No tasks yet — add one to get started!
          </div>
        ) : (
          tasks.map(t => (
          <div key={t.id} className="task-row">
              <div style={{
                display: 'flex',
                gap: 12,
                alignItems: 'center',
                flex: 1,
                minWidth: 0
              }}>
                <input 
                  type="checkbox" 
                  checked={t.done} 
                  onChange={()=>toggle(t.id)}
                  style={{
                    width: '18px',
                    height: '18px',
                    cursor: 'pointer',
                    accentColor: 'var(--accent)'
                  }}
                />
                <div style={{
                  textDecoration: t.done ? 'line-through' : 'none',
                  opacity: t.done ? 0.6 : 1,
                  color: t.done ? 'var(--muted)' : '#e2e8f0',
                  fontSize: '14px',
                  flex: 1,
                  wordBreak: 'break-word'
                }}>
                  {t.text}
                </div>
            </div>
              <button 
                className="btn ghost" 
                onClick={()=>remove(t.id)}
                style={{
                  padding: '6px 12px',
                  fontSize: '12px',
                  minWidth: 'auto'
                }}
              >
                🗑️
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
