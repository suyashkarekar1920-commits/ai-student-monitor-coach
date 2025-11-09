# 🧠 AI Student Monitor & Productivity Coach

**An AI-powered web app that monitors student focus and productivity in real-time using computer vision and intelligent feedback.**

Built with **Python Flask** backend and **React** frontend, this app analyzes webcam input to track attention, visualize focus trends, and provide personalized coaching messages — all running locally in the browser.

---

## 🎯 Project Overview

The **AI Student Monitor & Productivity Coach** helps students build better focus habits while studying.
It continuously detects the user's face, eyes, and posture via webcam (using **MediaPipe FaceMesh**) and computes a "focus percentage."
A real-time chart displays focus patterns, and an integrated **AI Coach** provides motivational feedback based on performance.

No data is uploaded — all video analysis happens locally for privacy.

---

## ⚙️ Features

| Category | Features |
|-----------|-----------|
| 👀 **Focus Monitoring** | Detects face & eyes in real-time using **MediaPipe FaceMesh** |
| 📈 **Focus Analytics** | Displays focus percentage over time with live chart |
| 🤖 **AI Coach** | Provides motivational or corrective messages based on focus level |
| 🧠 **Gemini AI Assistant** | Google Gemini-powered chatbot for intelligent study guidance |
| ⏱️ **Session Timer** | Built-in timer to track study sessions |
| 📝 **Task Manager** | Add, check off, and remove tasks; stored in database |
| 🔒 **Privacy** | All webcam data processed on-device — no uploads |
| 🐍 **Python Backend** | Flask-based REST API with SQLite database |

---

## 🧩 Tech Stack

| Layer | Technologies |
|--------|---------------|
| **Backend** | Python 3.8+, Flask, SQLite |
| **Frontend** | React + Vite |
| **AI / Vision** | MediaPipe FaceMesh + Camera Utils |
| **AI Assistant** | Google Gemini Pro API |
| **Charts** | Recharts |
| **Database** | SQLite (via Python sqlite3) |
| **Storage** | SQLite database + Browser LocalStorage (fallback) |

### 📁 Architecture

This is a **full-stack application**:
- **Backend (Python)**: Flask serves API endpoints and static files
- **Frontend (React)**: React app in `src/` is built to `dist/` and served by Flask
- **Workflow**: `src/` (React source) → `npm run build` → `dist/` (built files) → Flask serves `dist/`

**Why both Python and React?**
- Python (Flask) handles the backend API, database, and serves the built frontend
- React provides the interactive UI, real-time updates, and runs MediaPipe in the browser
- See `ARCHITECTURE.md` for detailed explanation

---

## 💻 Installation & Setup

### Prerequisites

- Python 3.8 or higher
- Node.js 16+ (for building frontend)
- npm or yarn

### 1️⃣ Install Python Dependencies

```bash
pip install -r requirements.txt
```

### 2️⃣ Install Frontend Dependencies

```bash
npm install
```

### 3️⃣ Build Frontend

```bash
npm run build
```

This creates a `dist/` folder with the compiled React app.

### 4️⃣ Start the Flask Server

**Option A: Using the startup script**
```bash
python start.py
```

**Option B: Direct Flask command**
```bash
python app.py
```

**Option C: Using the batch file (Windows)**
```bash
run.bat
```

The server will start on `http://localhost:5000`

---

## 🚀 Running the Application

1. **Start the Flask backend:**
   ```bash
   python app.py
   ```

2. **Open your browser:**
   Navigate to `http://localhost:5000`

3. **Allow camera access:**
   When prompted, allow the browser to access your webcam.

---

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Sessions
- `POST /api/sessions` - Create new session (requires auth)
- `GET /api/sessions?days=7` - Get user sessions (requires auth)
- `DELETE /api/sessions/all` - Delete all sessions (requires auth)

### Statistics
- `GET /api/user/progress` - Get user progress (requires auth)
- `GET /api/weekly-stats` - Get weekly stats (requires auth)
- `GET /api/weekly-stats/last7` - Get last 7 days (requires auth)
- `GET /api/leaderboard` - Get leaderboard (public)

### AI Features
- `POST /api/coach` - Get AI coach message
- `POST /api/chatbot` - Study chatbot responses
- `POST /api/gemini` - Gemini AI assistant

### Data Management
- `GET /api/export` - Export user data (requires auth)
- `POST /api/import` - Import user data (requires auth)

### Health
- `GET /api/health` - Health check
- `GET /api` - API information

---

## 🗄️ Database

The application uses SQLite database (`sessions.db`) with the following tables:

- **users** - User accounts and authentication
- **sessions** - Study session records
- **weekly_stats** - Aggregated weekly statistics

