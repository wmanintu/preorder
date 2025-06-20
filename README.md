# PreOrder App

[![Deploy to Firebase](https://github.com/wutmanintu/preorder/actions/workflows/deploy.yml/badge.svg)](https://github.com/wutmanintu/preorder/actions/workflows/deploy.yml)
[![Live App](https://img.shields.io/badge/Live%20App-preorder--8a6e9.web.app-blue)](https://preorder-8a6e9.web.app)

**A real-time collaborative ordering platform built with Vue.js, Vuetify, and Firebase**

*Developed by Wut Manintu*

## Tech Stack

- **Vue 3** - Latest version of Vue.js with Composition API
- **Vite** - Fast build tool and development server
- **Element Plus** - Vue 3 UI component library
- **Firebase** - Authentication and Firestore database
- **Vue Router 4** - Client-side routing
- **Vuex 4** - State management

## Project Setup

```bash
npm install
```

### Development Server

```bash
npm run dev
```

### Build for Production

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

### Lint and Fix Files

```bash
npm run lint
```

### Run Unit Tests

```bash
npm run test:unit
```

## Environment Variables

Create a `.env` file in the root directory with your Firebase configuration:

```
VITE_API_KEY=your_firebase_api_key
```

## Migration Notes

This project has been migrated from Vue 2 + Vue CLI to Vue 3 + Vite:

- Updated to Vue 3 with modern composition API
- Replaced Element UI with Element Plus
- Updated Firebase SDK to v9+ modular SDK
- Changed from Vue CLI to Vite for faster development
- Updated lifecycle hooks (`beforeDestroy` → `beforeUnmount`)
- Updated icon system to use Element Plus icons

## Features

- Real-time menu and item management
- User authentication with Firebase
- Responsive design with Element Plus components
- Real-time updates using Firestore listeners
