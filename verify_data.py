#!/usr/bin/env python3
"""Verify dummy data was added correctly"""
import sqlite3

DB_PATH = 'sessions.db'

conn = sqlite3.connect(DB_PATH)
cursor = conn.cursor()

# Get admin user ID
cursor.execute('SELECT id FROM users WHERE username = ?', ('admin',))
admin_id = cursor.fetchone()[0]

# Count sessions
cursor.execute('SELECT COUNT(*) FROM sessions WHERE user_id = ?', (admin_id,))
session_count = cursor.fetchone()[0]

# Get sessions by date
cursor.execute('''
    SELECT date, COUNT(*) as count, SUM(duration) as total_duration, AVG(avg_focus) as avg_focus
    FROM sessions 
    WHERE user_id = ?
    GROUP BY date 
    ORDER BY date
''', (admin_id,))
sessions_by_date = cursor.fetchall()

# Get user stats
cursor.execute('SELECT total_sessions, total_focus_time, avg_focus FROM users WHERE id = ?', (admin_id,))
user_stats = cursor.fetchone()

# Get weekly stats
cursor.execute('SELECT COUNT(*) FROM weekly_stats WHERE user_id = ?', (admin_id,))
weekly_stats_count = cursor.fetchone()[0]

print('=' * 60)
print('  Verification Report')
print('=' * 60)
print(f'\nAdmin User ID: {admin_id}')
print(f'Total Sessions: {session_count}')
print(f'Weekly Stats Entries: {weekly_stats_count}')
print(f'\nUser Statistics:')
print(f'  Total Sessions: {user_stats[0]}')
print(f'  Total Focus Time: {user_stats[1] // 60} minutes')
print(f'  Average Focus: {user_stats[2]:.1f}%')

print(f'\nSessions by Date ({len(sessions_by_date)} days):')
for date, count, duration, avg_focus in sessions_by_date:
    print(f'  {date}: {count} sessions, {duration // 60} min, {avg_focus:.1f}% avg focus')

conn.close()
print('\n[SUCCESS] Data verification complete!')


