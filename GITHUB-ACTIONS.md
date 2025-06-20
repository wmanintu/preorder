# 🤖 GitHub Actions CI/CD Setup Guide

**Automated deployment for PreOrder app by Wut Manintu**

## 🎯 What This Does

Your GitHub Actions workflow will:
- ✅ **Build** your app automatically on every push to master/main
- ✅ **Test** and lint your code
- ✅ **Deploy** to Firebase Hosting automatically
- ✅ **Create preview deployments** for pull requests
- ✅ **Comment on PRs** with preview links

## 🚀 Quick Setup (Automatic)

Run the setup script:
```bash
./setup-github-actions.sh
```

This will guide you through the Firebase CLI setup process.

## 🔧 Manual Setup

### Step 1: Generate Firebase Service Account

```bash
# Login to Firebase (if not already)
firebase login

# Initialize GitHub integration
firebase init hosting:github
```

**Follow the prompts:**
1. Select your repository: `wutmanintu/preorder`
2. Choose "Yes" for automatic deployment
3. Select `master` or `main` branch
4. The Firebase service account will be automatically added to GitHub Secrets

### Step 2: Verify GitHub Secrets

Go to your GitHub repository settings:
1. Navigate to `Settings` → `Secrets and variables` → `Actions`
2. Verify you have: `FIREBASE_SERVICE_ACCOUNT_PREORDER_8A6E9`

### Step 3: Push Your Changes

```bash
git add .
git commit -m "Add GitHub Actions CI/CD"
git push origin master
```

## 📋 Workflow Features

### **Triggers:**
- ✅ Push to `master`/`main` branch → Production deployment
- ✅ Pull Request → Preview deployment

### **Steps:**
1. **Checkout** - Downloads your code
2. **Setup Node.js** - Installs Node.js 18
3. **Install Dependencies** - Runs `npm ci`
4. **Lint Code** - Runs `npm run lint`
5. **Run Tests** - Runs `npm run test:unit` (non-blocking)
6. **Build Project** - Runs `npm run build`
7. **Deploy** - Deploys to Firebase

### **Deployment Types:**
- **Production**: `master`/`main` branch → https://preorder-8a6e9.web.app
- **Preview**: Pull requests → Temporary preview URLs

## 🔍 Monitoring Deployments

### **GitHub Actions Dashboard:**
https://github.com/wutmanintu/preorder/actions

### **Firebase Console:**
https://console.firebase.google.com/project/preorder-8a6e9/hosting

## 🛡️ Security Features

- ✅ **Secure**: Uses Firebase service account (no API keys in code)
- ✅ **Isolated**: Each PR gets its own preview environment
- ✅ **Automated**: No manual deployment needed
- ✅ **Validated**: Code is linted and tested before deployment

## 🎛️ Customization

Edit `.github/workflows/deploy.yml` to:
- Change Node.js version
- Add more test steps
- Modify deployment conditions
- Add notifications

## 🚨 Troubleshooting

### **Common Issues:**

1. **Service Account Missing**:
   - Re-run `firebase init hosting:github`
   - Check GitHub repository secrets

2. **Build Failures**:
   - Check the Actions tab for error logs
   - Verify all dependencies in `package.json`

3. **Permission Errors**:
   - Ensure Firebase service account has proper permissions
   - Check Firebase project settings

### **Useful Commands:**

```bash
# Check workflow status
gh run list

# View workflow logs
gh run view --log

# Re-run failed workflow
gh run rerun <run-id>
```

## 🎉 Success!

Once set up, every push to master will:
1. 🔄 Trigger the workflow
2. 🔨 Build your app
3. 🚀 Deploy to production
4. ✅ Update https://preorder-8a6e9.web.app

**No more manual deployments needed!** 🎊

---

*Developed by Wut Manintu with ❤️*
