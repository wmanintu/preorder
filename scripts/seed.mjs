// Mock friends, menus, orders and templates.
//   npm.cmd run seed               add them to the LOCAL emulators (they must be running)
//   npm.cmd run seed:remove        take them out again
//   npm.cmd run seed:live          add the public menus to the REAL database
//   npm.cmd run seed:live:remove   take them out again
//
// Without --live it only talks to 127.0.0.1. With --live it uses your `firebase login`, and
// adds names and public menus only: no login accounts, private menus or templates.
// On GitHub (the "Mock data" action) it uses the FIREBASE_SERVICE_ACCOUNT key instead of a login.
// Run it again any time: mock menus go back to how they started. Two are open for a few hours to a
// day, the rest are closed, as past orders.
// Everything it makes has an id starting with "mock-", and it refuses to write or delete anything else.
import { execSync } from 'node:child_process'
import { createSign } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const LIVE = process.argv.includes('--live')
const REMOVE = process.argv.includes('--remove')

const PROJECT = JSON.parse(readFileSync(new URL('../.firebaserc', import.meta.url), 'utf8')).projects.default
const AUTH = `http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/${PROJECT}`
const DB = `projects/${PROJECT}/databases/(default)/documents`
const PASSWORD = 'emu-test-7391' // emulator-only, see README

const MIN = 60_000
const HOUR = 60 * MIN
const DAY = 24 * HOUR
const now = Date.now()
const at = (offset) => new Date(now + offset)

async function localRequest(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`${url}\n${JSON.stringify(data.error ?? data)}`)
  return data
}

// A short-lived Google access token for a service account key (used on GitHub).
async function serviceAccountToken(key) {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const iat = Math.floor(Date.now() / 1000)
  const claims = { iss: key.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat, exp: iat + 600 }
  const unsigned = `${part({ alg: 'RS256', typ: 'JWT' })}.${part(claims)}`
  const assertion = `${unsigned}.${createSign('RSA-SHA256').update(unsigned).sign(key.private_key, 'base64url')}`
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`Google refused the service account key: ${data.error_description ?? data.error}`)
  return data.access_token
}

// Requests to Firestore: the emulator, or the real database through the Firebase CLI's login
// (or a service account key).
let liveClient = null
let liveToken = null
async function firestore(method, path, body) {
  if (!LIVE) return localRequest(method, `http://127.0.0.1:8080/v1/${path}`, body)
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    liveToken ??= await serviceAccountToken(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT))
    const res = await fetch(`https://firestore.googleapis.com/v1/${path}`, {
      method,
      headers: { Authorization: `Bearer ${liveToken}`, 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(`Firestore said ${res.status}: ${data.error?.message ?? 'unknown error'}`)
    return data
  }
  if (!liveClient) {
    const require = createRequire(import.meta.url)
    const cli = join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'firebase-tools', 'lib')
    const account = require(join(cli, 'auth.js')).getGlobalDefaultAccount()
    if (!account) throw new Error('Not signed in to Firebase. Run: firebase.cmd login')
    await require(join(cli, 'requireAuth.js')).requireAuth({ project: PROJECT, ...account }, true)
    const { Client } = require(join(cli, 'apiv2.js'))
    liveClient = new Client({ urlPrefix: 'https://firestore.googleapis.com', apiVersion: 'v1', auth: true })
  }
  return (await liveClient.request({ method, path: `/${path}`, body })).body
}

// Everything goes through here, in one all-or-nothing write.
async function commit(writes) {
  for (const w of writes) {
    const [, id] = (w.delete ?? w.update.name).slice(DB.length + 1).split('/')
    const reusedAccount = !LIVE && w.update && w.updateMask // a local test account's own name
    if (!id.startsWith('mock-') && !reusedAccount) throw new Error(`Refusing to touch ${id}: not mock data`)
  }
  if (writes.length) await firestore('POST', `${DB}:commit`, { writes })
}

// ---------- Mock data ----------

const people = {
  test: ['Test Friend', 'tester@example.test'],
  bee: ['Bee', 'friend2@example.test'],
  nok: ['Nok', 'nok@example.test'],
  ploy: ['Ploy', 'ploy@example.test'],
  krit: ['Krit', 'krit@example.test'],
  mint: ['Mint', 'mint@example.test'],
  arm: ['Arm', 'arm@example.test'],
}

