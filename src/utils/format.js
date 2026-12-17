// Currency for all prices. Change VITE_CURRENCY in .env (e.g. THB, EUR, USD).
const CURRENCY = import.meta.env.VITE_CURRENCY || 'THB'
// Thai prices are whole baht (฿60, not ฿60.00). Other currencies keep 2 decimals.
// Prices are still stored in hundredths (satang/cents), so nothing in the database changes.
const WHOLE_UNIT_CURRENCIES = ['THB']
export const priceDecimals = WHOLE_UNIT_CURRENCIES.includes(CURRENCY) ? 0 : 2
// narrowSymbol shows "฿" rather than "THB" in every browser language.
const money = new Intl.NumberFormat(undefined, {
  style: 'currency',
  currency: CURRENCY,
  currencyDisplay: 'narrowSymbol',
  minimumFractionDigits: priceDecimals,
  maximumFractionDigits: priceDecimals,
})

export function formatMoney(cents) {
  return money.format((cents || 0) / 100)
}

// What a price box accepts and shows: "60" for baht, "12.50" for decimal currencies.
export const priceStep = priceDecimals ? '0.01' : '1'
export const pricePlaceholder = priceDecimals ? '0.00' : '0'

// "60" -> 6000 (whole baht), "12.50" -> 1250. Returns NaN for invalid input.
export function toCents(value) {
  if (value === '' || value === null || value === undefined) return NaN
  const n = Number(value)
  return priceDecimals ? Math.round(n * 100) : Math.round(n) * 100
}

export function centsToInput(cents) {
  return cents == null ? '' : (cents / 100).toFixed(priceDecimals)
}


// Date -> value for <input type="datetime-local"> in the user's time zone.
export function toLocalInput(date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
}

// Time left, short: "2d 5h left", "3h 20m left", "12m left" (no ticking seconds).
export function formatCountdown(ms) {
  if (ms <= 0) return 'Closed'
  const mins = Math.floor(ms / 60000)
  const d = Math.floor(mins / 1440)
  const h = Math.floor((mins % 1440) / 60)
  const m = mins % 60
  if (d) return h ? `${d}d ${h}h left` : `${d}d left`
  if (h) return m ? `${h}h ${m}m left` : `${h}h left`
  return m ? `${m}m left` : 'Under a minute left'
}

// A nearby time in words: "today at 6:00 PM", "tomorrow at …", "yesterday at …",
// "Friday at …" (within a week), otherwise "Dec 24 at …" (with the year if it isn't this year).
export function formatWhen(date, now = new Date()) {
  const time = date.toLocaleTimeString(undefined, { timeStyle: 'short' })
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const days = Math.round((startOfDay(date) - startOfDay(now)) / 86400000)
  if (days === 0) return `today at ${time}`
  if (days === 1) return `tomorrow at ${time}`
  if (days === -1) return `yesterday at ${time}`
  if (Math.abs(days) < 7) return `${date.toLocaleDateString(undefined, { weekday: 'long' })} at ${time}`
  const sameYear = date.getFullYear() === now.getFullYear()
  const day = date.toLocaleDateString(undefined, sameYear ? { month: 'short', day: 'numeric' } : { dateStyle: 'medium' })
  return `${day} at ${time}`
}

// "฿" (or "$", "€" …) for labels next to price boxes.
export const currencySymbol = money.formatToParts(0).find((p) => p.type === 'currency')?.value || CURRENCY
