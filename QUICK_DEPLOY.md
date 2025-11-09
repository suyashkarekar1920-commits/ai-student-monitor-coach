# ⚡ Quick Deploy Guide

Follow these steps to deploy your application quickly.

## 🚀 Step 1: Run Setup Script

Open PowerShell in your project directory and run:

```powershell
.\deploy.ps1
```

This will:
- Check all dependencies
- Install Python and Node.js packages
- Build the frontend
- Show git status

## 🔗 Step 2: Set Up GitHub

### Option A: Use the Setup Script (Recommended)

```powershell
.\setup-github.ps1
```

The script will:
- Ask for your GitHub username
- Configure the remote repository
- Help you push to GitHub

### Option B: Manual Setup

1. **Create GitHub Repository:**
   - Go to https://github.com/new
   - Repository name: `ai-student-monitor`
   - **DO NOT** initialize with README
   - Click "Create repository"

2. **Push Your Code:**
   ```bash
   git remote add origin https://github.com/YOUR_USERNAME/ai-student-monitor.git
   git branch -M main
   git push -u origin main
   ```

   **Note:** You'll need a Personal Access Token:
   - Go to https://github.com/settings/tokens
   - Generate new token (classic)
   - Select `repo` scope
   - Use token as password when pushing

## 🌐 Step 3: Deploy Backend (Render)

1. **Sign up at Render:**
   - Go to https://render.com
   - Sign up with GitHub (recommended)

2. **Create Web Service:**
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - Select `ai-student-monitor`

3. **Configure:**
   - **Name:** `ai-student-monitor-backend`
   - **Environment:** `Python 3`
   - **Build Command:** `pip install -r requirements.txt && npm install && npm run build`
   - **Start Command:** `gunicorn app:app`
   - **Plan:** Free

4. **Click "Create Web Service"**
   - Wait for deployment (5-10 minutes)
   - **Copy your backend URL:** `https://ai-student-monitor-backend.onrender.com`

## 🎨 Step 4: Deploy Frontend (Vercel)

1. **Sign up at Vercel:**
   - Go to https://vercel.com
   - Sign up with GitHub (recommended)

2. **Import Project:**
   - Click "Add New..." → "Project"
   - Import `ai-student-monitor` repository

3. **Configure:**
   - **Framework Preset:** Vite (auto-detected)
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`

4. **Environment Variables:**
   - Click "Environment Variables"
   - Add: `VITE_API_URL` = `https://ai-student-monitor-backend.onrender.com`
   - (Use your actual backend URL from Step 3)

5. **Click "Deploy"**
   - Wait for deployment (2-3 minutes)
   - **Copy your frontend URL:** `https://ai-student-monitor.vercel.app`

## ✅ Step 5: Test

1. **Test Backend:**
   - Visit: `https://your-backend-url.onrender.com/api/health`
   - Should show: `{"status": "ok"}`

2. **Test Frontend:**
   - Visit your Vercel URL
   - Try to register/login
   - Check browser console for errors

## 🎉 Done!

Your app is now live!
- **Frontend:** `https://your-app.vercel.app`
- **Backend:** `https://your-backend.onrender.com`

## 🐛 Troubleshooting

### GitHub Push Fails
- Make sure repository exists on GitHub
- Use Personal Access Token (not password)
- Check repository name matches

### Backend Build Fails
- Check Render logs for errors
- Verify `requirements.txt` has all dependencies
- Check build command is correct

### Frontend API Calls Failing
- Verify `VITE_API_URL` is set correctly in Vercel
- Check backend URL is correct
- Verify CORS is configured in backend

### Database Issues
- SQLite may not persist on free tier
- Consider upgrading or using PostgreSQL
- Check Render logs for database errors

## 📞 Need Help?

- Check `DEPLOY_STEPS.md` for detailed instructions
- Check `DEPLOYMENT.md` for comprehensive guide
- Check hosting platform documentation

## 🔗 Useful Links

- [GitHub](https://github.com)
- [Render](https://render.com)
- [Vercel](https://vercel.com)
- [GitHub Tokens](https://github.com/settings/tokens)