// items: [name, price in baht, description, who added it (friends only)]
// orders: person: [[quantity per item, in order], note, paid]
// closes in the future = the menu is open
const menus = [
  {
    id: 'mock-boba', owner: 'bee', title: 'Afternoon Boba',
    description: 'Picking these up on my way back.',
    created: -2 * HOUR, closes: 6 * HOUR,
    items: [
      ['Brown Sugar Milk Tea', 65, 'Less sweet is fine, add a note'],
      ['Taro Milk Tea', 60, ''],
      ['Lychee Green Tea', 55, ''],
      ['Extra Pearls', 15, ''],
    ],
    orders: {
      nok: [[1, 0, 0, 1], '50% sweet', false],
      mint: [[0, 0, 2, 0], '', false],
    },
  },
  {
    id: 'mock-lunch', owner: 'test', title: 'Office Lunch ข้าวเที่ยง',
    description: 'From the shop by the station. ปิดรับออเดอร์ก่อนเที่ยงนะ',
    created: -3 * HOUR, closes: 1 * DAY,
    items: [
      ['ก๋วยเตี๋ยวเรือ', 58, 'หมูหรือเนื้อ เลือกได้'],
      ['Khao Man Gai', 60, 'Poached chicken, ginger rice'],
      ['Pad See Ew', 70, 'Wide noodles, egg, Chinese broccoli'],
      ['Papaya Salad with Salted Crab', 65, ''],
      ['Crispy Pork Belly on Rice', 80, ''],
      ['Thai Iced Tea', 40, ''],
    ],
    orders: {
      test: [[0, 0, 1, 0, 0, 0], '', false],
      bee: [[0, 2, 0, 0, 0, 1], 'no cilantro', true],
      krit: [[1, 0, 0, 0, 1, 0], '', false],
    },
  },
  {
    id: 'mock-friday-thai', owner: 'test', title: 'Friday Thai Lunch',
    description: 'Lunch for the group. Tell me how spicy in the note!',
    created: -7 * DAY - 5 * HOUR, closes: -7 * DAY,
    items: [
      ['Khao Soi', 90, 'Northern curry noodles with chicken'],
      ['Pad Kra Pao', 75, 'Basil pork, rice and a fried egg'],
      ['Som Tam', 60, 'Green papaya salad'],
      ['Mango Sticky Rice', 85, ''],
      ['Thai Iced Tea', 40, '', 'nok'],
    ],
    orders: {
      bee: [[2, 0, 1, 0, 1], 'less spicy please', true],
      nok: [[0, 1, 1, 1, 2], '', false],
      ploy: [[1, 0, 0, 1, 1], 'no cilantro', true],
      krit: [[0, 2, 0, 0, 1], 'extra fried egg', false],
      arm: [[1, 1, 0, 0, 0], '', false],
    },
  },
  {
    id: 'mock-coffee', owner: 'bee', title: 'Morning Coffee Run',
    description: 'Going to the cafe downstairs.',
    created: -1 * DAY - 2 * HOUR, closes: -1 * DAY,
    items: [
      ['Iced Americano', 65, ''],
      ['Iced Latte', 75, 'Oat milk is fine, just add a note'],
      ['Matcha Latte', 85, ''],
      ['Butter Croissant', 70, ''],
    ],
    orders: {
      test: [[1, 0, 0, 1], '', false],
      mint: [[0, 1, 0, 0], 'oat milk', false],
      krit: [[2, 0, 0, 0], 'no sugar', true],
    },
  },
  {
    id: 'mock-bakes', owner: 'mint', title: "Mint's Weekend Bakes",
    description: 'Fresh from my oven. I bake once there are enough orders.',
    created: -4 * DAY, closes: -2 * DAY,
    items: [
      ['Banana Bread', 180, 'One loaf'],
      ['Chocolate Chip Cookies', 120, 'Box of 6'],
      ['Lemon Tart', 95, 'One slice'],
    ],
    orders: {
      nok: [[1, 1, 0], '', false],
      ploy: [[0, 2, 1], 'no nuts, I am allergic', false],
    },
  },
  {
    id: 'mock-bbq', owner: 'krit', title: 'Saturday BBQ Set',
    description: 'Ordering meat and seafood for the grill.',
    created: -8 * DAY, closes: -6 * DAY, friendsCanAddItems: false,
    items: [
      ['Pork Belly', 220, '500 g'],
      ['Marinated Chicken', 160, '500 g'],
      ['River Prawns', 350, '500 g'],
      ['Vegetable Basket', 90, 'Mushrooms, corn and cabbage'],
    ],
    orders: {
      test: [[1, 1, 0, 1], '', true],
      arm: [[2, 0, 1, 0], 'thick slices', true],
      nok: [[0, 1, 1, 1], '', false],
    },
  },
  {
    id: 'mock-birthday', owner: 'test', title: "Ploy's Birthday Dinner",
    description: "It's a surprise, don't tell Ploy!",
    created: -10 * DAY, closes: -5 * DAY, visibility: 'private', members: ['bee', 'nok', 'mint'],
    items: [
      ['Birthday Cake', 890, 'We split this one'],
      ['Seafood Fried Rice', 150, ''],
      ['Tom Yum Goong', 220, ''],
      ['Crispy Spring Rolls', 95, ''],
    ],
    orders: {
      bee: [[1, 1, 0, 1], '', false],
      nok: [[0, 1, 1, 0], 'no mushrooms', false],
    },
  },
  {
    id: 'mock-noodles', owner: 'test', title: 'Wednesday Noodles',
    description: '', created: -9 * DAY, closes: -8 * DAY,
    items: [
      ['Boat Noodles', 55, 'Beef or pork'],
      ['Wonton Soup', 70, ''],
      ['Fried Wontons', 45, ''],
    ],
    orders: {
      bee: [[2, 0, 1], 'pork', true],
      krit: [[3, 0, 0], 'beef', true],
      mint: [[0, 1, 1], '', true],
    },
  },
  {
    id: 'mock-pizza', owner: 'test', title: 'Movie Night Pizza',
    description: 'Large pizzas to share.', created: -4 * DAY, closes: -3 * DAY,
    items: [
      ['Margherita', 299, ''],
      ['Hawaiian', 329, ''],
      ['Garlic Bread', 89, ''],
      ['Cola', 35, '1.25 L'],
    ],
    orders: {
      bee: [[1, 0, 1, 0], '', true],
      nok: [[0, 1, 0, 1], '', false],
      arm: [[1, 0, 0, 1], 'extra cheese', true],
      ploy: [[0, 0, 2, 0], '', false],
    },
  },
]

