#!/usr/bin/env node

/**
 * Version Bump Script
 * Automatically bumps version and updates environment variables for cache busting
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

function bumpVersion(type = 'patch') {
  try {
    // Read package.json
    const packagePath = path.join(__dirname, '../package.json')
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'))

    // Parse current version
    const [major, minor, patch] = packageJson.version.split('.').map(Number)

    // Calculate new version
    let newVersion
    switch (type) {
      case 'major':
        newVersion = `${major + 1}.0.0`
        break
      case 'minor':
        newVersion = `${major}.${minor + 1}.0`
        break
      case 'patch':
      default:
        newVersion = `${major}.${minor}.${patch + 1}`
        break
    }

    // Update package.json
    packageJson.version = newVersion
    fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2) + '\n') // Update .env file
    const envPath = path.join(__dirname, '../.env')
    if (fs.existsSync(envPath)) {
      let envContent = fs.readFileSync(envPath, 'utf8')

      // Update or add VITE_APP_VERSION
      if (envContent.includes('VITE_APP_VERSION=')) {
        envContent = envContent.replace(
          /VITE_APP_VERSION=.*/,
          `VITE_APP_VERSION=${newVersion}`
        )
      } else {
        envContent += `\nVITE_APP_VERSION=${newVersion}\n`
      }

      // Update or add build timestamp
      const buildTime = Date.now().toString()
      if (envContent.includes('VITE_BUILD_TIME=')) {
        envContent = envContent.replace(
          /VITE_BUILD_TIME=.*/,
          `VITE_BUILD_TIME=${buildTime}`
        )
      } else {
        envContent += `VITE_BUILD_TIME=${buildTime}\n`
      }

      fs.writeFileSync(envPath, envContent)
    }
    console.log(`✅ Version bumped to ${newVersion}`)
    console.log(`📝 Updated package.json and .env with build timestamp`)
    console.log(`🕐 Build time: ${new Date().toLocaleString()}`)

    return newVersion
  } catch (error) {
    console.error('❌ Error bumping version:', error)
    process.exit(1)
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const versionType = process.argv[2] || 'patch'
  bumpVersion(versionType)
}

export { bumpVersion }
