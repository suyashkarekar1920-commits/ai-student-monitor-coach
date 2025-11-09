// src/WebcamMonitor.jsx
import React, { useEffect, useRef, useState } from "react"

/**
 * Instrumented WebcamMonitor with runtime controls (threshold, sleep seconds),
 * logging, and a 'force sleepy' test button.
 *
 * Use debug={true} when rendering in App to show controls; you can hide later.
 */
export default function WebcamMonitor({ onFocusUpdate, onEyeState, onFaceDetected, onError, debug = false }) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const stateRef = useRef({ buffer: [], eyeClosedFrames: 0, sleepy: false })
  const cameraRef = useRef(null)
  const faceMeshRef = useRef(null)
  const frameCounterRef = useRef(0)
  const fpsSamplesRef = useRef([])
  const [cameraStatus, setCameraStatus] = useState('initializing') // 'initializing', 'active', 'error', 'no-permission'
  const [dbg, setDbg] = useState({
    leftScore: 0, 
    rightScore: 0, 
    frameValue: 0, 
    closedFrames: 0, 
    sleepy: false, 
    facePresent: false,
    focusPercent: 0,
    // defaults user can tweak
    eyeThreshold: 0.017,
    sleepSeconds: 2.0,
    assumedFps: 30,
    logIfBelow: 0.06
  })

  const [running, setRunning] = useState(true)

  useEffect(() => {
    async function start() {
      setCameraStatus('initializing')
      const FaceMeshCtor = (typeof window !== "undefined" && window.FaceMesh)
      const CameraCtor = (typeof window !== "undefined" && window.Camera)
      if (!FaceMeshCtor || !CameraCtor) {
        const msg = "MediaPipe FaceMesh or Camera not found. Ensure CDN scripts are loaded in index.html"
        console.warn(msg)
        setCameraStatus('error')
        onError?.(new Error(msg))
        return
      }

      try {
        const faceMesh = new FaceMeshCtor({ locateFile: (f) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${f}` })
        faceMesh.setOptions({ maxNumFaces: 1, refineLandmarks: true, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 })
        faceMesh.onResults(onResults)
        faceMeshRef.current = faceMesh

        const vc = videoRef.current
        if (!vc) {
          const msg = 'Video element not found'
          console.error(msg)
          setCameraStatus('error')
          onError?.(new Error(msg))
          return
        }

        const camera = new CameraCtor(vc, {
          onFrame: async () => { 
            try {
              // throttle processing to approximate assumedFps
              frameCounterRef.current = (frameCounterRef.current || 0) + 1
              const skip = Math.max(1, Math.round(30 / (dbg.assumedFps || 30)))
              if ((frameCounterRef.current % skip) === 0 && running) {
                const now = performance.now()
                await faceMeshRef.current.send({ image: vc })
                // FPS calc
                fpsSamplesRef.current.push(now)
                if (fpsSamplesRef.current.length > 20) fpsSamplesRef.current.shift()
                const fps = calculateFps()
                setDbg(d => ({ ...d, fps: Math.round(fps) }))
              }
            } catch (e) {
              console.warn("FaceMesh processing error:", e)
            }
          },
          width: 640, 
          height: 480
        })
        cameraRef.current = camera
        await camera.start()
        setCameraStatus('active')
      } catch (err) {
        console.error("Camera start error:", err)
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setCameraStatus('no-permission')
          onError?.(err)
        } else {
          setCameraStatus('error')
          onError?.(err)
        }
      }
    }

    start()
    return () => { 
      try{ cameraRef.current?.stop() } catch{ /* Ignore cleanup errors */ } 
      try{ faceMeshRef.current?.close() } catch{ /* Ignore cleanup errors */ } 
    }
  }, [])

  function dist(a,b){ return Math.hypot(a.x-b.x, a.y-b.y) }

  function eyeOpenState(landmarks){
    // refined indices used by medipipe: 159/145 and 386/374 (upper/lower)
    try {
      const lhUp = landmarks[159], lhDown = landmarks[145]
      const rhUp = landmarks[386], rhDown = landmarks[374]
      const leftCheek = landmarks[33], rightCheek = landmarks[263]
      const left = dist(lhUp, lhDown)
      const right = dist(rhUp, rhDown)
      const faceWidth = dist(leftCheek, rightCheek) || 0.001
      
      // Calculate face visibility/angle based on key landmarks
      // Check if both eyes are visible and face is centered
      const noseTip = landmarks[1]
      const leftEyeCenter = landmarks[468] // Left iris
      const rightEyeCenter = landmarks[473] // Right iris
      
      let faceVisibility = 1.0 // Full visibility by default
      
      // Check if landmarks are valid (exist and in reasonable range)
      const landmarksValid = [
        lhUp, lhDown, rhUp, rhDown, 
        leftCheek, rightCheek, 
        leftEyeCenter, rightEyeCenter, noseTip
      ].every(lm => lm && lm.x >= 0 && lm.x <= 1 && lm.y >= 0 && lm.y <= 1)
      
      if (!landmarksValid) {
        // Some landmarks are missing or out of bounds - partial face
        faceVisibility = 0.5
      } else {
        // Calculate head angle/pose based on eye positions
        if (leftEyeCenter && rightEyeCenter && noseTip) {
          // Calculate if face is tilted or turned
          const eyeDistance = dist(leftEyeCenter, rightEyeCenter)
          const avgEyeY = (leftEyeCenter.y + rightEyeCenter.y) / 2
          const noseY = noseTip.y
          
          // Check if face is too far turned (one eye much higher than other)
          const eyeHeightDiff = Math.abs(leftEyeCenter.y - rightEyeCenter.y)
          const normalizedEyeDiff = eyeHeightDiff / (eyeDistance + 0.001)
          
          // Check if face is too far from center (looking away)
          const avgEyeX = (leftEyeCenter.x + rightEyeCenter.x) / 2
          const centerDistance = Math.abs(avgEyeX - 0.5) // Distance from center of frame
          
          // Reduce visibility if face is turned or looking away
          if (normalizedEyeDiff > 0.15) {
            // Face is tilted/turned (one eye significantly higher)
            faceVisibility = Math.max(0.3, 1.0 - (normalizedEyeDiff - 0.15) * 2)
          } else if (centerDistance > 0.3) {
            // Face is far from center (looking away)
            faceVisibility = Math.max(0.2, 1.0 - centerDistance * 1.5)
          } else if (eyeDistance < 0.1) {
            // Eyes are too close (face too far or too close)
            faceVisibility = Math.max(0.4, eyeDistance * 10)
          }
        }
        
        // Check if only one eye is clearly visible
        const leftEyeVisible = lhUp && lhDown && leftEyeCenter
        const rightEyeVisible = rhUp && rhDown && rightEyeCenter
        
        if (!leftEyeVisible && rightEyeVisible) {
          // Only right eye visible (face turned left)
          faceVisibility = Math.min(faceVisibility, 0.6)
        } else if (leftEyeVisible && !rightEyeVisible) {
          // Only left eye visible (face turned right)
          faceVisibility = Math.min(faceVisibility, 0.6)
        } else if (!leftEyeVisible && !rightEyeVisible) {
          // No eyes clearly visible
          faceVisibility = Math.min(faceVisibility, 0.3)
        }
      }
      
      return { 
        leftScore: left/faceWidth, 
        rightScore: right/faceWidth, 
        faceWidth,
        faceVisibility // Add visibility score (0-1)
      }
    } catch {
      return { leftScore: 0, rightScore: 0, faceWidth: 0, faceVisibility: 0 }
    }
  }

  function drawFaceMesh(ctx, lm, w, h, focusPercent, faceDetected){
    ctx.clearRect(0,0,w,h)
    
    if (!faceDetected) return
    
    // Draw face mesh points with color based on focus
    const focusColor = focusPercent >= 80 ? 'rgba(34, 197, 94, 0.8)' : 
                       focusPercent >= 50 ? 'rgba(245, 158, 11, 0.8)' : 
                       'rgba(239, 68, 68, 0.8)'
    
    ctx.fillStyle = focusColor
    ctx.strokeStyle = focusColor
    ctx.lineWidth = 1
    
    // Draw key facial landmarks (eyes, nose, mouth)
    const eyeIndices = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246, 362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398]
    // const noseIndices = [1, 2, 5, 4, 6, 19, 20, 94, 125, 141, 235, 236, 3, 51, 48, 115, 131, 134, 102, 49, 220, 305, 281, 363, 360, 279, 358, 327, 326, 2, 97, 240, 64, 98, 327]
    // const mouthIndices = [61, 146, 91, 181, 84, 17, 314, 405, 320, 307, 375, 321, 308, 324, 318]
    
    // Draw eyes with emphasis
    eyeIndices.forEach(idx => {
      if (lm[idx]) {
        const x = lm[idx].x * w
        const y = lm[idx].y * h
        ctx.beginPath()
        ctx.arc(x, y, 2, 0, Math.PI * 2)
        ctx.fill()
      }
    })
    
    // === EYE TRACKING VISUALIZATION ===
    // Left eye center and pupil
    const leftEyeCenter = lm[468] // Left iris center
    const rightEyeCenter = lm[473] // Right iris center
    
    // Left eye outline (upper and lower) - used in eye tracking visualization
    // const leftEyeOutline = [33, 7, 163, 144, 145, 153, 154, 155, 133]
    // const rightEyeOutline = [362, 382, 381, 380, 374, 373, 390, 249, 263]
    
    // Draw left eye tracking
    if (leftEyeCenter) {
      const eyeX = leftEyeCenter.x * w
      const eyeY = leftEyeCenter.y * h
      
      // Eye glow effect
      const gradient = ctx.createRadialGradient(eyeX, eyeY, 0, eyeX, eyeY, 20)
      gradient.addColorStop(0, 'rgba(99, 102, 241, 0.6)')
      gradient.addColorStop(0.5, 'rgba(99, 102, 241, 0.3)')
      gradient.addColorStop(1, 'rgba(99, 102, 241, 0)')
      ctx.fillStyle = gradient
      ctx.beginPath()
      ctx.arc(eyeX, eyeY, 20, 0, Math.PI * 2)
      ctx.fill()
      
      // Iris dot
      ctx.fillStyle = 'rgba(139, 92, 246, 1)'
      ctx.beginPath()
      ctx.arc(eyeX, eyeY, 4, 0, Math.PI * 2)
      ctx.fill()
      
      // Outer ring
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.8)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(eyeX, eyeY, 8, 0, Math.PI * 2)
      ctx.stroke()
    }
    
    // Draw right eye tracking
    if (rightEyeCenter) {
      const eyeX = rightEyeCenter.x * w
      const eyeY = rightEyeCenter.y * h
      
      // Eye glow effect
      const gradient = ctx.createRadialGradient(eyeX, eyeY, 0, eyeX, eyeY, 20)
      gradient.addColorStop(0, 'rgba(99, 102, 241, 0.6)')
      gradient.addColorStop(0.5, 'rgba(99, 102, 241, 0.3)')
      gradient.addColorStop(1, 'rgba(99, 102, 241, 0)')
      ctx.fillStyle = gradient
      ctx.beginPath()
      ctx.arc(eyeX, eyeY, 20, 0, Math.PI * 2)
      ctx.fill()
      
      // Iris dot
      ctx.fillStyle = 'rgba(139, 92, 246, 1)'
      ctx.beginPath()
      ctx.arc(eyeX, eyeY, 4, 0, Math.PI * 2)
      ctx.fill()
      
      // Outer ring
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.8)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(eyeX, eyeY, 8, 0, Math.PI * 2)
      ctx.stroke()
    }
    
    // Draw gaze direction line (from nose to average eye center)
    if (leftEyeCenter && rightEyeCenter && lm[1]) {
      const avgEyeX = ((leftEyeCenter.x + rightEyeCenter.x) / 2) * w
      const avgEyeY = ((leftEyeCenter.y + rightEyeCenter.y) / 2) * h
      const noseX = lm[1].x * w
      const noseY = lm[1].y * h
      
      // Calculate gaze vector
      const gazeVecX = avgEyeX - noseX
      const gazeVecY = avgEyeY - noseY
      const gazeMag = Math.sqrt(gazeVecX * gazeVecX + gazeVecY * gazeVecY)
      
      if (gazeMag > 1) {
        // Extend line from nose in gaze direction
        const extendFactor = 100
        const endX = noseX + (gazeVecX / gazeMag) * extendFactor
        const endY = noseY + (gazeVecY / gazeMag) * extendFactor
        
        // Draw gaze line with gradient
        const lineGradient = ctx.createLinearGradient(noseX, noseY, endX, endY)
        lineGradient.addColorStop(0, 'rgba(99, 102, 241, 0.8)')
        lineGradient.addColorStop(1, 'rgba(99, 102, 241, 0)')
        
        ctx.strokeStyle = lineGradient
        ctx.lineWidth = 3
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(noseX, noseY)
        ctx.lineTo(endX, endY)
        ctx.stroke()
        
        // Draw arrow head
        const angle = Math.atan2(gazeVecY, gazeVecX)
        const arrowSize = 10
        ctx.fillStyle = 'rgba(99, 102, 241, 0.6)'
        ctx.beginPath()
        ctx.moveTo(endX, endY)
        ctx.lineTo(
          endX - arrowSize * Math.cos(angle - Math.PI / 6),
          endY - arrowSize * Math.sin(angle - Math.PI / 6)
        )
        ctx.lineTo(
          endX - arrowSize * Math.cos(angle + Math.PI / 6),
          endY - arrowSize * Math.sin(angle + Math.PI / 6)
        )
        ctx.closePath()
        ctx.fill()
      }
    }
    
    // Draw face outline
    ctx.strokeStyle = focusColor
    ctx.lineWidth = 2
    ctx.beginPath()
    const faceOutline = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
    faceOutline.forEach((idx, i) => {
      if (lm[idx]) {
        const x = lm[idx].x * w
        const y = lm[idx].y * h
        if (i === 0) {
          ctx.moveTo(x, y)
        } else {
          ctx.lineTo(x, y)
        }
      }
    })
    ctx.closePath()
    ctx.stroke()
  }

  function onResults(results){
    const v = videoRef.current, c = canvasRef.current
    if (!c || !v) return
    const ctx = c.getContext('2d')
    c.width = v.videoWidth; c.height = v.videoHeight

      const facePresent = results.multiFaceLandmarks && results.multiFaceLandmarks.length>0
      // Note: faceDetected will be set based on visibility calculation below

      if (facePresent){
        const lm = results.multiFaceLandmarks[0]

      const { leftScore, rightScore, faceVisibility } = eyeOpenState(lm)
      const eyeThreshold = Number(dbg.eyeThreshold)
      
      // Calculate smooth focus value based on actual eye scores (not binary)
      // Normalize eye scores to 0-1 range using adaptive thresholds
      // Typical eye scores range from ~0.005 (closed) to ~0.05 (wide open)
      const minScore = eyeThreshold * 0.2  // Very closed eyes (min threshold)
      const maxScore = eyeThreshold * 4.0  // Wide open eyes (max threshold)
      const scoreRange = maxScore - minScore
      
      let frameValue = 0.5 // Default middle value
      let eyesDetected = true
      
      // Safety check to avoid division by zero
      if (scoreRange > 0.0001 && leftScore > 0 && rightScore > 0) {
        // Normalize left eye score with smooth mapping (0 = closed, 1 = wide open)
        const leftNormalized = Math.max(0, Math.min(1, 
          (leftScore - minScore) / scoreRange
        ))
        
        // Normalize right eye score with smooth mapping
        const rightNormalized = Math.max(0, Math.min(1, 
          (rightScore - minScore) / scoreRange
        ))
        
        // Average of both eyes gives smooth focus value (0-1)
        // If only one eye is visible, use that eye's value with penalty
        if (leftScore > 0.001 && rightScore > 0.001) {
          // Both eyes visible - average them
          frameValue = (leftNormalized + rightNormalized) / 2
        } else if (leftScore > 0.001) {
          // Only left eye visible
          frameValue = leftNormalized * 0.7 // Penalty for partial visibility
          eyesDetected = false
        } else if (rightScore > 0.001) {
          // Only right eye visible
          frameValue = rightNormalized * 0.7 // Penalty for partial visibility
          eyesDetected = false
        } else {
          // No eyes clearly visible
          frameValue = 0.2 // Very low focus
          eyesDetected = false
        }
      } else {
        // Fallback: use threshold-based binary detection if range is too small
        const leftOpen = leftScore > eyeThreshold && leftScore > 0.001
        const rightOpen = rightScore > eyeThreshold && rightScore > 0.001
        
        if (leftOpen && rightOpen) {
          frameValue = 0.8 // Both eyes open
        } else if (leftOpen || rightOpen) {
          frameValue = 0.4 // One eye open (partial)
          eyesDetected = false
        } else {
          frameValue = 0.1 // Eyes closed or not visible
          eyesDetected = false
        }
      }
      
      // Apply face visibility multiplier (reduces focus if face is partially visible or at angle)
      // faceVisibility ranges from 0 (not visible) to 1 (fully visible)
      const visibilityAdjustedValue = frameValue * (faceVisibility || 0.3)
      
      // Rolling buffer (for focus percentage) - smooths out fluctuations over time
      const buf = stateRef.current.buffer
      buf.push(visibilityAdjustedValue)
      if (buf.length > 40) buf.shift()
      
      // Calculate average focus and convert to percentage (0-100)
      const avgFrameValue = buf.reduce((a, b) => a + b, 0) / buf.length
      let focusPercent = Math.round(avgFrameValue * 100)
      
      // Ensure focus is always between 0-100
      focusPercent = Math.max(0, Math.min(100, focusPercent))
      
      // Determine if face is detected based on visibility
      // Face is considered "detected" if visibility is above threshold
      const faceDetected = (faceVisibility || 0) > 0.2
      
      // Draw face mesh overlay with current focus (always visible, not just in debug)
      drawFaceMesh(ctx, lm, c.width, c.height, focusPercent, faceDetected)
      
  onFocusUpdate?.(focusPercent, faceDetected)
  
      // Update face detected callback
      if (typeof onFaceDetected === 'function') {
        setTimeout(() => onFaceDetected(faceDetected), 0)
      }

      // eye closed logic - use normalized frameValue (0-1) for drowsiness detection
      // Consider eyes closed if frameValue is very low (< 0.15)
      if (frameValue < 0.15){
        stateRef.current.eyeClosedFrames += 1
      } else {
        stateRef.current.eyeClosedFrames = 0
        if (stateRef.current.sleepy){
          stateRef.current.sleepy = false
          onEyeState?.('awake')
        }
      }

      const framesForSleep = Math.round(dbg.sleepSeconds * dbg.assumedFps)
      if (stateRef.current.eyeClosedFrames >= framesForSleep && !stateRef.current.sleepy){
        stateRef.current.sleepy = true
        console.info(`Eye closed for ${stateRef.current.eyeClosedFrames} frames -> sleepy`)
        onEyeState?.('sleepy')
      }

      // update debug state (include normalized values for debugging)
      const newDbg = {
        ...dbg,
        leftScore, 
        rightScore, 
        frameValue: frameValue.toFixed(3), // Show normalized frame value
        closedFrames: stateRef.current.eyeClosedFrames,
        sleepy: stateRef.current.sleepy, 
        facePresent: faceDetected,
        focusPercent: focusPercent, // Add focus percentage to debug
        faceVisibility: (faceVisibility || 0).toFixed(2) // Add visibility for debugging
      }
  setDbg(newDbg)

      // selective logging to console (only when values small enough so we can see closed)
      if ((leftScore < dbg.logIfBelow) || (rightScore < dbg.logIfBelow)) {
        console.debug("EYE DEBUG:", {
          left: leftScore.toFixed(4),
          right: rightScore.toFixed(4),
          frameValue: frameValue.toFixed(2),
          closedFrames: stateRef.current.eyeClosedFrames
        })
      }
    } else {
      // no face detected at all
      stateRef.current.eyeClosedFrames = 0
      stateRef.current.sleepy = false
      
      // Gradually decrease focus when face disappears (smooth transition)
      const buf = stateRef.current.buffer
      let focusPercent = 0
      
      if (buf.length > 0) {
        // Gradually reduce focus in buffer by adding zeros
        buf.push(0)
        if (buf.length > 30) buf.shift() // Keep some samples for smooth fade
        
        const avgFrameValue = buf.reduce((a, b) => a + b, 0) / buf.length
        focusPercent = Math.max(0, Math.round(avgFrameValue * 100))
        
        // Clear buffer after it's mostly zeros (smooth fade complete)
        const nonZeroCount = buf.filter(v => v > 0.05).length
        if (nonZeroCount === 0 && buf.length > 10) {
          stateRef.current.buffer = []
          focusPercent = 0
        }
      }
      
      onFocusUpdate?.(focusPercent, false)
      
      if (typeof onFaceDetected === 'function') {
        setTimeout(() => onFaceDetected(false), 0)
      }
      
      setDbg(d => ({ ...d, facePresent: false, closedFrames: 0, sleepy: false, focusPercent }))
      ctx.clearRect(0,0,c.width,c.height)
    }
  }

  function calculateFps(){
    const s = fpsSamplesRef.current
    if (!s || s.length < 2) return 0
    // average delta
    let total = 0
    for (let i=1;i<s.length;i++) total += (s[i] - s[i-1])
    const avg = total / (s.length-1)
    return avg > 0 ? 1000 / avg : 0
  }

  // UI handlers for sliders
  function setThreshold(v){ setDbg(d => ({ ...d, eyeThreshold: Number(v) })) }
  function setSleepSec(v){ setDbg(d => ({ ...d, sleepSeconds: Number(v) })) }
  function setFps(v){ setDbg(d => ({ ...d, assumedFps: Number(v) })) }
  function setLogIfBelow(v){ setDbg(d => ({ ...d, logIfBelow: Number(v) })) }

  // Get status color based on camera and face detection
  const getStatusColor = () => {
    if (cameraStatus === 'error' || cameraStatus === 'no-permission') return 'var(--danger)'
    if (cameraStatus === 'initializing') return 'var(--warning)'
    if (!dbg.facePresent) return 'var(--warning)'
    if (dbg.focusPercent >= 80) return 'var(--success)'
    if (dbg.focusPercent >= 50) return 'var(--warning)'
    return 'var(--danger)'
  }

  const getStatusText = () => {
    if (cameraStatus === 'no-permission') return 'Camera permission required'
    if (cameraStatus === 'error') return 'Camera error'
    if (cameraStatus === 'initializing') return 'Initializing camera...'
    if (!dbg.facePresent) return 'No face detected'
    if (dbg.sleepy) return 'Drowsy detected'
    return `Focus: ${dbg.focusPercent}%`
  }

  return (
    <div style={{ position: "relative" }}>
      <div className="video-wrap" style={{ padding: 0, position: "relative" }}>
        <video 
          ref={videoRef} 
          id="input_video"
          autoPlay 
          playsInline 
          muted 
          style={{ 
            width: "100%", 
            height: "100%", 
            objectFit: "cover"
          }} 
        />
        <canvas 
          ref={canvasRef} 
          id="overlay"
          style={{ 
            position: "absolute", 
            left: 0, 
            top: 0,
            width: "100%",
            height: "100%",
            pointerEvents: "none"
          }} 
        />
        
        {/* Status Overlay - Top Left */}
        <div style={{
          position: "absolute",
          top: "12px",
          left: "12px",
          background: "rgba(0, 0, 0, 0.7)",
          backdropFilter: "blur(10px)",
          padding: "8px 14px",
          borderRadius: "var(--radius-md)",
          border: `2px solid ${getStatusColor()}`,
          display: "flex",
          alignItems: "center",
          gap: "8px",
          zIndex: 10,
          transition: "all var(--transition-base)"
        }}>
          <div style={{
            width: "8px",
            height: "8px",
            borderRadius: "50%",
            background: getStatusColor(),
            boxShadow: `0 0 8px ${getStatusColor()}`,
            animation: cameraStatus === 'active' && dbg.facePresent ? "pulse 2s infinite" : "none"
          }} />
          <span style={{
            fontSize: "12px",
            fontWeight: 600,
            color: "#fff"
          }}>
            {getStatusText()}
          </span>
        </div>



        {/* small controls - top right when debug */}
        {debug && (
          <div style={{ position: 'absolute', top: 12, right: 12, zIndex: 40, display: 'flex', gap: 8 }}>
            <button className="btn btn-sm" onClick={() => {
              if (running) { cameraRef.current?.stop(); setRunning(false) } else { cameraRef.current?.start(); setRunning(true) }
            }}>{running ? 'Stop' : 'Start'}</button>
          </div>
        )}

        {/* Face Detection Indicator - Bottom */}
        {cameraStatus === 'active' && (
          <div style={{
            position: "absolute",
            bottom: "12px",
            left: "50%",
            transform: "translateX(-50%)",
            background: dbg.facePresent 
              ? "rgba(34, 197, 94, 0.2)" 
              : "rgba(239, 68, 68, 0.2)",
            backdropFilter: "blur(10px)",
            padding: "8px 16px",
            borderRadius: "var(--radius-full)",
            border: `1px solid ${dbg.facePresent ? 'var(--success)' : 'var(--danger)'}40`,
            display: "flex",
            alignItems: "center",
            gap: "8px",
            zIndex: 10,
            transition: "all var(--transition-base)"
          }}>
            <span style={{ fontSize: "14px" }}>
              {dbg.facePresent ? "👁️" : "🚫"}
            </span>
            <span style={{
              fontSize: "12px",
              fontWeight: 600,
              color: dbg.facePresent ? "var(--success)" : "var(--danger)"
            }}>
              {dbg.facePresent ? "Face Detected" : "No Face"}
            </span>
          </div>
        )}

        {/* Error/No Permission Message */}
        {(cameraStatus === 'error' || cameraStatus === 'no-permission') && (
          <div style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            background: "rgba(0, 0, 0, 0.9)",
            backdropFilter: "blur(20px)",
            padding: "24px",
            borderRadius: "var(--radius-lg)",
            border: "2px solid var(--danger)",
            textAlign: "center",
            zIndex: 20,
            maxWidth: "300px"
          }}>
            <div style={{ fontSize: "32px", marginBottom: "12px" }}>
              {cameraStatus === 'no-permission' ? "🔒" : "⚠️"}
            </div>
            <div style={{
              fontSize: "16px",
              fontWeight: 600,
              color: "var(--danger)",
              marginBottom: "8px"
            }}>
              {cameraStatus === 'no-permission' ? "Camera Permission Required" : "Camera Error"}
            </div>
            <div style={{
              fontSize: "13px",
              color: "var(--text-secondary)",
              lineHeight: "1.6"
            }}>
              {cameraStatus === 'no-permission' 
                ? "Please allow camera access in your browser settings to enable face tracking."
                : "Unable to access camera. Please check your camera connection and try again."}
            </div>
          </div>
        )}

        {/* Loading State */}
        {cameraStatus === 'initializing' && (
          <div style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            background: "rgba(0, 0, 0, 0.8)",
            backdropFilter: "blur(20px)",
            padding: "24px",
            borderRadius: "var(--radius-lg)",
            border: "2px solid var(--warning)",
            textAlign: "center",
            zIndex: 20
          }}>
            <div style={{ 
              fontSize: "32px", 
              marginBottom: "12px",
              animation: "pulse 1.5s infinite"
            }}>
              📹
            </div>
            <div style={{
              fontSize: "14px",
              fontWeight: 600,
              color: "var(--warning)",
              marginBottom: "8px"
            }}>
              Initializing Camera...
            </div>
            <div style={{
              fontSize: "12px",
              color: "var(--text-secondary)"
            }}>
              Please allow camera access when prompted
            </div>
          </div>
        )}
      </div>

      <div style={{ 
        marginTop: "12px", 
        padding: "10px 14px",
        background: "var(--glass)",
        borderRadius: "var(--radius-md)",
        border: "1px solid var(--card-border)"
      }}>
        <div className="small" style={{ 
          display: "flex", 
          alignItems: "center", 
          gap: "8px",
          color: "var(--text-secondary)"
        }}>
          <span>💡</span>
          <span>Keep your face visible and well-lit for accurate eye-tracking</span>
        </div>
      </div>

      {debug && (
        <div style={{
          position: "absolute", right: 12, top: 12, background: "rgba(0,0,0,0.6)",
          color: "#fff", padding: 12, borderRadius: 8, fontSize: 12, zIndex: 50, minWidth: 220
        }}>
          <div><strong>Face:</strong> {dbg.facePresent ? "yes" : "no"}</div>
          <div><strong>Focus:</strong> {dbg.focusPercent || 0}%</div>
          <div>Left: {Number(dbg.leftScore).toFixed(4)}</div>
          <div>Right: {Number(dbg.rightScore).toFixed(4)}</div>
          <div>FrameVal: {typeof dbg.frameValue === 'string' ? dbg.frameValue : Number(dbg.frameValue).toFixed(3)}</div>
          <div>Closed frames: {stateRef.current.eyeClosedFrames}</div>
          <div>Sleepy: {dbg.sleepy ? "YES" : "no"}</div>
          <hr style={{opacity:0.2}}/>
          <div style={{fontSize:11,opacity:0.9}}>Threshold: {dbg.eyeThreshold.toFixed(3)} • SleepSec: {dbg.sleepSeconds}s • FPS: {dbg.assumedFps}</div>

          <div style={{marginTop:8}}>
            <label className="small">Eye threshold</label>
            <input type="range" min="0.01" max="0.08" step="0.001" value={dbg.eyeThreshold}
              onChange={e=>setThreshold(e.target.value)} style={{width:"100%"}} />
            <div style={{fontSize:11,color:"#aaa"}}>Tune so open threshold, closed &lt; threshold</div>
          </div>

          <div style={{marginTop:8}}>
            <label className="small">Sleep seconds</label>
            <input type="range" min="0.5" max="4.0" step="0.1" value={dbg.sleepSeconds}
              onChange={e=>setSleepSec(e.target.value)} style={{width:"100%"}} />
            <div style={{fontSize:11,color:"#aaa"}}>How many seconds eyes must remain closed</div>
          </div>

          <div style={{marginTop:8}}>
            <label className="small">Assumed FPS</label>
            <input type="range" min="10" max="60" step="1" value={dbg.assumedFps}
              onChange={e=>setFps(e.target.value)} style={{width:"100%"}} />
            <div style={{fontSize:11,color:"#aaa"}}>Used to convert seconds → frames</div>
          </div>

          <div style={{marginTop:8}}>
            <label className="small">Log if below</label>
            <input type="range" min="0.01" max="0.12" step="0.005" value={dbg.logIfBelow}
              onChange={e=>setLogIfBelow(e.target.value)} style={{width:"100%"}} />
            <div style={{fontSize:11,color:"#aaa"}}>Console logs only when left/right below this</div>
          </div>

          <div style={{display:"flex",gap:8,marginTop:8}}>
            <button className="btn" onClick={()=>{ stateRef.current.sleepy = true; onEyeState?.('sleepy'); }}>Force sleepy</button>
            <button className="btn btn-ghost" onClick={()=>{ stateRef.current.sleepy = false; onEyeState?.('awake'); }}>Clear</button>
          </div>
        </div>
      )}
    </div>
  )
}
