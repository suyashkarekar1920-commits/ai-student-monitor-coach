// src/GeminiChatbot.jsx
import React, { useState, useRef, useEffect } from "react"

export default function GeminiChatbot({ focus, sessionSeconds, tasks = [], onInsightGenerated }) {
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: "bot",
      text: "Hello! I'm your AI Study Assistant powered by Google Gemini. I can help you with study techniques, motivation, focus tips, and academic guidance. How can I assist you today? 🎓✨",
      timestamp: Date.now()
    }
  ])
  const [inputText, setInputText] = useState("")
  const [isTyping, setIsTyping] = useState(false)
  const [isMinimized, setIsMinimized] = useState(false)
  const [apiKey, setApiKey] = useState(localStorage.getItem('gemini_api_key') || "")
  const [showApiKeyInput, setShowApiKeyInput] = useState(!apiKey)
  const messagesEndRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const saveApiKey = (key) => {
    localStorage.setItem('gemini_api_key', key)
    setApiKey(key)
    setShowApiKeyInput(false)
  }

  const generateContextPrompt = () => {
    const sessionMinutes = Math.floor(sessionSeconds / 60)
    const completedTasks = tasks.filter(task => task.done).length
    const totalTasks = tasks.length
    const pendingTasks = tasks.filter(task => !task.done)

    return `You are an AI Study Assistant helping a student. Here's the current context:

STUDY SESSION DATA:
- Current focus level: ${Math.round(focus)}%
- Session duration: ${sessionMinutes} minutes
- Tasks completed: ${completedTasks}/${totalTasks}
- Pending tasks: ${pendingTasks.map(t => t.text).join(', ') || 'None'}

INSTRUCTIONS:
- Provide helpful, encouraging, and practical study advice
- Use the session data to give personalized recommendations
- Keep responses concise but informative (2-3 sentences max)
- Use emojis appropriately to make responses engaging
- Focus on study techniques, motivation, focus improvement, and academic success
- If focus is low, suggest specific techniques to improve concentration
- If tasks are pending, help prioritize and motivate completion
- Be supportive and understanding of student challenges

Respond as a helpful study coach would.`
  }

  const getFallbackResponse = (userMessage) => {
    const message = userMessage.toLowerCase()
    const sessionMinutes = Math.floor(sessionSeconds / 60)
    
    if (message.includes('focus') || message.includes('concentrate')) {
      return `🎯 Focus Tip: Try the Pomodoro Technique - 25 minutes of focused study followed by a 5-minute break. Your current focus is ${Math.round(focus)}%. ${focus < 50 ? 'Consider taking a short break to reset!' : 'Great job maintaining attention!'}`
    }
    
    if (message.includes('motivation') || message.includes('motivate')) {
      return `💪 You've been studying for ${sessionMinutes} minutes - that's dedication! Remember: every small step forward is progress toward your goals. Keep going!`
    }
    
    if (message.includes('break') || message.includes('rest')) {
      return `☕ Smart break ideas: Take a 5-10 minute walk, do some stretching, hydrate, or practice deep breathing. Avoid scrolling social media - your brain needs a real rest!`
    }
    
    if (message.includes('tip') || message.includes('technique')) {
      const tips = [
        'Active recall: Test yourself instead of just re-reading notes',
        'Spaced repetition: Review material at increasing intervals',
        'Feynman technique: Explain concepts in simple terms',
        'Study in different locations to strengthen memory',
        'Use visual aids like mind maps and diagrams'
      ]
      return `📚 Study Technique: ${tips[Math.floor(Math.random() * tips.length)]}. Get your Gemini API key for personalized advice!`
    }
    
    return `🤖 I can provide basic study tips, but for personalized AI-powered guidance based on your focus and progress, please add your Gemini API key in settings. It's free from Google AI Studio!`
  }

  const callGeminiAPI = async (userMessage) => {
    if (!apiKey || !apiKey.trim()) {
      return getFallbackResponse(userMessage)
    }

    // Basic API key validation
    if (apiKey.length < 20) {
      return `🔑 Invalid API Key: Your API key appears to be too short. Please get a valid key from https://aistudio.google.com/app/apikey`
    }

    // Task statistics for context (may be used in future prompts)
    // const sessionMinutes = Math.floor(sessionSeconds / 60)
    // const completedTasks = tasks.filter(task => task.done).length
    // const totalTasks = tasks.length
    // const pendingTasks = tasks.filter(task => !task.done)

    try {
      // First, try to discover available models
      let availableModels = []
      try {
        console.log('Discovering available models...')
        const listResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`)
        if (listResponse.ok) {
          const modelsData = await listResponse.json()
          console.log('Available models response:', modelsData)
          
          if (modelsData.models && modelsData.models.length > 0) {
            availableModels = modelsData.models
              .filter(m => {
                const name = m.name || ''
                return name.includes('gemini') && name.includes('models/')
              })
              .map(m => {
                const fullModelName = m.name.startsWith('models/') ? m.name : `models/${m.name}`
                const displayName = m.name.includes('/') ? m.name.split('/').pop() : m.name
                return {
                  url: `https://generativelanguage.googleapis.com/v1beta/${fullModelName}:generateContent?key=${apiKey}`,
                  name: displayName,
                  fullName: fullModelName
                }
              })
            console.log('Found available models:', availableModels.map(m => m.name))
          }
        } else {
          const errorText = await listResponse.text()
          console.log('Failed to list models:', listResponse.status, errorText)
        }
      } catch (listError) {
        console.log('Could not fetch model list, using default endpoints:', listError)
      }

      // Build endpoint list - prioritize discovered models, then fallback to defaults
      const defaultEndpoints = [
        { url: `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, name: 'gemini-1.5-flash' },
        { url: `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${apiKey}`, name: 'gemini-1.5-flash-latest' },
        { url: `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent?key=${apiKey}`, name: 'gemini-1.5-pro' },
        { url: `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro-latest:generateContent?key=${apiKey}`, name: 'gemini-1.5-pro-latest' },
        { url: `https://generativelanguage.googleapis.com/v1/models/gemini-pro:generateContent?key=${apiKey}`, name: 'gemini-pro' },
        { url: `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`, name: 'gemini-pro (v1beta)' }
      ]

      const endpoints = availableModels.length > 0 
        ? [...availableModels, ...defaultEndpoints]
        : defaultEndpoints

      let lastError = null
      let lastErrorDetails = null
      
      for (const endpointConfig of endpoints) {
        try {
          const endpoint = endpointConfig.url || endpointConfig
          const endpointName = endpointConfig.name || endpoint.split('/').pop().split(':')[0]
          console.log('Trying endpoint:', endpointName, endpoint.split('?')[0])
          
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              contents: [{
                parts: [{
                  text: `${generateContextPrompt()}\n\nStudent Question: ${userMessage}`
                }]
              }]
            })
          })

          if (!response.ok) {
            const errorText = await response.text()
            let errorData = null
            try {
              errorData = JSON.parse(errorText)
            } catch {
              // Not JSON, use text as is
            }
            
            console.log(`Endpoint ${endpointName} failed with status ${response.status}:`, errorText)
            lastError = new Error(`API request failed: ${response.status}`)
            lastErrorDetails = {
              status: response.status,
              message: errorData?.error?.message || errorText,
              code: errorData?.error?.code || null
            }
            continue // Try next endpoint
          }

          const data = await response.json()
          console.log('API Response from', endpointName, ':', data)
          
          if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) {
            return data.candidates[0].content.parts[0].text
          } else {
            console.log('Unexpected response format:', data)
            lastError = new Error('Unexpected response format')
            lastErrorDetails = { message: 'Unexpected response format', data }
            continue // Try next endpoint
          }
        } catch (endpointError) {
          console.log(`Endpoint failed: ${endpointConfig.name || endpointConfig}`, endpointError)
          lastError = endpointError
          lastErrorDetails = { message: endpointError.message }
          continue // Try next endpoint
        }
      }

      // If all endpoints failed, provide detailed error message
      console.error('All Gemini API endpoints failed:', lastError, lastErrorDetails)
      
      // Parse error details for better user feedback
      const errorMessage = lastErrorDetails?.message || lastError?.message || ''
      const statusCode = lastErrorDetails?.status || (lastError?.message?.match(/\d{3}/)?.[0])
      
      if (statusCode === 403 || errorMessage.toLowerCase().includes('permission') || errorMessage.toLowerCase().includes('api key not valid')) {
        return `🔑 API Key Error: Your Gemini API key appears to be invalid or doesn't have the required permissions.\n\n• Get a new key at: https://aistudio.google.com/app/apikey\n• Make sure to enable the "Generative Language API" in Google Cloud Console\n• Ensure your API key has Gemini API access enabled`
      } else if (statusCode === 404 || errorMessage.toLowerCase().includes('not found') || errorMessage.toLowerCase().includes('model')) {
        return `🔍 Model Not Found: The Gemini model endpoint is not available.\n\nPossible causes:\n• Invalid or expired API key\n• Model not available in your region\n• API key doesn't have Gemini access\n• Model name has changed\n\nSolutions:\n• Get a fresh API key from: https://aistudio.google.com/app/apikey\n• Make sure the Generative Language API is enabled\n• Try regenerating your API key\n\nError: ${errorMessage || 'Model endpoint not found'}`
      } else if (statusCode === 429 || errorMessage.toLowerCase().includes('quota') || errorMessage.toLowerCase().includes('rate limit')) {
        return `⏳ Rate Limit Exceeded: You've exceeded the API rate limit.\n\n• Please wait a moment and try again\n• Gemini has generous free limits - this usually resolves quickly\n• Check your quota at: https://aistudio.google.com/app/apikey`
      } else if (statusCode === 400 || errorMessage.toLowerCase().includes('bad request')) {
        return `⚠️ Bad Request: There was an issue with the request format.\n\n• Please verify your API key is correct\n• Check that your API key format is valid\n• Try regenerating your API key: https://aistudio.google.com/app/apikey\n\nError: ${errorMessage || 'Invalid request format'}`
      } else if (errorMessage.toLowerCase().includes('network') || errorMessage.toLowerCase().includes('fetch')) {
        return `🌐 Network Error: Unable to connect to Gemini API.\n\n• Check your internet connection\n• Verify the API service is available\n• Try again in a moment\n\nError: ${errorMessage || 'Network connection failed'}`
      } else {
        return `❌ Connection Error: All Gemini endpoints failed.\n\nPossible causes:\n• Network connectivity issue\n• API key problems\n• Service temporarily unavailable\n• Invalid API key format\n\nSolutions:\n• Get a new API key: https://aistudio.google.com/app/apikey\n• Check your internet connection\n• Try again in a few moments\n\nError details: ${errorMessage || lastError?.message || 'Unknown error'}`
      }
    } catch (error) {
      console.error('Gemini API call failed:', error)
      return `❌ Unexpected Error: ${error.message}\n\nPlease check your API key and try again.\nGet a new key at: https://aistudio.google.com/app/apikey`
    }
  }

  const handleSendMessage = async () => {
    if (inputText.trim() === "") return
    
    // If no API key, show helpful message
    if (!apiKey || !apiKey.trim()) {
      const noKeyMessage = {
        id: Date.now(),
        type: "bot",
        text: `🔑 API Key Required: To use the AI Study Assistant, please add your Gemini API key.\n\n1. Click the ⚙️ button above\n2. Enter your API key from https://aistudio.google.com/app/apikey\n3. Click "Save"\n4. Try asking your question again!\n\nYou can still get basic study tips without an API key.`,
        timestamp: Date.now()
      }
      setMessages(prev => [...prev, {
        id: Date.now(),
        type: "user",
        text: inputText.trim(),
        timestamp: Date.now()
      }, noKeyMessage])
      setInputText("")
      setShowApiKeyInput(true) // Auto-show API key input
      return
    }

    const userMessage = {
      id: Date.now(),
      type: "user",
      text: inputText.trim(),
      timestamp: Date.now()
    }

    setMessages(prev => [...prev, userMessage])
    const messageText = inputText.trim()
    setInputText("")
    setIsTyping(true)

    try {
      const botResponseText = await callGeminiAPI(messageText)
      
      setTimeout(() => {
        const botResponse = {
          id: Date.now() + 1,
          type: "bot",
          text: botResponseText,
          timestamp: Date.now()
        }
        
        setMessages(prev => [...prev, botResponse])
        setIsTyping(false)
        
        // Send insight to CoachPanel if callback is provided
        if (onInsightGenerated && typeof onInsightGenerated === 'function') {
          onInsightGenerated(botResponseText)
        }
      }, 500) // Shorter delay since we're waiting for real API response
    } catch {
      setTimeout(() => {
        const errorResponse = {
          id: Date.now() + 1,
          type: "bot",
          text: "I apologize, but I'm experiencing technical difficulties. Please try again later.",
          timestamp: Date.now()
        }
        
        setMessages(prev => [...prev, errorResponse])
        setIsTyping(false)
      }, 500)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const quickActions = [
    { text: "How can I improve my focus?", icon: "🎯" },
    { text: "Give me study techniques", icon: "📚" },
    { text: "I need motivation", icon: "💪" },
    { text: "How should I take breaks?", icon: "☕" },
    { text: "Help with time management", icon: "⏰" },
    { text: "Study tips for better retention", icon: "🧠" }
  ]

  if (isMinimized) {
    return (
      <div className="gemini-chatbot-minimized" onClick={() => setIsMinimized(false)}>
        <div className="chatbot-icon">🤖</div>
        <span>Gemini Study AI</span>
      </div>
    )
  }

  return (
    <div className="gemini-chatbot-container">
      <div className="gemini-chatbot-header">
        <div className="chatbot-title">
          <span className="chatbot-icon">🤖</span>
          Gemini Study Assistant
          {apiKey && <span className="api-status">✅</span>}
        </div>
        <div className="chatbot-controls">
          <button 
            className="settings-btn"
            onClick={() => setShowApiKeyInput(!showApiKeyInput)}
            title="API Settings"
          >
            ⚙️
          </button>
          <button 
            className="minimize-btn"
            onClick={() => setIsMinimized(true)}
            title="Minimize chat"
          >
            ➖
          </button>
        </div>
      </div>

      {showApiKeyInput && (
        <div className="api-key-section">
          <div className="api-key-title">Gemini API Key</div>
          <div className="api-key-input-group">
            <input
              type="password"
              placeholder="Enter your Gemini API key..."
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && saveApiKey(apiKey)}
            />
            <button onClick={() => saveApiKey(apiKey)} disabled={!apiKey.trim()}>
              Save
            </button>
          </div>
          <div className="api-test-section">
            <button 
              className="test-api-btn" 
              onClick={async () => {
                if (!apiKey.trim()) {
                  alert('Please enter an API key first')
                  return
                }
                setIsTyping(true)
                try {
                  const testResponse = await callGeminiAPI("Hello, can you help me study?")
                  setMessages(prev => [...prev, {
                    id: Date.now(),
                    type: 'bot',
                    text: `✅ API Test Successful! ${testResponse}`,
                    timestamp: Date.now()
                  }])
                } catch (error) {
                  setMessages(prev => [...prev, {
                    id: Date.now(),
                    type: 'bot', 
                    text: `❌ API Test Failed: ${error.message}`,
                    timestamp: Date.now()
                  }])
                }
                setIsTyping(false)
              }}
              disabled={!apiKey.trim() || isTyping}
            >
              {isTyping ? 'Testing...' : 'Test API Connection'}
            </button>
          </div>
          <div className="api-key-help">
            <div style={{ marginBottom: '8px' }}>
              <strong>How to get your free API key:</strong>
            </div>
            <ol style={{ margin: '8px 0', paddingLeft: '20px', fontSize: '11px', lineHeight: '1.6' }}>
              <li>Visit <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" style={{ color: '#4285f4' }}>Google AI Studio</a></li>
              <li>Sign in with your Google account</li>
              <li>Click "Create API Key"</li>
              <li>Copy the key and paste it above</li>
              <li>Click "Save" to store it securely</li>
            </ol>
            <div style={{ marginTop: '8px', fontSize: '10px', opacity: 0.8 }}>
              💡 Your API key is stored locally in your browser and never sent to our servers.
            </div>
          </div>
        </div>
      )}
      
      <div className="gemini-chatbot-messages">
        {messages.map((message) => (
          <div key={message.id} className={`message ${message.type}`}>
            <div className="message-content">
              <div className="message-text" style={{ whiteSpace: 'pre-wrap' }}>{message.text}</div>
              <div className="message-time">{formatTime(message.timestamp)}</div>
            </div>
          </div>
        ))}
        
        {isTyping && (
          <div className="message bot">
            <div className="message-content">
              <div className="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>
      
      {messages.length === 1 && !showApiKeyInput && (
        <div className="quick-actions">
          <div className="quick-actions-title">Quick Questions:</div>
          <div className="quick-buttons">
            {quickActions.map((action, index) => (
              <button 
                key={index}
                onClick={() => {
                  setInputText(action.text)
                  setTimeout(() => handleSendMessage(), 100)
                }}
              >
                {action.icon} {action.text}
              </button>
            ))}
          </div>
        </div>
      )}
      
      <div className="gemini-chatbot-input">
        <textarea
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder={apiKey ? "Ask me anything about studying, focus, or motivation..." : "Please add your API key in settings (⚙️) first..."}
          rows={2}
          maxLength={500}
        />
        <button 
          onClick={handleSendMessage}
          disabled={inputText.trim() === "" || isTyping}
          className="send-button"
          title={!apiKey ? "Please add your API key first" : ""}
        >
          {isTyping ? "..." : "📤"}
        </button>
      </div>
    </div>
  )
}