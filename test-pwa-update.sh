#!/bin/bash

# PWA Update Test Script
# This script helps test the PWA update flow

echo "🧪 Testing PWA Update Flow"
echo "=========================="

echo "📦 Building initial version..."
npm run build > /dev/null 2>&1

echo "🚀 Starting preview server..."
npm run preview > /dev/null 2>&1 &
PREVIEW_PID=$!

echo "⏳ Waiting for server to start..."
sleep 3

echo "✅ Preview server running at http://localhost:4174/"
echo ""
echo "📋 Manual Test Steps:"
echo "1. Open http://localhost:4174/ in your browser"
echo "2. Open DevTools > Application > Service Workers"
echo "3. Make a small change to the app (e.g., edit Footer.vue)"
echo "4. Run 'npm run build' in another terminal"
echo "5. Refresh the page to trigger SW update"
echo "6. You should see the blocking Vue update dialog"
echo ""
echo "🔄 The PWA Update Prompt should:"
echo "  ✓ Block all user interaction with a persistent dialog"
echo "  ✓ Show a professional Vuetify-styled update prompt"
echo "  ✓ Prevent dismissing without updating"
echo "  ✓ Show loading state during update"
echo "  ✓ Automatically reload after update"
echo ""
echo "Press Ctrl+C to stop the preview server"

# Keep script running until user stops it
trap "echo '🛑 Stopping preview server...'; kill $PREVIEW_PID 2>/dev/null; exit 0" INT
wait $PREVIEW_PID
