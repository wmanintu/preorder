/**
 * Crops an image file to a centered square and shrinks it to `size` px,
 * returning a small JPEG data URL (roughly 20-40 KB at 256 px).
 * Small enough to store in the user's Firestore document, so no Firebase
 * Storage (which needs the paid plan) is required.
 */
export async function resizeToSquareDataUrl(file, size = 256, quality = 0.85) {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.')
  if (file.size > 20 * 1024 * 1024) throw new Error('That image is too large (max 20 MB).')

  let bitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error("This browser can't read that image. Try a JPEG or PNG.")
  }

  const side = Math.min(bitmap.width, bitmap.height)
  const sx = (bitmap.width - side) / 2
  const sy = (bitmap.height - side) / 2

  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#ffffff' // transparent PNGs get a white background
  ctx.fillRect(0, 0, size, size)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size)
  bitmap.close?.()

  return canvas.toDataURL('image/jpeg', quality)
}
