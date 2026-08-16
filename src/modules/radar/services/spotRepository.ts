import type { City, HuntingSpot } from '../types/radar'

const storageKey = 'fang-radar:user-spots:v1'
const lastCityStorageKey = 'fang-radar:last-city:v1'

interface StoredSpots {
  version: 1
  spots: HuntingSpot[]
}

export function loadUserSpots(): HuntingSpot[] {
  try {
    const storedValue = window.localStorage.getItem(storageKey)
    if (!storedValue) return []

    const parsedValue = JSON.parse(storedValue) as StoredSpots
    if (parsedValue.version !== 1 || !Array.isArray(parsedValue.spots)) return []
    return parsedValue.spots
  } catch {
    return []
  }
}

export function saveUserSpots(spots: HuntingSpot[]): void {
  const payload: StoredSpots = { version: 1, spots }
  window.localStorage.setItem(storageKey, JSON.stringify(payload))
}

export function loadLastCity(): City | null {
  try {
    const storedValue = window.localStorage.getItem(lastCityStorageKey)
    if (!storedValue) return null
    const city = JSON.parse(storedValue) as City
    if (!city.id || !city.name || !Number.isFinite(city.location?.latitude) || !Number.isFinite(city.location?.longitude)) {
      return null
    }
    return city
  } catch {
    return null
  }
}

export function saveLastCity(city: City): void {
  window.localStorage.setItem(lastCityStorageKey, JSON.stringify(city))
}