const templates = [
  {
    id: 'mock-tpl-thai', owner: 'test', title: 'Thai Lunch Regulars', description: 'Our usual Friday order.',
    items: [['Khao Soi', 90, ''], ['Pad Kra Pao', 75, 'With a fried egg'], ['Som Tam', 60, '']],
  },
  {
    id: 'mock-tpl-snacks', owner: 'test', title: 'Movie Snacks', description: '', visibility: 'private',
    items: [['Popcorn', 60, 'Large'], ['Nachos', 95, ''], ['Cola', 35, '1.25 L']],
  },
]

// ---------- Writing it ----------

// A plain value as Firestore's REST format.
function encode(v) {
  if (v === null) return { nullValue: null }
  if (v instanceof Date) return { timestampValue: v.toISOString() }
  if (Array.isArray(v)) return { arrayValue: { values: v.map(encode) } }
  if (typeof v === 'object') return { mapValue: { fields: encodeFields(v) } }
  if (typeof v === 'boolean') return { booleanValue: v }
  if (typeof v === 'number') return { integerValue: String(v) }
  return { stringValue: v }
}
const encodeFields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, encode(v)]))

const writes = []
const put = (path, data) => writes.push({ update: { name: `${DB}/${path}`, fields: encodeFields(data) } })

// Reuses an account that already has the email, so signing in keeps working.
async function ensureAccount(key, displayName, email) {
  const found = await localRequest('POST', `${AUTH}/accounts:lookup`, { email: [email] })
  if (found.users?.length) return found.users[0].localId
  const localId = `mock-${key}`
  await localRequest('POST', `${AUTH}/accounts`, { localId, email, password: PASSWORD, displayName })
  return localId
}

