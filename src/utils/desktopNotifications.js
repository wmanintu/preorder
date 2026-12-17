// Browser (desktop) notifications. Free: no Cloud Messaging needed, but they only
// fire while the app is open in some tab (it may be in the background).
const KEY = 'preorder:desktopNotifications'

export const desktopSupported = typeof window !== 'undefined' && 'Notification' in window

export function desktopPermission() {
  return desktopSupported ? Notification.permission : 'unsupported'
}

export function desktopEnabled() {
  return desktopSupported && Notification.permission === 'granted' && localStorage.getItem(KEY) === 'on'
}

export async function enableDesktop() {
  if (!desktopSupported) return 'unsupported'
  const permission = await Notification.requestPermission()
  if (permission === 'granted') localStorage.setItem(KEY, 'on')
  return permission
}

export function disableDesktop() {
  localStorage.removeItem(KEY)
}

/** Shows a system notification, only when the app's tab is not visible. */
export function showDesktopNotification(title, body, onClick) {
  if (!desktopEnabled() || document.visibilityState === 'visible') return
  const n = new Notification(title, { body, icon: '/favicon.svg' })
  n.onclick = () => {
    window.focus()
    onClick?.()
    n.close()
  }
}
