# GitHub Setup Script
# This script helps set up GitHub repository

Write-Host "🔗 GitHub Setup Helper" -ForegroundColor Cyan
Write-Host "=====================" -ForegroundColor Cyan
Write-Host ""

# Get GitHub username
$githubUsername = Read-Host "Enter your GitHub username"

if ([string]::IsNullOrWhiteSpace($githubUsername)) {
    Write-Host "✗ GitHub username is required" -ForegroundColor Red
    exit 1
}

# Get repository name
$repoName = Read-Host "Enter repository name (default: ai-student-monitor)"
if ([string]::IsNullOrWhiteSpace($repoName)) {
    $repoName = "ai-student-monitor"
}

Write-Host ""
Write-Host "📝 Repository Information:" -ForegroundColor Yellow
Write-Host "  Username: $githubUsername" -ForegroundColor White
Write-Host "  Repository: $repoName" -ForegroundColor White
Write-Host ""

# Check if remote already exists
$remoteExists = git remote | Select-String -Pattern "origin"
if ($remoteExists) {
    Write-Host "⚠ Remote 'origin' already exists" -ForegroundColor Yellow
    $remove = Read-Host "Remove existing remote? (y/n)"
    if ($remove -eq "y" -or $remove -eq "Y") {
        git remote remove origin
        Write-Host "✓ Removed existing remote" -ForegroundColor Green
    } else {
        Write-Host "Keeping existing remote. Please update it manually." -ForegroundColor Yellow
        exit 0
    }
}

# Add remote
$remoteUrl = "https://github.com/$githubUsername/$repoName.git"
Write-Host "Adding remote: $remoteUrl" -ForegroundColor Yellow
git remote add origin $remoteUrl

if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Remote added successfully" -ForegroundColor Green
} else {
    Write-Host "✗ Failed to add remote" -ForegroundColor Red
    exit 1
}

# Rename branch to main
Write-Host "Renaming branch to 'main'..." -ForegroundColor Yellow
git branch -M main
Write-Host "✓ Branch renamed to 'main'" -ForegroundColor Green

Write-Host ""
Write-Host "✅ GitHub remote configured!" -ForegroundColor Green
Write-Host ""
Write-Host "⚠ IMPORTANT: Create the repository on GitHub first!" -ForegroundColor Yellow
Write-Host ""
Write-Host "1. Go to: https://github.com/new" -ForegroundColor White
Write-Host "2. Repository name: $repoName" -ForegroundColor White
Write-Host "3. DO NOT initialize with README, .gitignore, or license" -ForegroundColor White
Write-Host "4. Click 'Create repository'" -ForegroundColor White
Write-Host ""
Write-Host "Then run:" -ForegroundColor Cyan
Write-Host "  git push -u origin main" -ForegroundColor White
Write-Host ""
Write-Host "You'll need a Personal Access Token for authentication:" -ForegroundColor Yellow
Write-Host "  https://github.com/settings/tokens" -ForegroundColor White
Write-Host ""

$pushNow = Read-Host "Push to GitHub now? (y/n)"
if ($pushNow -eq "y" -or $pushNow -eq "Y") {
    Write-Host "Pushing to GitHub..." -ForegroundColor Yellow
    git push -u origin main
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✓ Successfully pushed to GitHub!" -ForegroundColor Green
        Write-Host "  Repository: https://github.com/$githubUsername/$repoName" -ForegroundColor Cyan
    } else {
        Write-Host "✗ Failed to push. Make sure:" -ForegroundColor Red
        Write-Host "  1. Repository exists on GitHub" -ForegroundColor White
        Write-Host "  2. You have a Personal Access Token" -ForegroundColor White
        Write-Host "  3. You have push access to the repository" -ForegroundColor White
    }
}

