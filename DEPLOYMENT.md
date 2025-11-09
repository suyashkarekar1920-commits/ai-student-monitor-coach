# 🚀 Deployment Guide

This guide will help you deploy the AI Student Monitor application to GitHub and online hosting platforms.

## 📋 Prerequisites

- GitHub account
- Node.js and npm installed
- Python 3.8+ installed
- Git installed

## 🔧 Step 1: Prepare for GitHub

### 1.1 Initialize Git (if not already done)

```bash
git init
```

### 1.2 Add all files to Git

```bash
git add .
git commit -m "Initial commit: AI Student Monitor application"
```

### 1.3 Create GitHub Repository

1. Go to [GitHub](https://github.com) and sign in
2. Click the "+" icon in the top right and select "New repository"
3. Name it `ai-student-monitor` (or your preferred name)
4. **Don't** initialize with README, .gitignore, or license (we already have these)
5. Click "Create repository"

### 1.4 Push to GitHub

```bash
git remote add origin https://github.com/YOUR_USERNAME/ai-student-monitor.git
git branch -M main
git push -u origin main
```

Replace `YOUR_USERNAME` with your GitHub username.

## 🌐 Step 2: Deploy Backend (Flask API)

### Option A: Render (Recommended - Free Tier Available)

1. **Sign up at [Render](https://render.com)**

2. **Create a new Web Service:**
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - Select the repository: `ai-student-monitor`

3. **Configure the service:**
   - **Name:** `ai-student-monitor-backend`
   - **Environment:** `Python 3`
   - **Build Command:** `pip install -r requirements.txt && npm install && npm run build`
   - **Start Command:** `gunicorn app:app`
   - **Plan:** Free (or paid for better performance)

4. **Environment Variables:**
   - `PORT`: `5000` (Render sets this automatically)
   - `PYTHON_VERSION`: `3.11.0`

5. **Click "Create Web Service"**
   - Render will build and deploy your backend
   - Note the URL (e.g., `https://ai-student-monitor-backend.onrender.com`)

### Option B: Railway

1. **Sign up at [Railway](https://railway.app)**

2. **Create a new project:**
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Choose your repository

3. **Configure:**
   - Railway will auto-detect Python
   - Add environment variable: `PORT=5000`
   - Start command: `gunicorn app:app --bind 0.0.0.0:$PORT`

4. **Deploy:**
   - Railway will automatically deploy
   - Note the generated URL

### Option C: Heroku

1. **Install Heroku CLI:**
   ```bash
   # Download from https://devcenter.heroku.com/articles/heroku-cli
   ```

2. **Login to Heroku:**
   ```bash
   heroku login
   ```

3. **Create Heroku app:**
   ```bash
   heroku create ai-student-monitor-backend
   ```

4. **Set buildpacks:**
   ```bash
   heroku buildpacks:add heroku/python
   heroku buildpacks:add heroku/nodejs
   ```

5. **Deploy:**
   ```bash
   git push heroku main
   ```

## 🎨 Step 3: Deploy Frontend (React)

### Option A: Vercel (Recommended - Free Tier Available)

1. **Sign up at [Vercel](https://vercel.com)**

2. **Import your GitHub repository:**
   - Click "New Project"
   - Import your `ai-student-monitor` repository

3. **Configure the project:**
   - **Framework Preset:** Vite
   - **Root Directory:** `./`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm install`

4. **Environment Variables:**
   - `VITE_API_URL`: `https://your-backend-url.onrender.com` (your backend URL from Step 2)

5. **Update `vite.config.js`:**
   ```javascript
   export default defineConfig({
     plugins: [react()],
     base: '/',
     define: {
       'import.meta.env.VITE_API_URL': JSON.stringify(process.env.VITE_API_URL || '')
     }
   })
   ```

6. **Deploy:**
   - Click "Deploy"
   - Vercel will build and deploy your frontend
   - Note the URL (e.g., `https://ai-student-monitor.vercel.app`)

### Option B: Netlify

1. **Sign up at [Netlify](https://netlify.com)**

2. **Import your GitHub repository:**
   - Click "New site from Git"
   - Connect to GitHub and select your repository

3. **Configure build settings:**
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
   - **Base directory:** `./`

4. **Environment Variables:**
   - `VITE_API_URL`: `https://your-backend-url.onrender.com`

5. **Update `netlify.toml`:**
   - Update the backend URL in the redirects section

6. **Deploy:**
   - Click "Deploy site"
   - Netlify will build and deploy

## 🔄 Step 4: Update Frontend API URLs

After deploying the backend, update your frontend to use the production API URL:

### For Vercel/Netlify:

1. **Update environment variables** in your hosting platform:
   - Set `VITE_API_URL` to your backend URL

2. **Update `src/App.jsx` or API calls:**
   ```javascript
   const API_URL = import.meta.env.VITE_API_URL || '/api'
   ```

3. **Update `vite.config.js` for production:**
   ```javascript
   export default defineConfig({
     plugins: [react()],
     base: '/',
     server: {
       proxy: {
         '/api': {
           target: process.env.VITE_API_URL || 'http://localhost:5000',
           changeOrigin: true,
           secure: false,
         }
       }
     }
   })
   ```

## 🗄️ Step 5: Database Setup

### For Production:

1. **Use PostgreSQL (Recommended for production):**
   - Render, Railway, and Heroku offer free PostgreSQL databases
   - Update `app.py` to use PostgreSQL instead of SQLite

2. **Or use SQLite with persistent storage:**
   - Some platforms (like Railway) support persistent volumes
   - SQLite files will persist across deployments

### Update Database Configuration:

```python
# In app.py, update DB_PATH for production
import os

if os.environ.get('DATABASE_URL'):
    # Use PostgreSQL for production
    DB_PATH = os.environ.get('DATABASE_URL')
else:
    # Use SQLite for local development
    DB_PATH = 'sessions.db'
```

## 🔐 Step 6: Environment Variables

### Backend Environment Variables:

- `PORT`: Server port (usually set automatically by hosting platform)
- `DATABASE_URL`: Database connection string (if using PostgreSQL)
- `FLASK_ENV`: `production` (for production)

### Frontend Environment Variables:

- `VITE_API_URL`: Backend API URL (e.g., `https://your-backend.onrender.com`)

## ✅ Step 7: Verify Deployment

1. **Test Backend:**
   - Visit: `https://your-backend-url.onrender.com/api/health`
   - Should return: `{"status": "ok"}`

2. **Test Frontend:**
   - Visit your frontend URL
   - Check browser console for errors
   - Test login/register functionality
   - Verify API calls are working

## 🐛 Troubleshooting

### Backend Issues:

- **Build fails:** Check build logs for missing dependencies
- **Database errors:** Ensure database is properly configured
- **CORS errors:** Update CORS settings in `app.py` to include frontend URL

### Frontend Issues:

- **API calls failing:** Check `VITE_API_URL` environment variable
- **Build errors:** Ensure all dependencies are in `package.json`
- **404 errors:** Check routing configuration in `vercel.json` or `netlify.toml`

## 📝 Notes

- **Free tier limitations:** Free hosting platforms may have cold starts (slow first request)
- **Database:** SQLite works for small projects, but PostgreSQL is better for production
- **HTTPS:** All deployed sites should use HTTPS (automatically provided by hosting platforms)
- **Environment variables:** Never commit API keys or secrets to GitHub

## 🎉 Success!

Your application should now be live! Share your deployed URLs with users.

- **Frontend:** `https://your-app.vercel.app`
- **Backend:** `https://your-backend.onrender.com`

## 🔗 Useful Links

- [Render Documentation](https://render.com/docs)
- [Vercel Documentation](https://vercel.com/docs)
- [Netlify Documentation](https://docs.netlify.com)
- [Railway Documentation](https://docs.railway.app)
- [Heroku Documentation](https://devcenter.heroku.com)

