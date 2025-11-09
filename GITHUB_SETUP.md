# 📦 GitHub Setup Instructions

## Quick Setup Guide

### 1. Create GitHub Repository

1. Go to https://github.com
2. Click the **"+"** icon in the top right
3. Select **"New repository"**
4. Fill in:
   - **Repository name:** `ai-student-monitor`
   - **Description:** `AI-powered student focus monitoring and productivity coach`
   - **Visibility:** Public or Private (your choice)
   - **DO NOT** initialize with README, .gitignore, or license
5. Click **"Create repository"**

### 2. Push Your Code to GitHub

Open PowerShell or Git Bash in your project directory and run:

```bash
# Add remote repository (replace YOUR_USERNAME with your GitHub username)
git remote add origin https://github.com/YOUR_USERNAME/ai-student-monitor.git

# Rename branch to main
git branch -M main

# Push to GitHub
git push -u origin main
```

### 3. Authentication

If prompted for credentials:

**Option A: Personal Access Token (Recommended)**
1. Go to https://github.com/settings/tokens
2. Click **"Generate new token"** → **"Generate new token (classic)"**
3. Name: `ai-student-monitor-deploy`
4. Select scopes: `repo` (full control)
5. Click **"Generate token"**
6. Copy the token (you won't see it again!)
7. Use your GitHub username and the token as password when pushing

**Option B: GitHub CLI**
```bash
# Install GitHub CLI
# Then authenticate
gh auth login
```

### 4. Verify Upload

1. Go to https://github.com/YOUR_USERNAME/ai-student-monitor
2. Verify all files are there
3. Check that `.gitignore` is working (node_modules, dist, etc. should NOT be visible)

### 5. Set Up GitHub Actions (Optional)

GitHub Actions can automatically build and deploy your app. See `DEPLOYMENT.md` for details.

## Next Steps

After pushing to GitHub:

1. **Deploy Backend:** Follow [DEPLOY_STEPS.md](DEPLOY_STEPS.md) Step 2
2. **Deploy Frontend:** Follow [DEPLOY_STEPS.md](DEPLOY_STEPS.md) Step 3
3. **Test Deployment:** Follow [DEPLOY_STEPS.md](DEPLOY_STEPS.md) Step 4

## Repository Structure

Your GitHub repository should have:

```
ai-student-monitor/
├── .gitignore          # Files to exclude from git
├── README.md           # Project documentation
├── DEPLOYMENT.md       # Deployment guide
├── DEPLOY_STEPS.md     # Quick deployment steps
├── requirements.txt    # Python dependencies
├── package.json        # Node.js dependencies
├── app.py             # Flask backend
├── vite.config.js     # Vite configuration
├── render.yaml        # Render deployment config
├── vercel.json        # Vercel deployment config
├── netlify.toml       # Netlify deployment config
├── Procfile           # Heroku deployment config
└── src/               # React frontend source
```

## Important Notes

- **Never commit:**
  - `.env` files
  - `node_modules/`
  - `dist/` (built files)
  - `sessions.db` (database)
  - API keys or secrets

- **Always commit:**
  - Source code
  - Configuration files
  - Documentation
  - Deployment configs

## Troubleshooting

### "remote origin already exists"
```bash
git remote remove origin
git remote add origin https://github.com/YOUR_USERNAME/ai-student-monitor.git
```

### "Authentication failed"
- Use Personal Access Token instead of password
- Check token has `repo` scope
- Verify username is correct

### "Permission denied"
- Check repository name is correct
- Verify you have write access to the repository
- Try using SSH instead of HTTPS

## Success! 🎉

Once pushed to GitHub, you can:
- Share your code
- Deploy to hosting platforms
- Collaborate with others
- Track issues and features

