#!/bin/bash

# PreOrder App Deployment Script
# Created by Wut Manintu
# This script builds and deploys the PreOrder app to Firebase Hosting

echo "🚀 Starting PreOrder App Deployment..."
echo "======================================="

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: package.json not found. Please run this script from the project root directory."
    exit 1
fi

# Check if Firebase CLI is installed
if ! command -v firebase &> /dev/null; then
    echo "❌ Error: Firebase CLI is not installed."
    echo "   Please install it with: npm install -g firebase-tools"
    exit 1
fi

# Clean previous build
echo "🧹 Cleaning previous build..."
rm -rf dist/

# Install dependencies (optional, uncomment if needed)
# echo "📦 Installing dependencies..."
# npm install

# Run linting (optional, uncomment if you want to enforce code quality)
# echo "🔍 Running linter..."
# npm run lint

# Build the project
echo "🔨 Building the project for production..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ Build failed! Please fix the errors and try again."
    exit 1
fi

echo "✅ Build completed successfully!"

# Deploy to Firebase Hosting
echo "🌐 Deploying to Firebase Hosting..."
firebase deploy --only hosting

if [ $? -eq 0 ]; then
    echo ""
    echo "🎉 Deployment completed successfully!"
    echo "======================================="
    echo "Your app is now live at:"
    echo "🔗 https://preorder-8a6e9.web.app"
    echo ""
    echo "📊 Firebase Console:"
    echo "🔗 https://console.firebase.google.com/project/preorder-8a6e9/overview"
    echo ""
else
    echo "❌ Deployment failed! Please check the errors above."
    exit 1
fi