async function remove() {
  const paths = []
  for (const m of menus) {
    for (const sub of ['items', 'orders', 'members']) {
      const { documents = [] } = await firestore('GET', `${DB}/menus/${m.id}/${sub}`)
      paths.push(...documents.map((d) => d.name))
    }
    paths.push(`${DB}/menus/${m.id}`, `${DB}/menuSecrets/${m.id}`)
  }
  for (const t of templates) paths.push(`${DB}/templates/${t.id}`)
  for (const key of Object.keys(people)) paths.push(`${DB}/users/mock-${key}`)
  await commit(paths.map((path) => ({ delete: path })))
  console.log(`Removed the mock data from ${LIVE ? 'the REAL database' : 'the local emulators'}.`)
}

async function add() {
  const uid = {}
  const addMenus = LIVE ? menus.filter((m) => m.visibility !== 'private') : menus
  const addTemplates = LIVE ? [] : templates
  for (const [key, [name, email]] of Object.entries(people)) {
    uid[key] = LIVE ? `mock-${key}` : await ensureAccount(key, name, email)
    writes.push({
      update: { name: `${DB}/users/${uid[key]}`, fields: encodeFields({ displayName: name, lastSeenAt: at(0) }) },
      updateMask: { fieldPaths: ['displayName', 'lastSeenAt'] }, // keep an uploaded picture
    })
  }

  for (const m of addMenus) {
    const visibility = m.visibility ?? 'public'
    put(`menus/${m.id}`, {
      ownerId: uid[m.owner], title: m.title, description: m.description, visibility,
      status: m.closes > 0 ? 'open' : 'closed', closesAt: at(m.closes),
      friendsCanAddItems: m.friendsCanAddItems ?? true, createdAt: at(m.created), updatedAt: at(m.closes > 0 ? m.created : m.closes),
    })
    m.items.forEach(([name, baht, description, addedBy], position) =>
      put(`menus/${m.id}/items/item${position + 1}`, {
        name, description, priceCents: baht * 100, position,
        ...(addedBy && { addedBy: uid[addedBy], addedAt: at(m.created + 10 * MIN) }),
      }),
    )
    Object.entries(m.orders).forEach(([who, [quantities, note, paid]], i) => {
      const lines = {}
      quantities.forEach((qty, n) => qty && (lines[`item${n + 1}`] = qty))
      put(`menus/${m.id}/orders/${uid[who]}`, {
        lines, ...(note && { note }), displayName: people[who][0], updatedAt: at(m.created + (i + 3) * 5 * MIN), paid,
      })
    })
    if (visibility === 'private') {
      const inviteCode = `${m.id}-invite`
      put(`menuSecrets/${m.id}`, { ownerId: uid[m.owner], inviteCode })
      m.members.forEach((who) =>
        put(`menus/${m.id}/members/${uid[who]}`, { uid: uid[who], inviteCode, joinedAt: at(m.created + 5 * MIN) }),
      )
    }
  }

  for (const t of addTemplates) {
    put(`templates/${t.id}`, {
      ownerId: uid[t.owner], title: t.title, description: t.description, visibility: t.visibility ?? 'public',
      items: t.items.map(([name, baht, description]) => ({ name, description, priceCents: baht * 100 })), createdAt: at(-10 * DAY),
    })
  }

  await commit(writes)
  const orders = addMenus.reduce((sum, m) => sum + Object.keys(m.orders).length, 0)
  console.log(`Added ${Object.keys(people).length} friends, ${addMenus.length} menus, ${orders} orders and ${addTemplates.length} templates to ${LIVE ? 'the REAL database' : 'the local emulators'}.`)
  if (!LIVE) console.log('Sign in as tester@example.test (the password is in the README).')
}

// --live --check: which kind of key GitHub is using, and can it reach the database? Changes nothing.
async function check() {
  const { client_email: account = '' } = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '{}')
  console.log(`Key belongs to github-deploy: ${account.startsWith('github-deploy@') ? 'yes' : 'NO, another account'}`)
  await firestore('GET', `${DB}/menus?pageSize=1`)
  console.log('Database access: yes')
}

;(process.argv.includes('--check') ? check() : REMOVE ? remove() : add()).catch((err) => {
  if (err.cause?.code === 'ECONNREFUSED') console.error('The emulators are not running. Start them first: npm.cmd run emulators')
  else console.error(err.message)
  process.exitCode = 1
})
