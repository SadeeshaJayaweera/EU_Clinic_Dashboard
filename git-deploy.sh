#!/bin/bash

# Git deployment script for EU Clinic Dashboard fixes

echo "🔄 Preparing deployment with fixes..."
echo "======================================"
echo ""

# Check if we're in a git repository
if [ ! -d ".git" ]; then
    echo "❌ Error: Not a git repository. Please run 'git init' first."
    exit 1
fi

# Show current status
echo "📋 Current git status:"
git status --short

echo ""
echo "📦 Files to be committed:"
echo "- vercel.json (deployment configuration fixes)"
echo "- backend/src/config/db.js (database connectivity fixes)"
echo "- backend/src/server.js (API endpoint improvements)"
echo "- frontend/src/App.jsx (API routing fixes)"
echo "- DEPLOYMENT_DOMAIN_FIX.md (troubleshooting guide)"
echo "- DATABASE_FIX_COMPLETE.md (database fixes documentation)"
echo ""

# Ask for confirmation
read -p "🤔 Do you want to commit and push these changes? (y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Deployment cancelled."
    exit 1
fi

# Add all changes
echo "➕ Adding files to git..."
git add .

# Commit with descriptive message
echo "💾 Creating commit..."
git commit -m "🚀 Fix deployment and database connectivity issues

- Fix Vercel configuration for proper workspace builds
- Resolve database connectivity issues with Mongoose 9+
- Optimize connection handling for serverless environments
- Add comprehensive error handling and logging
- Fix API routing for production deployment
- Remove problematic environment variable references
- Add deployment and domain troubleshooting guides

Fixes: #deployment #database #domain-issues"

# Push to origin
echo "🚀 Pushing to remote repository..."
if git push origin main; then
    echo ""
    echo "✅ Successfully pushed changes to remote repository!"
    echo ""
    echo "📋 Next steps:"
    echo "1. Check Vercel Dashboard for automatic deployment"
    echo "2. Set environment variables in Vercel Dashboard:"
    echo "   - MONGODB_URI"
    echo "   - NODE_ENV=production"
    echo "   - JWT_SECRET"
    echo "   - SL_TIMEZONE=Asia/Colombo"
    echo ""
    echo "3. Re-add your custom domain in Vercel Settings → Domains"
    echo ""
    echo "4. Verify deployment at your Vercel URL/health"
    echo ""
    echo "📖 See DEPLOYMENT_DOMAIN_FIX.md for detailed instructions"
else
    echo ""
    echo "❌ Failed to push changes. Please check your git configuration."
    echo "   Run 'git remote -v' to verify your remote repository URL"
    exit 1
fi
