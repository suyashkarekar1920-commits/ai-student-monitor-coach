# 🚀 Push to GitHub - Quick Guide

Your repository is created: **ai-student-monitor-coach**

## Option 1: Use the Script (Easiest)

Run this in PowerShell:

```powershell
.\push-to-github.ps1
```

The script will:
- Ask for your GitHub username
- Configure the remote
- Help you push the code

## Option 2: Manual Push

### Step 1: Get Your GitHub Username

Your GitHub username is the one you used to create the repository.

### Step 2: Add Remote and Push

Run these commands (replace `YOUR_USERNAME` with your actual GitHub username):

```bash
git remote add origin https://github.com/YOUR_USERNAME/ai-student-monitor-coach.git
git branch -M main
git push -u origin main
```

### Step 3: Authenticate

When prompted:
- **Username:** Your GitHub username
- **Password:** Use a Personal Access Token (NOT your GitHub password)

#### How to Get a Personal Access Token:

1. Go to: https://github.com/settings/tokens
2. Click "Generate new token" → "Generate new token (classic)"
3. Name: `ai-student-monitor-deploy`
4. Select scope: **`repo`** (full control)
5. Click "Generate token"
6. **Copy the token immediately** (you won't see it again!)
7. Use this token as your password when pushing

## ✅ Success!

After pushing, you should see:
```
✓ Successfully pushed to GitHub!
Repository: https://github.com/YOUR_USERNAME/ai-student-monitor-coach
```

## 🔗 Your Repository

Once pushed, your repository will be at:
```
https://github.com/YOUR_USERNAME/ai-student-monitor-coach
```

## 📋 Next Steps

After pushing to GitHub:

1. **Deploy Backend to Render:**
   - Go to: https://render.com
   - Connect your GitHub repository: `ai-student-monitor-coach`
   - Follow the deployment steps in `READY_TO_DEPLOY.md`

2. **Deploy Frontend to Vercel:**
   - Go to: https://vercel.com
   - Import your GitHub repository: `ai-student-monitor-coach`
   - Follow the deployment steps in `READY_TO_DEPLOY.md`

## 🐛 Troubleshooting

### "remote origin already exists"
```bash
git remote remove origin
git remote add origin https://github.com/YOUR_USERNAME/ai-student-monitor-coach.git
```

### "Authentication failed"
- Make sure you're using a Personal Access Token (not password)
- Check the token has `repo` scope
- Verify your GitHub username is correct

### "Repository not found"
- Check the repository name: `ai-student-monitor-coach`
- Verify the repository exists on GitHub
- Check you have push access to the repository

## 💡 Quick Command Reference

```bash
# Check current remotes
git remote -v

# Add remote (if not already added)
git remote add origin https://github.com/YOUR_USERNAME/ai-student-monitor-coach.git

# Check current branch
git branch

# Rename branch to main (if needed)
git branch -M main

# Push to GitHub
git push -u origin main

# Check status
git status
```

---

**Ready to push?** Run `.\push-to-github.ps1` or follow the manual steps above!