The database is automatically created on first run.

---

## 🔧 Configuration

### Environment Variables

- `PORT` - Flask server port (default: 5000)
- `VITE_API_URL` - Frontend API URL (default: empty, uses relative paths)

### Flask Configuration

Edit `app.py` to modify:
- Database path
- CORS settings
- Port number
- Debug mode

---

## 🧠 How It Works

1. **Face Detection:** Uses **MediaPipe FaceMesh** (JavaScript) to locate facial landmarks.
2. **Eye Tracking:** Calculates eye openness to determine attention.
3. **Focus Calculation:** Tracks how many frames show open eyes and face present.
4. **Visualization:** Updates a live focus graph every second.
5. **Coaching Logic:** Rule-based system that generates contextual tips:
   - Focus > 75% → "Awesome focus! Keep it up 🔥"
   - Focus 40–75% → "You're doing okay, try to refocus 👀"
   - Focus < 40% → "Take a 2-min break and return 💡"
6. **Gemini AI Assistant:** Powered by Google's Gemini AI model for personalized advice.

---

## 🐛 Troubleshooting

### Database Issues
- If you see database errors, delete `sessions.db` and restart the server
- The database will be recreated automatically

### Port Already in Use
- Change the port in `app.py`: `app.run(port=5001)`
- Or set environment variable: `export PORT=5001`

### Frontend Not Loading
- Make sure you've built the frontend: `npm run build`
- Check that `dist/` folder exists with `index.html`

### API Errors
- Check Flask console for error messages
- Verify database file permissions
- Check CORS settings if accessing from different origin

---

## 📝 Development

### Running in Development Mode

1. **Backend (Flask):**
   ```bash
   python app.py
   ```
   Flask will run in debug mode with auto-reload.

2. **Frontend (React):**
   ```bash
   npm run dev
   ```
   React dev server runs on `http://localhost:5173`
   
   Update API URLs in frontend to point to Flask backend.

### Project Structure

```
ai-student-monitor/
├── app.py                 # Flask main application
├── requirements.txt       # Python dependencies
├── start.py              # Startup script
├── run.bat               # Windows startup script
├── sessions.db           # SQLite database (created on first run)
├── dist/                 # Built React frontend
├── src/                  # React source code
│   ├── components/       # React components
│   ├── hooks/            # React hooks
│   └── utils/            # Utility functions
└── README.md             # This file
```

---

## 🧠 Gemini AI Assistant Features

The integrated Google Gemini-powered AI assistant provides advanced study support:

- **Context-Aware Intelligence:** Analyzes your real-time focus level, session duration, and task progress
- **Personalized Recommendations:** Tailored advice based on your specific study patterns and challenges
- **Advanced Study Techniques:** Expert guidance on proven methods like Pomodoro, Active Recall, Spaced Repetition
- **Smart Task Management:** Intelligent prioritization and breakdown of complex study goals
- **Adaptive Motivation:** Dynamic encouragement that evolves with your progress and needs
- **Break Optimization:** Science-based recommendations for when and how to take effective breaks

**Setup Instructions:**
1. Get your free Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Click the settings button (⚙️) in the chatbot header
3. Enter your API key and save
4. Start chatting with your AI study assistant!

---

## 📜 License

This project is open-source under the [MIT License](LICENSE).

---

## 👤 Author

**👨‍💻 Suyash Shridhar Karekar**  
6th Semester, Computer Science Engineering  
📍 India  
🔗 [GitHub Profile](https://github.com/suyashkarekar1920-commits)

---

## 💬 Acknowledgements

- [Flask](https://flask.palletsprojects.com/) - Python web framework
- [MediaPipe FaceMesh](https://developers.google.com/mediapipe/solutions/vision/face_mesh) - Face detection
- [Recharts](https://recharts.org/) - Chart library
- [React](https://reactjs.org/) - UI framework

---

---

## 🚀 Deployment

This application can be deployed to various hosting platforms. See [DEPLOYMENT.md](DEPLOYMENT.md) for detailed deployment instructions.

### Quick Deploy Options:

- **Backend (Flask):** Deploy to [Render](https://render.com), [Railway](https://railway.app), or [Heroku](https://heroku.com)
- **Frontend (React):** Deploy to [Vercel](https://vercel.com) or [Netlify](https://netlify.com)

### Environment Variables:

- `VITE_API_URL`: Backend API URL (for frontend)
- `VITE_GEMINI_API_KEY`: Gemini API key (optional, can be set in app)
- `PORT`: Server port (for backend)
- `DATABASE_URL`: Database connection string (for production)

---

✅ **Status:** Python/Flask backend complete  
Next milestone: Add more AI features and optimizations.
