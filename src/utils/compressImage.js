/**
 * يضغط صور الأصناف قبل الرفع لتخفيف حجم الموقع.
 */
export async function compressImageFile(
  file,
  { maxWidth = 1200, maxHeight = 1200, quality = 0.82, mimeType = 'image/jpeg' } = {}
) {
  if (!file?.type?.startsWith('image/')) return file
  if (file.size <= 180 * 1024) return file

  let bitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    return file
  }

  let width = bitmap.width
  let height = bitmap.height
  const scale = Math.min(1, maxWidth / width, maxHeight / height)
  width = Math.max(1, Math.round(width * scale))
  height = Math.max(1, Math.round(height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    bitmap.close?.()
    return file
  }

  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close?.()

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error('تعذر ضغط الصورة'))),
      mimeType,
      quality
    )
  })

  const baseName = (file.name || 'item').replace(/\.[^.]+$/, '')
  return new File([blob], `${baseName}.jpg`, {
    type: mimeType,
    lastModified: Date.now(),
  })
}

export function formatFileSize(bytes) {
  if (!bytes) return '0 KB'
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
