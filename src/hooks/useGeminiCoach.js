// src/hooks/useGeminiCoach.js
import { useEffect, useRef, useCallback } from "react"

// Get API key from localStorage (set in App.jsx)
const getApiKey = () => {
  return localStorage.getItem('gemini_api_key') || ""
}

/**
 * useGeminiCoach
 * - Automatically calls Gemini API to get AI coach messages
 * - Updates coach text based on focus, session, and tasks
 * - Rate-limited to avoid excessive API calls
 */
export default function useGeminiCoach({
  focusPercent,
  sessionSeconds,
  tasks = [],
  faceDetected,
  sleepyCount,
  setCoachText,
  enabled = true,
}) {
  const lastSent = useRef(0)
  const lastValuesRef = useRef({ focusPercent: 0, sessionSeconds: 0, faceDetected: false, sleepyCount: 0 })
  const intervalRef = useRef(null)
  const isRequestingRef = useRef(false)
  const initialCallMadeRef = useRef(false)
  
  // Use refs to store latest values (avoid closure issues)
  const valuesRef = useRef({ focusPercent, sessionSeconds, tasks, faceDetected, sleepyCount, setCoachText })
  valuesRef.current = { focusPercent, sessionSeconds, tasks, faceDetected, sleepyCount, setCoachText }

  const callGeminiCoach = useCallback(async (focus, seconds, tasksList, face, sleepy) => {
    if (isRequestingRef.current) return // Prevent concurrent requests
    
    isRequestingRef.current = true
    
    try {
      const sessionMinutes = Math.floor(seconds / 60)
      const completedTasks = tasksList.filter(t => t.done).length
      const totalTasks = tasksList.length
      const pendingTasks = tasksList.filter(t => !t.done).map(t => t.text).slice(0, 5)
      
      // Build context prompt for coach based on camera analysis
      const prompt = `You are an AI Study Coach providing real-time motivation based on camera analysis of the student.

CAMERA ANALYSIS DATA (Real-time detection):
- Focus level: ${Math.round(focus)}% (detected from eye movement and attention patterns)
- Face detected: ${face ? 'Yes - student is present at desk' : 'No - student is away from camera'}
- Sleepy alerts: ${sleepy} (drowsiness detected by camera)
- Session duration: ${sessionMinutes} minutes
- Tasks completed: ${completedTasks}/${totalTasks}
- Pending tasks: ${pendingTasks.length > 0 ? pendingTasks.join(', ') : 'None'}

INSTRUCTIONS:
- Provide a brief, encouraging, and actionable coach message (1-2 sentences max)
- Base your message on the CAMERA DATA above - this is real-time camera analysis
- Focus on what the student should do RIGHT NOW based on camera detection
- Use emojis appropriately (max 2-3 emojis)
- Be motivational but practical
- PRIORITY: If face is NOT detected, immediately remind them to return to desk
- If focus is high (>75%): encourage maintaining this excellent focus level
- If focus is medium (40-75%): suggest specific techniques to improve concentration
- If focus is low (<40%): recommend a break, hydration, or refocus technique
- If sleepy alerts are high (>2): suggest taking a break, drinking water, or getting fresh air
- Reference specific tasks if relevant

Respond with ONLY the coach message, no explanations or meta-commentary.`

      // Get API key from localStorage
      const apiKey = getApiKey()
      if (!apiKey || apiKey.length < 20) {
        // API key not set or invalid, use fallback immediately
        generateFallbackMessage(focus, face, sleepy, valuesRef.current.setCoachText)
        isRequestingRef.current = false
        return
      }

      // First, try to discover available models (like GeminiChatbot does)
      let availableModels = []
      try {
        const listResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`)
        if (listResponse.ok) {
          const modelsData = await listResponse.json()
          if (modelsData.models && modelsData.models.length > 0) {
            availableModels = modelsData.models
              .filter(m => {
                const name = m.name || ''
                const supportsGenerate = m.supportedGenerationMethods?.includes('generateContent')
                return name.includes('gemini') && supportsGenerate
              })
              .map(m => {
                // Model names are already in format "models/gemini-1.5-flash"
                const modelName = m.name.startsWith('models/') ? m.name : `models/${m.name}`
                return {
                  url: `https://generativelanguage.googleapis.com/v1beta/${modelName}:generateContent?key=${apiKey}`,
                  name: m.name
                }
              })
            console.log('Discovered Gemini models:', availableModels.map(m => m.name))
          }
        } else {
          // Check if API key is invalid
          const errorText = await listResponse.text()
          if (listResponse.status === 403 || listResponse.status === 401) {
            console.warn('Gemini API key appears to be invalid or expired. Check your API key at https://aistudio.google.com/app/apikey')
            generateFallbackMessage(focus, face, sleepy, valuesRef.current.setCoachText)
            isRequestingRef.current = false
            return
          }
        }
      } catch (listError) {
        // Model discovery failed, will use default endpoints
        console.log('Could not discover models, using default endpoints')
      }

      // Build endpoint list - prioritize discovered models, then fallback to defaults
      const defaultEndpoints = [
        { url: `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, name: 'gemini-1.5-flash' },
        { url: `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${apiKey}`, name: 'gemini-1.5-flash-latest' },
        { url: `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent?key=${apiKey}`, name: 'gemini-1.5-pro' },
        { url: `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro-latest:generateContent?key=${apiKey}`, name: 'gemini-1.5-pro-latest' },
        { url: `https://generativelanguage.googleapis.com/v1/models/gemini-pro:generateContent?key=${apiKey}`, name: 'gemini-pro (v1)' },
        { url: `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`, name: 'gemini-pro (v1beta)' },
      ]

      const endpoints = availableModels.length > 0 
        ? [...availableModels, ...defaultEndpoints]
        : defaultEndpoints

      let lastError = null
      let lastErrorDetails = null
      let failedEndpoints = 0
      
      for (const endpointConfig of endpoints) {
        try {
          const endpoint = typeof endpointConfig === 'string' ? endpointConfig : endpointConfig.url
          const endpointName = typeof endpointConfig === 'string' 
            ? endpoint.split('/').pop().split(':')[0] 
            : endpointConfig.name
          
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              contents: [{
                parts: [{
                  text: prompt
                }]
              }],
              generationConfig: {
                temperature: 0.7,
                topK: 40,
                topP: 0.95,
                maxOutputTokens: 200,
              }
            })
          })

          if (!response.ok) {
            const errorText = await response.text()
            failedEndpoints++
            let errorData = null
            try {
              errorData = JSON.parse(errorText)
            } catch {
              // Not JSON
            }
            
            lastError = new Error(`API request failed: ${response.status}`)
            lastErrorDetails = errorData || errorText
            
            // Log detailed error for first failure to help debug
            if (failedEndpoints === 1) {
              console.log(`Gemini API error for ${endpointName}:`, response.status)
              if (errorData) {
                console.log('Error details:', errorData)
              } else {
                console.log('Error text:', errorText.substring(0, 200))
              }
              // Check if it's an API key issue
              if (response.status === 403 || response.status === 401) {
                console.warn('❌ API key might be invalid or missing permissions. Check your Gemini API key at https://aistudio.google.com/app/apikey')
              } else if (response.status === 404) {
                console.warn(`⚠️ Model "${endpointName}" not found (404). Trying other endpoints...`)
              }
            }
            continue // Try next endpoint
          }

          const data = await response.json()
          
          if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) {
            const coachMessage = data.candidates[0].content.parts[0].text.trim()
            if (coachMessage && valuesRef.current.setCoachText) {
              valuesRef.current.setCoachText(coachMessage)
              console.log(`✅ Gemini API success using model: ${endpointName}`)
            }
            isRequestingRef.current = false
            return
          } else {
            // Response OK but unexpected format
            console.warn(`Unexpected response format from ${endpointName}:`, data)
          }
        } catch (endpointError) {
          failedEndpoints++
          lastError = endpointError
          // Only log first network error to avoid console spam
          if (failedEndpoints === 1 && endpointError.message) {
            console.log('Network error connecting to Gemini API:', endpointError.message)
          }
          continue
        }
      }
      
      // If all endpoints failed, use fallback message
      if (lastErrorDetails) {
        console.log('All Gemini API endpoints failed. Using fallback messages.')
      }
      generateFallbackMessage(focus, face, sleepy, valuesRef.current.setCoachText)
    } catch (error) {
      console.error('Gemini coach error:', error)
      generateFallbackMessage(focus, face, sleepy, valuesRef.current.setCoachText)
    } finally {
      isRequestingRef.current = false
    }
  }, [])

  const generateFallbackMessage = (focus, face, sleepy, setCoachText) => {
    if (!setCoachText) return
    
    if (!face) {
      setCoachText("I can't see you — please return to your desk 📷")
    } else if (focus > 75) {
      setCoachText("Awesome focus! Keep up this momentum 🔥")
    } else if (focus > 40) {
      setCoachText("You're doing okay — try to refocus a bit 👀")
    } else {
      setCoachText("Focus is dropping — take a 2-min break, then get back 💡")
    }
  }

  useEffect(() => {
    if (!enabled) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      return
    }

    // Use interval to check for changes and call Gemini API based on camera input
    if (!intervalRef.current) {
      intervalRef.current = setInterval(() => {
        const now = Date.now()
        // Rate limit: at most once every 10 seconds to avoid excessive API calls
        if (now - lastSent.current < 10000) return
        
        // Get latest values from ref (camera data)
        const { 
          focusPercent: currentFocus, 
          sessionSeconds: currentSeconds, 
          tasks: currentTasks,
          faceDetected: currentFace,
          sleepyCount: currentSleepy
        } = valuesRef.current
        
        const roundedFocus = Math.round(currentFocus || 0)
        const roundedSeconds = Math.round(currentSeconds || 0)
        
        const lastValues = lastValuesRef.current
        // Update based on camera changes:
        // 1. Focus changed by more than 10% (camera detected focus change)
        const focusChanged = Math.abs(roundedFocus - lastValues.focusPercent) > 10
        // 2. Face detection status changed (camera detected/lost face)
        const faceChanged = currentFace !== lastValues.faceDetected
        // 3. Sleepy count changed (camera detected drowsiness)
        const sleepyChanged = currentSleepy !== lastValues.sleepyCount
        // 4. Time changed by more than 30 seconds
        const timeChanged = Math.abs(roundedSeconds - lastValues.sessionSeconds) > 30
        // 5. First call or session just started
        const sessionJustStarted = roundedSeconds > 0 && roundedSeconds < 30 && lastValues.sessionSeconds === 0
        const isFirstCall = lastSent.current === 0
        
        // Update if camera detected any significant change
        if (focusChanged || faceChanged || sleepyChanged || timeChanged || sessionJustStarted || isFirstCall) {
          lastSent.current = now
          lastValuesRef.current = {
            focusPercent: roundedFocus,
            sessionSeconds: roundedSeconds,
            faceDetected: currentFace,
            sleepyCount: currentSleepy
          }

          // Call Gemini API for coach message based on camera data
          callGeminiCoach(roundedFocus, roundedSeconds, currentTasks || [], currentFace, currentSleepy || 0)
        }
      }, 3000) // Check every 3 seconds for camera changes
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [enabled, callGeminiCoach])

  // Immediate update when camera detects face for the first time
  useEffect(() => {
    if (!enabled) return
    
    const { 
      focusPercent: currentFocus, 
      sessionSeconds: currentSeconds, 
      tasks: currentTasks,
      faceDetected: currentFace,
      sleepyCount: currentSleepy
    } = valuesRef.current
    
    // Trigger update when camera detects face for the first time
    if (currentFace && !initialCallMadeRef.current) {
      initialCallMadeRef.current = true
      const timeout = setTimeout(() => {
        const now = Date.now()
        lastSent.current = now
        lastValuesRef.current = {
          focusPercent: currentFocus,
          sessionSeconds: currentSeconds,
          faceDetected: currentFace,
          sleepyCount: currentSleepy
        }
        callGeminiCoach(currentFocus, currentSeconds, currentTasks || [], currentFace, currentSleepy || 0)
      }, 2000) // Quick initial response when face is detected
      
      return () => clearTimeout(timeout)
    }
  }, [enabled, faceDetected, callGeminiCoach])
}

