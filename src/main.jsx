import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import Login from './Login'
import './index.css'

export default function Root() {
  const [user, setUser] = useState(null)

  // Check if user is already logged in
  React.useEffect(() => {
    const token = localStorage.getItem('token')
    const userData = localStorage.getItem('user')
    if (token && userData) {
      setUser(JSON.parse(userData))
    }
  }, [])

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
  }

  if (!user) {
    return <Login onLoginSuccess={setUser} />
  }

  return <App user={user} onLogout={handleLogout} />
}

createRoot(document.getElementById('root')).render(<Root />)
