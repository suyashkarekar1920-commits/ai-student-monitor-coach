"""
AI Student Monitor & Productivity Coach - Flask Backend
Main application file
"""

from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import sqlite3
import hashlib
import json
import os
from datetime import datetime, timedelta
import base64
import requests
from functools import wraps

app = Flask(__name__, static_folder='dist', static_url_path='')

# CORS configuration - allow all origins in development, specific origins in production
cors_origins = os.environ.get('CORS_ORIGINS', '*')
if cors_origins == '*':
    CORS(app)  # Allow all origins (development)
else:
    CORS(app, origins=cors_origins.split(','))  # Allow specific origins (production)

# Configuration
DB_PATH = 'sessions.db'
PORT = int(os.environ.get('PORT', 5000))

# Initialize database
def init_database():
    """Initialize SQLite database with required tables"""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Create users table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            total_focus_time INTEGER DEFAULT 0,
            total_sessions INTEGER DEFAULT 0,
            avg_focus REAL DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_username ON users(username)')
    
    # Create sessions table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            timestamp TEXT NOT NULL,
            date TEXT NOT NULL,
            duration INTEGER NOT NULL,
            avg_focus INTEGER NOT NULL,
            focused_time INTEGER NOT NULL,
            productivity_score INTEGER NOT NULL,
            sleepy_count INTEGER NOT NULL,
            ended_at TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    ''')
    
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_date ON sessions(date)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_timestamp ON sessions(timestamp)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_user_id ON sessions(user_id)')
    
    # Create weekly_stats table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS weekly_stats (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            date TEXT NOT NULL,
            total_sessions INTEGER DEFAULT 0,
            total_duration INTEGER DEFAULT 0,
            total_focus_time INTEGER DEFAULT 0,
            avg_focus REAL DEFAULT 0,
            avg_productivity REAL DEFAULT 0,
            sleepy_alerts INTEGER DEFAULT 0,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id),
            UNIQUE(user_id, date)
        )
    ''')
    
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_weekly_date ON weekly_stats(date)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_weekly_user_id ON weekly_stats(user_id)')
    
    # Seed dummy users
    seed_dummy_users(cursor)
    
    conn.commit()
    conn.close()
    print('[OK] Database initialized')

def seed_dummy_users(cursor):
    """Seed database with dummy users for leaderboard"""
    try:
        cursor.execute("SELECT COUNT(*) FROM users WHERE username LIKE 'demo_%'")
        if cursor.fetchone()[0] > 0:
            return  # Already seeded
        
        dummy_users = [
            ('demo_alex', 'demo123', 14520, 28, 87),
            ('demo_sarah', 'demo123', 18960, 35, 92),
            ('demo_mike', 'demo123', 10800, 20, 78),
            ('demo_emma', 'demo123', 16200, 31, 85)
        ]
        
        for username, password, focus_time, sessions, avg_focus in dummy_users:
            password_hash = hash_password(password)
            cursor.execute('''
                INSERT INTO users (username, password_hash, total_focus_time, total_sessions, avg_focus)
                VALUES (?, ?, ?, ?, ?)
            ''', (username, password_hash, focus_time, sessions, avg_focus))
        
        print('[OK] Seeded 4 dummy users')
    except Exception as e:
        print(f'Error seeding users: {e}')

# Authentication helpers
def hash_password(password):
    """Hash password using SHA256"""
    return hashlib.sha256(password.encode()).hexdigest()

def generate_token(user_id, username):
    """Generate authentication token"""
    payload = {'userId': user_id, 'username': username, 'timestamp': int(datetime.now().timestamp() * 1000)}
    return base64.b64encode(json.dumps(payload).encode()).decode()

def verify_token(token):
    """Verify authentication token"""
    try:
        payload = json.loads(base64.b64decode(token.encode()).decode())
        # Token expires after 30 days
        if datetime.now().timestamp() * 1000 - payload['timestamp'] > 30 * 24 * 60 * 60 * 1000:
            return None
        return payload
    except:
        return None

