#!/usr/bin/env python3
"""
Startup script for AI Student Monitor Flask application
"""

import subprocess
import sys
import os

def main():
    """Main startup function"""
    print("🚀 Starting AI Student Monitor (Python/Flask)")
    print("=" * 50)
    
    # Check if Flask is installed
    try:
        import flask
        print("✅ Flask is installed")
    except ImportError:
        print("❌ Flask not found. Installing dependencies...")
        subprocess.check_call([sys.executable, "-m", "pip", "install", "-r", "requirements.txt"])
        print("✅ Dependencies installed")
    
    # Check if database exists, if not it will be created on first run
    if os.path.exists("sessions.db"):
        print("✅ Database found")
    else:
        print("📝 Database will be created on first run")
    
    # Start Flask app
    print("\n🌐 Starting Flask server...")
    print("📊 Server will be available at: http://localhost:5000")
    print("📖 API documentation: http://localhost:5000/api")
    print("\nPress Ctrl+C to stop the server\n")
    
    # Import and run the app
    from app import app
    app.run(host='0.0.0.0', port=5000, debug=True)

if __name__ == '__main__':
    main()


