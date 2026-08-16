import type { City, OpenMeteoLocation } from '../types/radar'

const geocodingEndpoint = 'https://geocoding-api.open-meteo.com/v1/search'

export const featuredCities: readonly City[] = [
  {
    id: 'featured-prague',
    name: 'Prague',
    country: 'Czechia',
    countryCode: 'CZ',
    region: 'Prague',
    location: { latitude: 50.0755, longitude: 14.4378 },
    timezone: 'Europe/Prague',
  },
  {
    id: 'featured-edinburgh',
    name: 'Edinburgh',
    country: 'United Kingdom',
    countryCode: 'GB',
    region: 'Scotland',
    location: { latitude: 55.9533, longitude: -3.1883 },
    timezone: 'Europe/London',
  },
  {
    id: 'featured-new-orleans',
    name: 'New Orleans',
    country: 'United States',
    countryCode: 'US',
    region: 'Louisiana',
    location: { latitude: 29.9511, longitude: -90.0715 },
    timezone: 'America/Chicago',
  },
  {
    id: 'featured-venice',
    name: 'Venice',
    country: 'Italy',
    countryCode: 'IT',
    region: 'Veneto',
    location: { latitude: 45.4408, longitude: 12.3155 },
    timezone: 'Europe/Rome',
  },
  {
    id: 'featured-tokyo',
    name: 'Tokyo',
    country: 'Japan',
    countryCode: 'JP',
    region: 'Tokyo',
    location: { latitude: 35.6762, longitude: 139.6503 },
    timezone: 'Asia/Tokyo',
  },
  {
    id: 'featured-podgorica',
    name: 'Podgorica',
    country: 'Montenegro',
    countryCode: 'ME',
    location: { latitude: 42.4304, longitude: 19.2594 },
    timezone: 'Europe/Podgorica',
  },
]

function normalizeCity(location: OpenMeteoLocation): City {
  return {
    id: `open-meteo-${location.id}`,
    name: location.name,
    country: location.country ?? location.country_code,
    countryCode: location.country_code,
    region: location.admin1,
    location: {
      latitude: location.latitude,
      longitude: location.longitude,
    },
    timezone: location.timezone,
  }
}

function localMatches(query: string): City[] {
  const normalizedQuery = query.trim().toLocaleLowerCase()
  return featuredCities.filter((city) =>
    `${city.name} ${city.region ?? ''} ${city.country}`.toLocaleLowerCase().includes(normalizedQuery),
  )
}

export async function searchCities(query: string, signal?: AbortSignal): Promise<City[]> {
  const trimmedQuery = query.trim()
  if (trimmedQuery.length < 2) return []

  const fallbackResults = localMatches(trimmedQuery)
  if (trimmedQuery.length < 3) return fallbackResults

  try {
    const parameters = new URLSearchParams({
      name: trimmedQuery,
      count: '6',
      language: document.documentElement.lang || 'en',
      format: 'json',
    })
    const response = await fetch(`${geocodingEndpoint}?${parameters}`, { signal })
    if (!response.ok) throw new Error(`City search failed with ${response.status}`)

    const payload = (await response.json()) as { results?: OpenMeteoLocation[] }
    const remoteResults = (payload.results ?? []).map(normalizeCity)
    const uniqueResults = [...fallbackResults, ...remoteResults].filter(
      (city, index, cities) => cities.findIndex((candidate) => candidate.id === city.id) === index,
    )
    return uniqueResults.slice(0, 6)
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    return fallbackResults
  }
}