# Auth middleware
def require_auth(f):
    """Decorator to require authentication"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        token = request.headers.get('Authorization', '').replace('Bearer ', '')
        if not token:
            return jsonify({'error': 'Authentication required'}), 401
        
        user = verify_token(token)
        if not user:
            return jsonify({'error': 'Invalid or expired token'}), 401
        
        request.user = user
        return f(*args, **kwargs)
    return decorated_function

# API Routes

@app.route('/api/health')
def health():
    """Health check endpoint"""
    return jsonify({
        'success': True,
        'message': 'Server is running',
        'database': 'SQLite'
    })

@app.route('/api', methods=['GET'])
def api_info():
    """API information endpoint"""
    return jsonify({
        'success': True,
        'message': 'AI Student Monitor API',
        'version': '2.0.0',
        'database': 'SQLite',
        'endpoints': {
            'auth': {
                'register': 'POST /api/auth/register',
                'login': 'POST /api/auth/login'
            },
            'leaderboard': 'GET /api/leaderboard',
            'health': 'GET /api/health',
            'sessions': {
                'create': 'POST /api/sessions (requires auth)',
                'list': 'GET /api/sessions?days=7 (requires auth)',
                'deleteAll': 'DELETE /api/sessions/all (requires auth)'
            },
            'stats': {
                'all': 'GET /api/weekly-stats (requires auth)',
                'last7': 'GET /api/weekly-stats/last7 (requires auth)'
            },
            'coach': 'POST /api/coach',
            'chatbot': 'POST /api/chatbot',
            'gemini': 'POST /api/gemini'
        }
    })

# Authentication endpoints
@app.route('/api/auth/register', methods=['POST'])
def register():
    """Register new user"""
    try:
        data = request.json
        username = data.get('username', '').strip()
        password = data.get('password', '').strip()
        
        if not username or not password:
            return jsonify({'error': 'Username and password required'}), 400
        
        if len(username) < 3:
            return jsonify({'error': 'Username must be at least 3 characters'}), 400
        
        if len(password) < 6:
            return jsonify({'error': 'Password must be at least 6 characters'}), 400
        
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        
        # Check if user exists
        cursor.execute('SELECT id FROM users WHERE username = ?', (username,))
        if cursor.fetchone():
            conn.close()
            return jsonify({'error': 'Username already exists'}), 409
        
        # Create user
        password_hash = hash_password(password)
        cursor.execute('INSERT INTO users (username, password_hash) VALUES (?, ?)', (username, password_hash))
        user_id = cursor.lastrowid
        
        conn.commit()
        conn.close()
        
        token = generate_token(user_id, username)
        
        return jsonify({
            'success': True,
            'token': token,
            'user': {
                'id': user_id,
                'username': username,
                'totalFocusTime': 0,
                'totalSessions': 0,
                'avgFocus': 0
            }
        })
    except Exception as e:
        print(f'Registration error: {e}')
        return jsonify({'error': 'Registration failed'}), 500

@app.route('/api/auth/login', methods=['POST'])
def login():
    """Login user"""
    try:
        data = request.json
        username = data.get('username', '').strip()
        password = data.get('password', '').strip()
        
        if not username or not password:
            return jsonify({'error': 'Username and password required'}), 400
        
        password_hash = hash_password(password)
        
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute('''
            SELECT id, username, total_focus_time, total_sessions, avg_focus
            FROM users
            WHERE username = ? AND password_hash = ?
        ''', (username, password_hash))
        
        row = cursor.fetchone()
        conn.close()
        
        if not row:
            return jsonify({'error': 'Invalid username or password'}), 401
        
        user = {
            'id': row[0],
            'username': row[1],
            'totalFocusTime': row[2],
            'totalSessions': row[3],
            'avgFocus': row[4]
        }
        
        token = generate_token(user['id'], user['username'])
        
        return jsonify({
            'success': True,
            'token': token,
            'user': user
        })
    except Exception as e:
        print(f'Login error: {e}')
        return jsonify({'error': 'Login failed'}), 500

# Leaderboard endpoint (public)
@app.route('/api/leaderboard', methods=['GET'])
def leaderboard():
    """Get leaderboard"""
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute('''
            SELECT id, username, total_focus_time, total_sessions, ROUND(avg_focus, 1) as avg_focus
            FROM users
            WHERE total_sessions > 0
            ORDER BY total_focus_time DESC
            LIMIT 10
        ''')
        
        rows = cursor.fetchall()
        conn.close()
        
        leaderboard = [{
            'id': row[0],
            'username': row[1],
            'total_focus_time': row[2],
            'total_sessions': row[3],
            'avg_focus': row[4]
        } for row in rows]
        
        return jsonify(leaderboard)
    except Exception as e:
        print(f'Leaderboard error: {e}')
        return jsonify({'error': 'Failed to fetch leaderboard'}), 500

# User progress endpoint (requires auth)
@app.route('/api/user/progress', methods=['GET'])
@require_auth
def user_progress():
    """Get user progress"""
    try:
        user_id = request.user['userId']
        
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute('''
            SELECT total_focus_time, total_sessions, avg_focus
            FROM users
            WHERE id = ?
        ''', (user_id,))
        
        row = cursor.fetchone()
        conn.close()
        
        if not row:
            return jsonify({
                'total_focus_time': 0,
                'total_sessions': 0,
                'avg_focus': 0
            })
        
        return jsonify({
            'total_focus_time': row[0] or 0,
            'total_sessions': row[1] or 0,
            'avg_focus': row[2] or 0
        })
    except Exception as e:
        print(f'User progress error: {e}')
        return jsonify({'error': 'Failed to fetch user progress'}), 500

# Session endpoints
@app.route('/api/sessions', methods=['POST'])
@require_auth
def create_session():
    """Create new session"""
    try:
        data = request.json
        user_id = request.user['userId']
        
        timestamp = datetime.now().isoformat()
        date = datetime.now().strftime('%Y-%m-%d')
        
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        
        cursor.execute('''
            INSERT INTO sessions (user_id, timestamp, date, duration, avg_focus, focused_time, productivity_score, sleepy_count, ended_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            user_id,
            timestamp,
            date,
            data.get('duration', 0),
            data.get('avgFocus', 0),
            data.get('focusedTime', 0),
            data.get('productivityScore', 0),
            data.get('sleepyCount', 0),
            data.get('endedAt', timestamp)
        ))
        
        session_id = cursor.lastrowid
        
        # Update weekly stats
        update_weekly_stats(cursor, user_id, date, data)
        
        # Update user stats
        update_user_stats(cursor, user_id)
        
        conn.commit()
        conn.close()
        
        return jsonify({
            'success': True,
            'id': session_id,
            'session': {
                'id': session_id,
                'timestamp': timestamp,
                'date': date,
                'duration': data.get('duration', 0),
                'avgFocus': data.get('avgFocus', 0),
                'focusedTime': data.get('focusedTime', 0),
                'productivityScore': data.get('productivityScore', 0),
                'sleepyCount': data.get('sleepyCount', 0),
                'endedAt': data.get('endedAt', timestamp)
            }
        })
    except Exception as e:
        print(f'Error saving session: {e}')
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/sessions', methods=['GET'])
@require_auth
def get_sessions():
    """Get user sessions"""
    try:
        user_id = request.user['userId']
        days = request.args.get('days', type=int)
        
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        
        if days:
            cutoff_date = (datetime.now() - timedelta(days=days)).isoformat()
            cursor.execute('''
                SELECT * FROM sessions
                WHERE user_id = ? AND timestamp >= ?
                ORDER BY timestamp DESC
            ''', (user_id, cutoff_date))
        else:
            cursor.execute('''
                SELECT * FROM sessions
                WHERE user_id = ?
                ORDER BY timestamp DESC
            ''', (user_id,))
        
        rows = cursor.fetchall()
        conn.close()
        
        sessions = [{
            'id': row[0],
            'user_id': row[1],
            'timestamp': row[2],
            'date': row[3],
            'duration': row[4],
            'avg_focus': row[5],
            'focused_time': row[6],
            'productivity_score': row[7],
            'sleepy_count': row[8],
            'ended_at': row[9],
            'created_at': row[10]
        } for row in rows]
        
        return jsonify({'success': True, 'sessions': sessions})
    except Exception as e:
        print(f'Error fetching sessions: {e}')
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/sessions/all', methods=['DELETE'])
@require_auth
def delete_all_sessions():
    """Delete all user sessions"""
    try:
        user_id = request.user['userId']
        
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        
        cursor.execute('DELETE FROM sessions WHERE user_id = ?', (user_id,))
        cursor.execute('DELETE FROM weekly_stats WHERE user_id = ?', (user_id,))
        cursor.execute('''
            UPDATE users
            SET total_focus_time = 0, total_sessions = 0, avg_focus = 0
            WHERE id = ?
        ''', (user_id,))
        
        conn.commit()
        conn.close()
        
        return jsonify({'success': True, 'message': 'All sessions deleted'})
    except Exception as e:
        print(f'Error deleting sessions: {e}')
        return jsonify({'success': False, 'error': str(e)}), 500

# Weekly stats endpoints
@app.route('/api/weekly-stats', methods=['GET'])
@require_auth
def get_weekly_stats():
    """Get weekly stats"""
    try:
        user_id = request.user['userId']
        
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute('''
            SELECT * FROM weekly_stats
            WHERE user_id = ?
            ORDER BY date DESC
            LIMIT 30
        ''', (user_id,))
        
        rows = cursor.fetchall()
        conn.close()
        
        stats = [{
            'id': row[0],
            'user_id': row[1],
            'date': row[2],
            'total_sessions': row[3],
            'total_duration': row[4],
            'total_focus_time': row[5],
            'avg_focus': row[6],
            'avg_productivity': row[7],
            'sleepy_alerts': row[8],
            'updated_at': row[9]
        } for row in rows]
        
        return jsonify({'success': True, 'stats': stats})
    except Exception as e:
        print(f'Error fetching weekly stats: {e}')
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/weekly-stats/last7', methods=['GET'])
@require_auth
def get_last7_days():
    """Get last 7 days stats"""
    try:
        user_id = request.user['userId']
        
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        
        result = []
        for i in range(6, -1, -1):
            date = datetime.now() - timedelta(days=i)
            date_key = date.strftime('%Y-%m-%d')
            day_name = date.strftime('%a')
            
            cursor.execute('''
                SELECT * FROM weekly_stats
                WHERE user_id = ? AND date = ?
            ''', (user_id, date_key))
            
            row = cursor.fetchone()
            
            if row:
                result.append({
                    'date': date_key,
                    'dayName': day_name,
                    'totalSessions': row[3],
                    'totalDuration': row[4],
                    'totalFocusTime': row[5],
                    'avgFocus': row[6],
                    'avgProductivity': row[7],
                    'sleepyAlerts': row[8]
                })
            else:
                result.append({
                    'date': date_key,
                    'dayName': day_name,
                    'totalSessions': 0,
                    'totalDuration': 0,
                    'totalFocusTime': 0,
                    'avgFocus': 0,
                    'avgProductivity': 0,
                    'sleepyAlerts': 0
                })
        
        conn.close()
        return jsonify({'success': True, 'stats': result})
    except Exception as e:
        print(f'Error fetching last 7 days: {e}')
        return jsonify({'success': False, 'error': str(e)}), 500

# Helper functions
def update_weekly_stats(cursor, user_id, date, session_data):
    """Update weekly stats"""
    try:
        cursor.execute('''
            SELECT * FROM weekly_stats
            WHERE user_id = ? AND date = ?
        ''', (user_id, date))
        
        row = cursor.fetchone()
        
        duration = session_data.get('duration', 0)
        avg_focus = session_data.get('avgFocus', 0)
        focused_time = session_data.get('focusedTime', 0)
        productivity_score = session_data.get('productivityScore', 0)
        sleepy_count = session_data.get('sleepyCount', 0)
        
        if row:
            # Update existing
            new_total_sessions = row[3] + 1
            new_avg_focus = ((row[6] * row[3]) + avg_focus) / new_total_sessions
            new_avg_productivity = ((row[7] * row[3]) + productivity_score) / new_total_sessions
            
            cursor.execute('''
                UPDATE weekly_stats
                SET total_sessions = ?,
                    total_duration = total_duration + ?,
                    total_focus_time = total_focus_time + ?,
                    avg_focus = ?,
                    avg_productivity = ?,
                    sleepy_alerts = sleepy_alerts + ?,
                    updated_at = CURRENT_TIMESTAMP
                WHERE user_id = ? AND date = ?
            ''', (new_total_sessions, duration, focused_time, new_avg_focus, new_avg_productivity, sleepy_count, user_id, date))
        else:
            # Insert new
            cursor.execute('''
                INSERT INTO weekly_stats (user_id, date, total_sessions, total_duration, total_focus_time, avg_focus, avg_productivity, sleepy_alerts)
                VALUES (?, ?, 1, ?, ?, ?, ?, ?)
            ''', (user_id, date, duration, focused_time, avg_focus, productivity_score, sleepy_count))
    except Exception as e:
        print(f'Error updating weekly stats: {e}')

def update_user_stats(cursor, user_id):
    """Update user statistics"""
    try:
        cursor.execute('''
            SELECT 
                COUNT(*) as total_sessions,
                SUM(focused_time) as total_focus_time,
                AVG(avg_focus) as avg_focus
            FROM sessions
            WHERE user_id = ?
        ''', (user_id,))
        
        row = cursor.fetchone()
        if row:
            cursor.execute('''
                UPDATE users
                SET total_sessions = ?,
                    total_focus_time = ?,
                    avg_focus = ?
                WHERE id = ?
            ''', (row[0] or 0, row[1] or 0, row[2] or 0, user_id))
    except Exception as e:
        print(f'Error updating user stats: {e}')

# Coach endpoint
@app.route('/api/coach', methods=['POST'])
def coach():
    """Rule-based study coach"""
    try:
        data = request.json
        focus_percent = max(0, min(100, float(data.get('focusPercent', 0))))
        recent_trend = data.get('recentTrend', [])
        tasks_summary = data.get('tasksSummary', '')
        session_seconds = int(data.get('sessionSeconds', 0))
        
        # Rule-based messaging
        if focus_percent >= 85:
            message = f"🔥 Awesome focus ({int(focus_percent)}%) — keep this momentum! Try to finish one short task (5–10 min)."
        elif focus_percent >= 60:
            message = f"👍 You're doing well ({int(focus_percent)}%). Keep attention for a bit longer — remove one small distraction (phone or tab)."
        elif focus_percent >= 35:
            message = f"⚠️ Focus is drifting ({int(focus_percent)}%). Take a 2-minute breathing break, then return and aim for one clear task."
        else:
            message = f"⏸️ Low focus ({int(focus_percent)}%). Step away for 3–5 minutes, stretch, and come back refreshed."
        
        # Add context
        context_parts = []
        if recent_trend:
            recent_str = ', '.join(map(str, recent_trend[-6:]))
            context_parts.append(f"Recent: {recent_str}")
        
        minutes = session_seconds // 60
        if minutes:
            context_parts.append(f"Session: {minutes} min")
        
        if tasks_summary:
            context_parts.append(f"Tasks: {tasks_summary[:80]}")
        
        context = f" ({' · '.join(context_parts)})" if context_parts else ""
        final_message = f"{message}{context}".strip()
        
        return jsonify({'coach': final_message})
    except Exception as e:
        print(f"Coach error: {e}")
        return jsonify({'error': str(e)}), 500

# Chatbot endpoint
@app.route('/api/chatbot', methods=['POST'])
def chatbot():
    """Study chatbot with enhanced responses"""
    try:
        data = request.json
        message = data.get('message', '').strip().lower()
        focus = int(data.get('focus', 0))
        session_minutes = int(data.get('sessionMinutes', 0))
        tasks = data.get('tasks', [])
        
        if not message:
            return jsonify({'error': 'Message is required'}), 400
        
        completed_tasks = len([t for t in tasks if t.get('done', False)])
        total_tasks = len(tasks)
        pending_tasks = [t for t in tasks if not t.get('done', False)]
        
        # Enhanced response generation
        responses = {
            'hello': f"👋 Hello! I'm here to help you study better. Your current focus is {focus}%. How can I assist you today?",
            'hi': f"👋 Hi there! Ready to boost your productivity? Your focus level is {focus}%.",
            'help': "💡 I can help you with:\n• Study techniques\n• Focus improvement\n• Task management\n• Break recommendations\n• Motivation\n\nJust ask me anything!",
            'focus': f"🎯 Your current focus is {focus}%. " + (
                "Great job! Keep it up! 🔥" if focus >= 70 else
                "Try to minimize distractions and take a short break if needed." if focus >= 40 else
                "Consider taking a 5-minute break to recharge."
            ),
            'break': "☕ Here's when to take breaks:\n• Every 25-30 minutes (Pomodoro)\n• When focus drops below 40%\n• After completing a task\n• Stand up, stretch, hydrate!",
            'tasks': f"📝 You have {total_tasks} tasks. {completed_tasks} completed, {len(pending_tasks)} pending. " + (
                "Great progress! Keep going! 🎉" if completed_tasks > 0 else
                "Let's get started! Pick one task and focus on it."
            ),
            'motivation': "💪 You've got this! Remember:\n• Small progress is still progress\n• Consistency beats perfection\n• Every focused minute counts\n• You're building great habits!",
            'technique': "📚 Effective study techniques:\n• Pomodoro (25 min work, 5 min break)\n• Active recall (test yourself)\n• Spaced repetition\n• Focus on one task at a time\n• Eliminate distractions",
        }
        
        # Check for keywords
        for key, response in responses.items():
            if key in message:
                return jsonify({'response': response})
        
        # Default response
        default = f"💬 I understand you're asking about '{message}'. "
        if focus < 40:
            default += "Your focus is low - consider taking a break! "
        if pending_tasks:
            default += f"You have {len(pending_tasks)} pending tasks. "
        default += "How else can I help you study better?"
        
        return jsonify({'response': default})
    except Exception as e:
        print(f"Chatbot error: {e}")
        return jsonify({'error': str(e)}), 500

# Gemini API endpoint
@app.route('/api/gemini', methods=['POST'])
def gemini():
    """Gemini API handler"""
    try:
        data = request.json
        message = data.get('message', '')
        context = data.get('context', {})
        api_key = data.get('apiKey', '')
        
        if not message or not api_key:
            return jsonify({'error': 'Message and API key are required'}), 400
        
        system_prompt = f"""You are an AI Study Assistant helping a student. Here's the current context:

