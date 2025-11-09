#!/usr/bin/env python3
"""
Script to add dummy session data for admin user (10 days)
"""
import sqlite3
import hashlib
from datetime import datetime, timedelta
import random

DB_PATH = 'sessions.db'

def hash_password(password):
    """Hash password using SHA256"""
    return hashlib.sha256(password.encode()).hexdigest()

def get_or_create_admin_user(cursor):
    """Get or create admin user"""
    cursor.execute('SELECT id FROM users WHERE username = ?', ('admin',))
    row = cursor.fetchone()
    
    if row:
        user_id = row[0]
        print(f'[INFO] Admin user exists with ID: {user_id}')
    else:
        password_hash = hash_password('123456')
        cursor.execute('''
            INSERT INTO users (username, password_hash)
            VALUES (?, ?)
        ''', ('admin', password_hash))
        user_id = cursor.lastrowid
        print(f'[INFO] Created admin user with ID: {user_id}')
    
    return user_id

def add_dummy_sessions(cursor, user_id, days=10):
    """Add dummy session data for the past N days"""
    print(f'[INFO] Adding dummy sessions for {days} days...')
    
    # Clear existing sessions for admin user
    cursor.execute('DELETE FROM sessions WHERE user_id = ?', (user_id,))
    cursor.execute('DELETE FROM weekly_stats WHERE user_id = ?', (user_id,))
    print('[INFO] Cleared existing sessions and weekly stats for admin user')
    
    sessions_added = 0
    total_focus_time = 0
    total_duration = 0
    
    # Generate sessions for the past 10 days
    for day_offset in range(days - 1, -1, -1):
        date = datetime.now() - timedelta(days=day_offset)
        date_str = date.strftime('%Y-%m-%d')
        
        # Random number of sessions per day (1-4 sessions)
        num_sessions = random.randint(1, 4)
        
        for session_num in range(num_sessions):
            # Random session time (morning, afternoon, evening)
            hour = random.choice([
                random.randint(9, 11),   # Morning
                random.randint(14, 17),  # Afternoon
                random.randint(19, 21)   # Evening
            ])
            minute = random.randint(0, 59)
            
            session_datetime = date.replace(hour=hour, minute=minute, second=0, microsecond=0)
            timestamp = session_datetime.isoformat()
            
            # Random session duration (15-90 minutes, in seconds)
            duration = random.randint(15 * 60, 90 * 60)
            
            # Random average focus (50-95%)
            avg_focus = random.randint(50, 95)
            
            # Focused time is duration * (avg_focus / 100) with some variation
            focused_time = int(duration * (avg_focus / 100) * random.uniform(0.85, 1.0))
            
            # Productivity score based on focus (with some variation)
            productivity_score = max(0, min(100, avg_focus + random.randint(-10, 15)))
            
            # Random sleepy count (0-5)
            sleepy_count = random.randint(0, 5) if avg_focus < 70 else random.randint(0, 2)
            
            # Session end time
            ended_at = (session_datetime + timedelta(seconds=duration)).isoformat()
            
            # Insert session
            cursor.execute('''
                INSERT INTO sessions (user_id, timestamp, date, duration, avg_focus, focused_time, productivity_score, sleepy_count, ended_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (user_id, timestamp, date_str, duration, avg_focus, focused_time, productivity_score, sleepy_count, ended_at))
            
            sessions_added += 1
            total_duration += duration
            total_focus_time += focused_time
            
            # Update weekly stats for this date
            cursor.execute('''
                SELECT * FROM weekly_stats
                WHERE user_id = ? AND date = ?
            ''', (user_id, date_str))
            
            row = cursor.fetchone()
            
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
                ''', (new_total_sessions, duration, focused_time, new_avg_focus, new_avg_productivity, sleepy_count, user_id, date_str))
            else:
                # Insert new
                cursor.execute('''
                    INSERT INTO weekly_stats (user_id, date, total_sessions, total_duration, total_focus_time, avg_focus, avg_productivity, sleepy_alerts)
                    VALUES (?, ?, 1, ?, ?, ?, ?, ?)
                ''', (user_id, date_str, duration, focused_time, avg_focus, productivity_score, sleepy_count))
            
            print(f'  [OK] Added session {sessions_added}: {date_str} {hour:02d}:{minute:02d} - {duration//60}min, {avg_focus}% focus')
    
    # Update user stats
    avg_focus = (total_focus_time / total_duration * 100) if total_duration > 0 else 0
    
    cursor.execute('''
        UPDATE users
        SET total_sessions = ?,
            total_focus_time = ?,
            avg_focus = ?
        WHERE id = ?
    ''', (sessions_added, total_focus_time, avg_focus, user_id))
    
    print(f'\n[SUCCESS] Added {sessions_added} sessions over {days} days')
    print(f'  Total duration: {total_duration // 60} minutes ({total_duration // 3600} hours)')
    print(f'  Total focus time: {total_focus_time // 60} minutes')
    print(f'  Average focus: {avg_focus:.1f}%')
    print(f'\n[INFO] Admin user credentials:')
    print(f'  Username: admin')
    print(f'  Password: 123456')

def main():
    """Main function"""
    print('=' * 60)
    print('  Adding Dummy Data for Admin User (10 Days)')
    print('=' * 60)
    
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        
        # Get or create admin user
        user_id = get_or_create_admin_user(cursor)
        
        # Add dummy sessions
        add_dummy_sessions(cursor, user_id, days=10)
        
        # Commit changes
        conn.commit()
        conn.close()
        
        print('\n[SUCCESS] Dummy data added successfully!')
        print('[INFO] You can now login with:')
        print('  Username: admin')
        print('  Password: 123456')
        
    except Exception as e:
        print(f'\n[ERROR] Failed to add dummy data: {e}')
        import traceback
        traceback.print_exc()
        return 1
    
    return 0

if __name__ == '__main__':
    exit(main())


