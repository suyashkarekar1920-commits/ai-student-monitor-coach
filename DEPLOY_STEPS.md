# 🚀 Quick Deployment Steps

Follow these steps to deploy your AI Student Monitor application to GitHub and online.

## Step 1: Push to GitHub

### 1.1 Create GitHub Repository

1. Go to https://github.com and sign in
2. Click the **"+"** icon → **"New repository"**
3. Name: `ai-student-monitor`
4. Description: `AI-powered student focus monitoring and productivity coach`
5. Choose **Public** or **Private**
6. **DO NOT** check "Initialize with README" (we already have files)
7. Click **"Create repository"**

### 1.2 Push Your Code

Run these commands in your terminal (PowerShell or Git Bash):

```bash
# Navigate to your project directory
cd "C:\Users\suyas\OneDrive\Desktop\ai-student-monitor"

# Add remote repository (replace YOUR_USERNAME with your GitHub username)
git remote add origin https://github.com/YOUR_USERNAME/ai-student-monitor.git

# Rename branch to main
git branch -M main

# Push to GitHub
git push -u origin main
```

**If prompted for credentials:**
- Use your GitHub username and a Personal Access Token (not password)
- Create token at: https://github.com/settings/tokens

## Step 2: Deploy Backend (Render - Free)

### 2.1 Sign Up at Render

1. Go to https://render.com
2. Sign up with your GitHub account (recommended)

### 2.2 Create Web Service

1. Click **"New +"** → **"Web Service"**
2. Connect your GitHub repository:
   - Click **"Connect account"** if not connected
   - Select **"ai-student-monitor"** repository
   - Click **"Connect"**

3. Configure the service:
   - **Name:** `ai-student-monitor-backend`
   - **Environment:** `Python 3`
   - **Region:** Choose closest to you
   - **Branch:** `main`
   - **Root Directory:** `./` (leave empty)
   - **Build Command:** `pip install -r requirements.txt && npm install && npm run build`
   - **Start Command:** `gunicorn app:app`
   - **Plan:** Free

4. Click **"Create Web Service"**

5. **Wait for deployment** (5-10 minutes)

6. **Note your backend URL:** `https://ai-student-monitor-backend.onrender.com`

### 2.3 Update Environment Variables (if needed)

In Render dashboard → Environment:
- `PORT`: `5000` (auto-set by Render)
- `PYTHON_VERSION`: `3.11.0`

## Step 3: Deploy Frontend (Vercel - Free)

### 3.1 Sign Up at Vercel

1. Go to https://vercel.com
2. Sign up with your GitHub account

### 3.2 Import Project

1. Click **"Add New..."** → **"Project"**
2. Import your GitHub repository:
   - Find **"ai-student-monitor"**
   - Click **"Import"**

3. Configure the project:
   - **Framework Preset:** Vite (auto-detected)
   - **Root Directory:** `./`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm install`

4. **Environment Variables:**
   - Click **"Environment Variables"**
   - Add: `VITE_API_URL` = `https://ai-student-monitor-backend.onrender.com` (your backend URL)
   - Click **"Save"**

5. Click **"Deploy"**

6. **Wait for deployment** (2-3 minutes)

7. **Note your frontend URL:** `https://ai-student-monitor.vercel.app`

## Step 4: Test Your Deployment

### 4.1 Test Backend

Visit: `https://ai-student-monitor-backend.onrender.com/api/health`

Should return: `{"status": "ok"}`

### 4.2 Test Frontend

1. Visit your Vercel URL
2. Try to register/login
3. Check browser console for errors
4. Test the application features

## Step 5: Update Frontend API Configuration (if needed)

If API calls are failing, you may need to update the frontend to use the backend URL.

### Option A: Update Environment Variable in Vercel

1. Go to Vercel dashboard
2. Select your project
3. Go to **Settings** → **Environment Variables**
4. Update `VITE_API_URL` with your backend URL
5. **Redeploy** the project

### Option B: Update vite.config.js

The frontend should automatically use the `VITE_API_URL` environment variable. If not working, check:

1. Environment variable is set in Vercel
2. Project is rebuilt after setting the variable
3. Browser cache is cleared

## Troubleshooting

### Backend Issues

- **Build fails:** Check Render logs for errors
- **Database errors:** SQLite may not work on free tier, consider upgrading or using PostgreSQL
- **Slow startup:** Free tier has cold starts (first request may take 30+ seconds)

### Frontend Issues

- **API calls failing:** Check `VITE_API_URL` is set correctly
- **CORS errors:** Update CORS in `app.py` to include your Vercel URL
- **404 errors:** Check routing configuration

### Database

- **SQLite on free tier:** May not persist across deployments
- **Solution:** Upgrade to paid tier or use PostgreSQL (Render offers free PostgreSQL)

## Success! 🎉

Your application should now be live!

- **Frontend:** `https://ai-student-monitor.vercel.app`
- **Backend:** `https://ai-student-monitor-backend.onrender.com`

Share these URLs with your users!

## Next Steps

1. **Custom Domain:** Add your own domain in Vercel/Render settings
2. **Database:** Migrate to PostgreSQL for production
3. **Monitoring:** Set up error tracking (e.g., Sentry)
4. **CI/CD:** Automatically deploy on git push (already enabled)

## Need Help?

- Check [DEPLOYMENT.md](DEPLOYMENT.md) for detailed instructions
- Check hosting platform documentation
- Check GitHub Issues for common problems

