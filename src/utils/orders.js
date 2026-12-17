// Money for an order is always worked out here, from the quantities in the order and the
// menu's current prices. A browser can't be trusted to send its own total (or the prices it
// paid), so nothing like that is stored or read: the rules only check the quantities.

/** [itemId, quantity] pairs for items still on the menu (removed items don't count). */
export function orderLines(order, itemById) {
  return Object.entries(order?.lines || {}).filter(([id, n]) => itemById[id] && n > 0)
}

/** What the person owes, in cents, at the menu's current prices. */
export function orderTotal(order, itemById) {
  return orderLines(order, itemById).reduce((sum, [id, n]) => sum + n * itemById[id].priceCents, 0)
}

/** How many things are in the order (no prices needed). */
export function orderItemCount(order) {
  return Object.values(order?.lines || {}).reduce((sum, n) => sum + n, 0)
}

/** itemId -> item, from a list of items. */
export function indexItems(items) {
  return Object.fromEntries(items.map((it) => [it.id, it]))
}
