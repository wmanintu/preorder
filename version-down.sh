#!/bin/bash

# Version Downgrade Script
# Decrements the patch version number in package.json

set -e

echo "🔄 Version Downgrade Script"
echo "=========================="

# Get current version
CURRENT_VERSION=$(node -p "require('./package.json').version")
echo "📋 Current version: $CURRENT_VERSION"

# Parse version components
IFS='.' read -ra VERSION_PARTS <<< "$CURRENT_VERSION"
MAJOR=${VERSION_PARTS[0]}
MINOR=${VERSION_PARTS[1]}
PATCH=${VERSION_PARTS[2]}

echo "   Major: $MAJOR"
echo "   Minor: $MINOR"
echo "   Patch: $PATCH"

# Check if patch is already 0
if [ "$PATCH" -eq 0 ]; then
    echo "⚠️  Warning: Patch version is already 0"
    echo "   Cannot decrement further without changing minor version"
    
    # Ask user if they want to decrement minor and reset patch
    read -p "   Decrement minor version instead? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        if [ "$MINOR" -eq 0 ]; then
            echo "❌ Error: Both minor and patch are 0. Cannot decrement further."
            exit 1
        fi
        NEW_MINOR=$((MINOR - 1))
        NEW_PATCH=99  # Reset patch to a high number
        NEW_VERSION="$MAJOR.$NEW_MINOR.$NEW_PATCH"
        echo "📦 Decrementing minor version and setting patch to 99"
    else
        echo "🚫 Operation cancelled"
        exit 0
    fi
else
    # Decrement patch version
    NEW_PATCH=$((PATCH - 1))
    NEW_VERSION="$MAJOR.$MINOR.$NEW_PATCH"
    echo "📦 Decrementing patch version"
fi

echo "🎯 New version: $NEW_VERSION"

# Create backup
cp package.json package.json.backup
echo "💾 Backup created: package.json.backup"

# Update package.json using node
node -e "
const fs = require('fs');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
pkg.version = '$NEW_VERSION';
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n');
"

echo "✅ Version updated successfully!"
echo "   $CURRENT_VERSION → $NEW_VERSION"

# Verify the change
UPDATED_VERSION=$(node -p "require('./package.json').version")
if [ "$UPDATED_VERSION" = "$NEW_VERSION" ]; then
    echo "🔍 Verification: Version correctly updated to $UPDATED_VERSION"
else
    echo "❌ Error: Version verification failed"
    echo "   Expected: $NEW_VERSION"
    echo "   Got: $UPDATED_VERSION"
    exit 1
fi

echo ""
echo "🔄 Available next steps:"
echo "   - Build with new version: npm run build"
echo "   - Revert if needed: mv package.json.backup package.json"
echo "   - Commit changes: git add package.json && git commit -m 'chore: downgrade to v$NEW_VERSION'"
