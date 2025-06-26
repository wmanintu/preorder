#!/bin/bash

# Deploy Firebase Storage Rules
# Make sure you have Firebase CLI installed and are logged in

echo "🔒 Deploying Firebase Storage Rules..."

# Check if Firebase CLI is installed
if ! command -v firebase &> /dev/null; then
    echo "❌ Firebase CLI is not installed!"
    echo "📥 Install it with: npm install -g firebase-tools"
    echo "🔑 Then login with: firebase login"
    exit 1
fi

# Check if user is logged in
if ! firebase projects:list &> /dev/null; then
    echo "❌ You are not logged in to Firebase!"
    echo "🔑 Please run: firebase login"
    exit 1
fi

# Deploy only storage rules
echo "📤 Deploying storage rules..."
firebase deploy --only storage

if [ $? -eq 0 ]; then
    echo "✅ Storage rules deployed successfully!"
    echo "🔗 Check your rules at: https://console.firebase.google.com/project/$(firebase use)/storage/rules"
else
    echo "❌ Failed to deploy storage rules!"
    echo "💡 Make sure you're in the correct project directory"
    echo "💡 Check if your firebase.json is configured correctly"
fi
