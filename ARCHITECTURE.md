# 🏗️ Project Architecture

## Overview

This is a **full-stack application** with:
- **Backend**: Python Flask (API server)
- **Frontend**: React (User interface)

---

## 📁 Folder Structure Explanation

```
ai-student-monitor/
├── app.py              # Python Flask backend (API server)
├── src/                # React frontend SOURCE code
├── dist/               # React frontend BUILT files (served by Flask)
└── requirements.txt    # Python dependencies
```

---

## 🔄 How It Works

### 1. Development Workflow

```
React Source Code (src/) 
    ↓
npm run build
    ↓
Built Files (dist/)
    ↓
Flask serves dist/ as static files
    ↓
Browser displays the app
```

### 2. Why `src/` Folder is Needed

The `src/` folder contains:
- **React components** (`.jsx` files)
- **CSS styles** (`.css` files)
- **Hooks and utilities**
- **Frontend source code**

This is the **source code** that needs to be:
1. **Compiled/Built** by Vite into JavaScript bundles
2. **Bundled** into `dist/` folder
3. **Served** by Flask as static files

### 3. Why Flask Serves `dist/`

Flask (Python backend) serves the **built** React app from `dist/`:
- Flask handles API requests (`/api/*`)
- Flask serves static files from `dist/` (the built React app)
- All frontend code is compiled into `dist/` by Vite

---

## 🎯 Architecture Diagram

```
┌─────────────────────────────────────────┐
│         Browser (Client)                │
│  - React App (from dist/)               │
│  - Makes API calls to Flask             │
└──────────────┬──────────────────────────┘
               │
               │ HTTP Requests
               │
┌──────────────▼──────────────────────────┐
│      Flask Server (Python)              │
│  ┌──────────────────────────────────┐  │
│  │  API Endpoints (/api/*)          │  │
│  │  - /api/auth/login               │  │
│  │  - /api/sessions                 │  │
│  │  - /api/coach                    │  │
│  │  - /api/gemini                   │  │
│  └──────────────────────────────────┘  │
│  ┌──────────────────────────────────┐  │
│  │  Static Files (dist/*)           │  │
│  │  - index.html                    │  │
│  │  - assets/*.js, *.css            │  │
│  └──────────────────────────────────┘  │
└──────────────┬──────────────────────────┘
               │
               │
┌──────────────▼──────────────────────────┐
│      SQLite Database                    │
│  - sessions.db                          │
│  - Users, sessions, stats               │
└─────────────────────────────────────────┘
```

---

## 🔨 Build Process

### Step 1: Develop Frontend
- Edit React components in `src/`
- Use `npm run dev` for development (hot reload)

### Step 2: Build Frontend
```bash
npm run build
```
This compiles `src/` → `dist/`

### Step 3: Run Flask
```bash
python app.py
```
Flask serves:
- API endpoints from `app.py`
- Static files from `dist/`

---

## ❓ Common Questions

### Q: Can I remove `src/` folder?

**No!** The `src/` folder is needed because:
- It contains the React source code
- You need it to build the frontend
- Without it, you can't update or modify the UI
- Flask serves the **built** version from `dist/`, but `src/` is the source

### Q: Can Flask work without React?

**Yes, but you'd lose the UI!** Flask can work as a pure API server, but:
- You'd need to create HTML templates (Jinja2)
- You'd lose React's interactivity
- You'd need to rewrite the entire frontend

### Q: Why not use Flask templates instead of React?

React provides:
- Better user experience (SPA - Single Page Application)
- Real-time updates without page reloads
- Modern UI components
- Better state management
- MediaPipe FaceMesh (runs in browser)

### Q: What if I only want Python?

If you want a **Python-only** solution, you would need to:
1. Remove React (`src/` folder)
2. Create Flask templates (HTML + Jinja2)
3. Rewrite all frontend logic in Python/HTML/JavaScript
4. Lose MediaPipe FaceMesh (requires browser JavaScript)

**This would be a major rewrite and is not recommended.**

---

## 📊 File Responsibilities

| File/Folder | Purpose | Language |
|------------|---------|----------|
| `app.py` | Flask backend (API) | Python |
| `src/` | React frontend source | JavaScript/React |
| `dist/` | Built React app | JavaScript (compiled) |
| `requirements.txt` | Python dependencies | - |
| `package.json` | Node.js dependencies | - |
| `sessions.db` | SQLite database | SQL |

---

## 🚀 Deployment

### Development
1. Build frontend: `npm run build`
2. Run Flask: `python app.py`
3. Access: `http://localhost:5000`

### Production
1. Build frontend: `npm run build`
2. Deploy Flask server (with `dist/` folder)
3. Flask serves both API and frontend

---

## 💡 Summary

- **`src/`** = React source code (needed for development and building)
- **`dist/`** = Built React app (served by Flask)
- **`app.py`** = Flask backend (API server)

**Both Python and React are needed** - Python handles the backend/API, React handles the frontend/UI.