STUDY SESSION DATA:
- Current focus level: {context.get('focus', 0)}%
- Session duration: {context.get('sessionMinutes', 0)} minutes
- Tasks completed: {context.get('completedTasks', 0)}/{context.get('totalTasks', 0)}
- Pending tasks: {context.get('pendingTasks', 'None')}

INSTRUCTIONS:
- Provide helpful, encouraging, and practical study advice
- Use the session data to give personalized recommendations
- Keep responses concise but informative (2-3 sentences max)
- Use emojis appropriately to make responses engaging
- Focus on study techniques, motivation, focus improvement, and academic success
- If focus is low, suggest specific techniques to improve concentration
- If tasks are pending, help prioritize and motivate completion
- Be supportive and understanding of student challenges

Respond as a helpful study coach would."""

        # Try multiple Gemini API endpoints
        endpoints = [
            f"https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key={api_key}",
            f"https://generativelanguage.googleapis.com/v1/models/gemini-pro:generateContent?key={api_key}",
            f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={api_key}"
        ]
        
        for endpoint in endpoints:
            try:
                response = requests.post(endpoint, json={
                    'contents': [{
                        'parts': [{
                            'text': f"{system_prompt}\n\nStudent Question: {message}"
                        }]
                    }]
                }, headers={'Content-Type': 'application/json'}, timeout=30)
                
                if response.status_code == 200:
                    data = response.json()
                    if 'candidates' in data and len(data['candidates']) > 0:
                        text = data['candidates'][0]['content']['parts'][0]['text']
                        return jsonify({'response': text})
                
                print(f"Endpoint {endpoint} failed with status {response.status_code}")
            except Exception as e:
                print(f"Error with endpoint {endpoint}: {e}")
                continue
        
        return jsonify({'error': 'All Gemini endpoints failed. Please check your API key.'}), 500
    except Exception as e:
        print(f"Gemini API error: {e}")
        return jsonify({'error': str(e)}), 500

# Export/Import endpoints
@app.route('/api/export', methods=['GET'])
@require_auth
def export_data():
    """Export user data"""
    try:
        user_id = request.user['userId']
        
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        
        cursor.execute('SELECT * FROM sessions WHERE user_id = ? ORDER BY timestamp DESC', (user_id,))
        sessions_rows = cursor.fetchall()
        
        cursor.execute('SELECT * FROM weekly_stats WHERE user_id = ? ORDER BY date DESC', (user_id,))
        weekly_rows = cursor.fetchall()
        
        conn.close()
        
        sessions = [{
            'id': row[0],
            'timestamp': row[2],
            'date': row[3],
            'duration': row[4],
            'avg_focus': row[5],
            'focused_time': row[6],
            'productivity_score': row[7],
            'sleepy_count': row[8],
            'ended_at': row[9],
            'created_at': row[10]
        } for row in sessions_rows]
        
        weekly_stats = [{
            'id': row[0],
            'date': row[2],
            'total_sessions': row[3],
            'total_duration': row[4],
            'total_focus_time': row[5],
            'avg_focus': row[6],
            'avg_productivity': row[7],
            'sleepy_alerts': row[8],
            'updated_at': row[9]
        } for row in weekly_rows]
        
        return jsonify({
            'success': True,
            'data': {
                'sessions': sessions,
                'weekly': weekly_stats,
                'exportedAt': datetime.now().isoformat()
            }
        })
    except Exception as e:
        print(f'Error exporting data: {e}')
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/import', methods=['POST'])
@require_auth
def import_data():
    """Import user data"""
    try:
        data = request.json
        user_id = request.user['userId']
        sessions = data.get('sessions', [])
        weekly = data.get('weekly', [])
        
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        
        # Clear existing data
        cursor.execute('DELETE FROM sessions WHERE user_id = ?', (user_id,))
        cursor.execute('DELETE FROM weekly_stats WHERE user_id = ?', (user_id,))
        
        # Import sessions
        for session in sessions:
            cursor.execute('''
                INSERT INTO sessions (user_id, timestamp, date, duration, avg_focus, focused_time, productivity_score, sleepy_count, ended_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                user_id,
                session.get('timestamp'),
                session.get('date'),
                session.get('duration', 0),
                session.get('avg_focus', 0) or session.get('avgFocus', 0),
                session.get('focused_time', 0) or session.get('focusedTime', 0),
                session.get('productivity_score', 0) or session.get('productivityScore', 0),
                session.get('sleepy_count', 0) or session.get('sleepyCount', 0),
                session.get('ended_at', session.get('endedAt'))
            ))
        
        # Import weekly stats
        for stat in weekly:
            cursor.execute('''
                INSERT INTO weekly_stats (user_id, date, total_sessions, total_duration, total_focus_time, avg_focus, avg_productivity, sleepy_alerts)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                user_id,
                stat.get('date'),
                stat.get('total_sessions', 0) or stat.get('totalSessions', 0),
                stat.get('total_duration', 0) or stat.get('totalDuration', 0),
                stat.get('total_focus_time', 0) or stat.get('totalFocusTime', 0),
                stat.get('avg_focus', 0) or stat.get('avgFocus', 0),
                stat.get('avg_productivity', 0) or stat.get('avgProductivity', 0),
                stat.get('sleepy_alerts', 0) or stat.get('sleepyAlerts', 0)
            ))
        
        # Update user stats
        update_user_stats(cursor, user_id)
        
        conn.commit()
        conn.close()
        
        return jsonify({'success': True, 'message': 'Data imported successfully'})
    except Exception as e:
        print(f'Error importing data: {e}')
        return jsonify({'success': False, 'error': str(e)}), 500

# Catch-all route for React SPA (must be last)
@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_react(path):
    """Serve React app - handles SPA routing"""
    # Don't interfere with API routes
    if path.startswith('api'):
        return jsonify({'error': 'Not found'}), 404
    
    # Serve index.html for all other routes (React Router)
    try:
        return send_from_directory('dist', 'index.html')
    except:
        return jsonify({'error': 'Frontend not built. Run: npm run build'}), 500

if __name__ == '__main__':
    # Initialize database
    init_database()
    
    # Run Flask app
    print(f'[INFO] Starting Flask server on http://localhost:{PORT}')
    print(f'[INFO] Open your browser and navigate to: http://localhost:{PORT}')
    app.run(host='0.0.0.0', port=PORT, debug=True)

