# Quick script to push to GitHub with repository name: ai-student-monitor-coach

Write-Host "🚀 Pushing to GitHub..." -ForegroundColor Cyan
Write-Host ""

# Get GitHub username
$githubUsername = Read-Host "Enter your GitHub username"

if ([string]::IsNullOrWhiteSpace($githubUsername)) {
    Write-Host "✗ GitHub username is required" -ForegroundColor Red
    exit 1
}

$repoName = "ai-student-monitor-coach"
$remoteUrl = "https://github.com/$githubUsername/$repoName.git"

Write-Host "Repository: $repoName" -ForegroundColor Yellow
Write-Host "Remote URL: $remoteUrl" -ForegroundColor Yellow
Write-Host ""

# Remove existing remote if it exists
$existingRemote = git remote | Select-String -Pattern "origin"
if ($existingRemote) {
    Write-Host "Removing existing remote..." -ForegroundColor Yellow
    git remote remove origin
}

# Add remote
Write-Host "Adding remote..." -ForegroundColor Yellow
git remote add origin $remoteUrl

# Rename branch to main
Write-Host "Renaming branch to 'main'..." -ForegroundColor Yellow
git branch -M main

Write-Host ""
Write-Host "Ready to push!" -ForegroundColor Green
Write-Host ""
Write-Host "⚠ You'll need a Personal Access Token:" -ForegroundColor Yellow
Write-Host "  1. Go to: https://github.com/settings/tokens" -ForegroundColor White
Write-Host "  2. Generate new token (classic)" -ForegroundColor White
Write-Host "  3. Select 'repo' scope" -ForegroundColor White
Write-Host "  4. Copy the token" -ForegroundColor White
Write-Host ""
Write-Host "When prompted:" -ForegroundColor Cyan
Write-Host "  - Username: $githubUsername" -ForegroundColor White
Write-Host "  - Password: (paste your Personal Access Token)" -ForegroundColor White
Write-Host ""

$push = Read-Host "Push to GitHub now? (y/n)"
if ($push -eq "y" -or $push -eq "Y") {
    Write-Host "Pushing to GitHub..." -ForegroundColor Yellow
    git push -u origin main
    
    if ($?) {
        Write-Host ""
        Write-Host "✅ Successfully pushed to GitHub!" -ForegroundColor Green
        Write-Host "   Repository: https://github.com/$githubUsername/$repoName" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "Next steps:" -ForegroundColor Yellow
        Write-Host "  1. Deploy backend to Render: https://render.com" -ForegroundColor White
        Write-Host "  2. Deploy frontend to Vercel: https://vercel.com" -ForegroundColor White
        Write-Host "  3. See READY_TO_DEPLOY.md for details" -ForegroundColor White
    } else {
        Write-Host ""
        Write-Host "✗ Push failed. Check:" -ForegroundColor Red
        Write-Host "  1. Repository exists on GitHub" -ForegroundColor White
        Write-Host "  2. You have a Personal Access Token" -ForegroundColor White
        Write-Host "  3. Token has 'repo' scope" -ForegroundColor White
        Write-Host "  4. Repository name is correct: $repoName" -ForegroundColor White
    }
} else {
    Write-Host ""
    Write-Host "To push manually, run:" -ForegroundColor Yellow
    Write-Host "  git push -u origin main" -ForegroundColor White
}

