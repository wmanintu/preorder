#!/bin/bash

# GitHub Actions Firebase Setup Script
# This script helps you set up Firebase authentication for GitHub Actions

echo "🔧 Setting up Firebase GitHub Actions Authentication"
echo "=================================================="

# Check if Firebase CLI is installed
if ! command -v firebase &> /dev/null; then
    echo "❌ Firebase CLI is not installed."
    echo "   Please install it with: npm install -g firebase-tools"
    exit 1
fi

# Check if user is logged in
echo "🔍 Checking Firebase authentication..."
firebase projects:list > /dev/null 2>&1
if [ $? -ne 0 ]; then
    echo "❌ You are not logged into Firebase CLI."
    echo "   Please run: firebase login"
    exit 1
fi

echo "✅ Firebase CLI is ready!"
echo ""

echo "🔑 Generating Firebase service account key for GitHub Actions..."
echo "This will create a service account key that GitHub Actions can use to deploy your app."
echo ""

# Generate the service account key
echo "📝 Running: firebase init hosting:github"
echo ""
echo "⚠️  IMPORTANT INSTRUCTIONS:"
echo "   1. When prompted, select your repository: wutmanintu/preorder"
echo "   2. Choose 'Yes' to set up automatic deployment"
echo "   3. Choose 'master' or 'main' as your branch"
echo "   4. The service account will be automatically created and added to GitHub Secrets"
echo ""

read -p "Press ENTER to continue..."

firebase init hosting:github

echo ""
echo "🎉 Setup completed!"
echo ""
echo "📋 Next steps:"
echo "   1. The service account key should now be in your GitHub repository secrets"
echo "   2. Push your changes to the master/main branch"
echo "   3. GitHub Actions will automatically deploy your app!"
echo ""
echo "🔗 Check your GitHub Actions at:"
echo "   https://github.com/wutmanintu/preorder/actions"
echo ""
echo "🔗 Your deployed app:"
echo "   https://preorder-8a6e9.web.app"
