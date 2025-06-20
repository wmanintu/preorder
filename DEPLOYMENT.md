# 🚀 PreOrder App - Deployment Guide

**A real-time collaborative ordering platform built with Vue.js, Vuetify, and Firebase**  
*Developed by Wut Manintu*

## 🌐 Live Application

Your PreOrder app is deployed and accessible at:
- **Production URL**: https://preorder-8a6e9.web.app
- **Firebase Console**: https://console.firebase.google.com/project/preorder-8a6e9/overview

## 📋 Deployment Options

### Option 1: GitHub Actions (Recommended) 🤖

**Automatic deployment on every push to master!**

```bash
# One-time setup
./setup-github-actions.sh

# Then just push to master - automatic deployment!
git push origin master
```

See [GITHUB-ACTIONS.md](./GITHUB-ACTIONS.md) for complete setup guide.

### Option 2: NPM Scripts

```bash
# Quick deployment (hosting only)
npm run deploy

# Full deployment (hosting + Firestore rules/indexes)
npm run deploy:full

# Deploy to preview channel for testing
npm run deploy:preview
```

### Option 3: Deployment Scripts

#### For macOS/Linux:
```bash
./deploy.sh
```

#### For Windows:
```cmd
deploy.bat
```

### Option 3: Manual Deployment

```bash
# 1. Build the project
npm run build

# 2. Deploy to Firebase
firebase deploy --only hosting
```

## 🛠️ Prerequisites

Before deploying, ensure you have:

1. **Node.js** (v16 or higher)
2. **Firebase CLI** installed globally:
   ```bash
   npm install -g firebase-tools
   ```
3. **Firebase Authentication** - logged in:
   ```bash
   firebase login
   ```

## 📁 Project Structure

```
preorder/
├── src/                  # Source code
├── dist/                 # Built files (auto-generated)
├── firebase.json         # Firebase configuration
├── firestore.rules       # Firestore security rules
├── firestore.indexes.json# Database indexes
├── deploy.sh            # Unix deployment script
├── deploy.bat           # Windows deployment script
└── package.json         # NPM scripts and dependencies
```

## 🔧 Firebase Configuration

The app is configured for:
- **Project ID**: `preorder-8a6e9`
- **Hosting**: Firebase Hosting
- **Database**: Cloud Firestore
- **Authentication**: Email/Password

## 🚀 Deployment Features

- **Automatic builds** before deployment
- **Error handling** and validation
- **Cross-platform** scripts (Unix & Windows)
- **Clean output** with emojis and status updates
- **Direct links** to live app and Firebase console

## 🎯 Quick Start

1. **Clone and install**:
   ```bash
   git clone <your-repo>
   cd preorder
   npm install
   ```

2. **Deploy instantly**:
   ```bash
   npm run deploy
   ```

3. **Access your app**:
   Open https://preorder-8a6e9.web.app

## 📝 Notes

- The deployment scripts automatically build the project before deploying
- Only hosting is deployed by default to avoid Firestore index conflicts
- Use `npm run deploy:full` if you need to update Firestore rules/indexes
- Preview deployments create temporary URLs for testing

---

**Built with ❤️ by Wut Manintu**  
*Vue.js • Vuetify • Firebase*
