function cleanBaseUrl(value: string | undefined): string | null {
  const trimmedValue = value?.trim()
  if (!trimmedValue) return null
  return trimmedValue.replace(/\/$/, '')
}

export const runtimeConfig = Object.freeze({
  radarApiBaseUrl: cleanBaseUrl(import.meta.env.VITE_RADAR_API_BASE_URL),
})
