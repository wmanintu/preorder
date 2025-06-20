@echo off
REM PreOrder App Deployment Script for Windows
REM Created by Wut Manintu
REM This script builds and deploys the PreOrder app to Firebase Hosting

echo 🚀 Starting PreOrder App Deployment...
echo =======================================

REM Check if we're in the right directory
if not exist "package.json" (
    echo ❌ Error: package.json not found. Please run this script from the project root directory.
    pause
    exit /b 1
)

REM Check if Firebase CLI is installed
firebase --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Error: Firebase CLI is not installed.
    echo    Please install it with: npm install -g firebase-tools
    pause
    exit /b 1
)

REM Clean previous build
echo 🧹 Cleaning previous build...
if exist "dist" rmdir /s /q dist

REM Build the project
echo 🔨 Building the project for production...
call npm run build

if errorlevel 1 (
    echo ❌ Build failed! Please fix the errors and try again.
    pause
    exit /b 1
)

echo ✅ Build completed successfully!

REM Deploy to Firebase Hosting
echo 🌐 Deploying to Firebase Hosting...
call firebase deploy --only hosting

if not errorlevel 1 (
    echo.
    echo 🎉 Deployment completed successfully!
    echo =======================================
    echo Your app is now live at:
    echo 🔗 https://preorder-8a6e9.web.app
    echo.
    echo 📊 Firebase Console:
    echo 🔗 https://console.firebase.google.com/project/preorder-8a6e9/overview
    echo.
) else (
    echo ❌ Deployment failed! Please check the errors above.
    pause
    exit /b 1
)

pause
