import { runtimeConfig } from '@/config/runtimeConfig'

import type { City, GeoPoint, PlaceCandidate, PlaceCategory } from '../types/radar'

export interface PlaceSearchRequest {
  query: string
  city: City
}

export interface NearbyScanRequest {
  center: GeoPoint
  city: City
  radiusMeters: number
}

export interface RadarGateway {
  searchPlaces(request: PlaceSearchRequest, signal?: AbortSignal): Promise<PlaceCandidate[]>
  scanNearby(request: NearbyScanRequest, signal?: AbortSignal): Promise<PlaceCandidate[]>
}

interface NominatimResult {
  place_id: number
  osm_id?: number
  osm_type?: string
  lat: string
  lon: string
  display_name: string
  name?: string
  category?: string
  type?: string
  addresstype?: string
}

interface OverpassElement {
  id: number
  type: 'node' | 'way' | 'relation'
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

const nominatimEndpoint = 'https://nominatim.openstreetmap.org/search'
const overpassEndpoints = [
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
] as const
const searchCache = new Map<string, PlaceCandidate[]>()
let lastNominatimRequestAt = 0

function candidateCategory(category?: string, type?: string, tags?: Record<string, string>): PlaceCategory {
  const amenity = tags?.amenity ?? type
  const historic = tags?.historic
  if (
    amenity === 'nightclub' ||
    tags?.club === 'nightclub'
  ) return 'nightclub'
  if (
    amenity === 'music_venue' ||
    amenity === 'events_venue' ||
    tags?.leisure === 'dance' ||
    /techno|electronic/i.test(tags?.['music:genre'] ?? '')
  ) return 'music-venue'
  if (amenity === 'bar' || amenity === 'pub') return 'bar'
  if (amenity === 'restaurant' || amenity === 'cafe') return 'restaurant'
  if (amenity === 'casino') return 'casino'
  if (amenity === 'grave_yard' || tags?.landuse === 'cemetery') return 'graveyard'
  if (historic) return 'historic'
  if (tags?.natural === 'cave_entrance') return 'cave'
  if (category === 'amenity' && type === 'nightclub') return 'nightclub'
  return 'other'
}

function wait(milliseconds: number, signal?: AbortSignal): Promise<void> {
  if (milliseconds <= 0) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(resolve, milliseconds)
    signal?.addEventListener(
      'abort',
      () => {
        window.clearTimeout(timer)
        reject(new DOMException('Aborted', 'AbortError'))
      },
      { once: true },
    )
  })
}

function overpassQuery(center: GeoPoint, radiusMeters: number): string {
  const latitudeDelta = radiusMeters / 111_320
  const longitudeScale = Math.max(0.15, Math.cos((center.latitude * Math.PI) / 180))
  const longitudeDelta = radiusMeters / (111_320 * longitudeScale)
  const bounds = [
    center.latitude - latitudeDelta,
    center.longitude - longitudeDelta,
    center.latitude + latitudeDelta,
    center.longitude + longitudeDelta,
  ].map((coordinate) => coordinate.toFixed(6)).join(',')
  return `[out:json][timeout:12];
(
  nwr(${bounds})["amenity"~"^(nightclub|music_venue)$"];
  nwr(${bounds})["club"="nightclub"];
  nwr(${bounds})["leisure"="dance"];
  nwr(${bounds})["music:genre"~"techno|electronic",i];
  nwr(${bounds})["location"="underground"]["amenity"~"^(nightclub|music_venue|events_venue)$"];
  nwr(${bounds})["historic"~"^(castle|ruins|tomb|monastery|fort|gallows)$"];
  nwr(${bounds})["amenity"="grave_yard"];
  nwr(${bounds})["landuse"="cemetery"];
  nwr(${bounds})["natural"="cave_entrance"];
);
out center tags qt 60;`
}

class DirectRadarGateway implements RadarGateway {
  async searchPlaces(request: PlaceSearchRequest, signal?: AbortSignal): Promise<PlaceCandidate[]> {
    const cacheKey = `${request.city.id}:${request.query.trim().toLocaleLowerCase()}`
    const cachedResults = searchCache.get(cacheKey)
    if (cachedResults) return cachedResults

    const throttleDelay = Math.max(0, 1_050 - (Date.now() - lastNominatimRequestAt))
    await wait(throttleDelay, signal)
    lastNominatimRequestAt = Date.now()

    const parameters = new URLSearchParams({
      q: `${request.query.trim()}, ${request.city.name}, ${request.city.country}`,
      format: 'jsonv2',
      limit: '8',
      addressdetails: '1',
      'accept-language': document.documentElement.lang || 'en',
    })
    const response = await fetch(`${nominatimEndpoint}?${parameters}`, {
      signal,
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) throw new Error(`Place search failed with ${response.status}`)

    const payload = (await response.json()) as NominatimResult[]
    const results = payload.map((place) => ({
      id: `nominatim-${place.place_id}`,
      name: place.name || place.display_name.split(',')[0] || 'Unnamed place',
      category: candidateCategory(place.category, place.type),
      location: { latitude: Number(place.lat), longitude: Number(place.lon) },
      address: place.display_name,
      source: 'nominatim' as const,
      sourceReference: place.osm_id ? `${place.osm_type ?? 'osm'}:${place.osm_id}` : undefined,
    }))
    searchCache.set(cacheKey, results)
    return results
  }

  async scanNearby(request: NearbyScanRequest, signal?: AbortSignal): Promise<PlaceCandidate[]> {
    const query = overpassQuery(request.center, request.radiusMeters)
    let payload: { elements?: OverpassElement[] } | undefined
    let lastError: unknown

    for (const endpoint of overpassEndpoints) {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
      const attemptController = new AbortController()
      const forwardAbort = () => attemptController.abort()
      const timeout = window.setTimeout(() => attemptController.abort(), 18_000)
      signal?.addEventListener('abort', forwardAbort, { once: true })

      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          signal: attemptController.signal,
          headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
          body: new URLSearchParams({ data: query }),
        })
        if (!response.ok) throw new Error(`Nearby scan failed with ${response.status}`)
        payload = (await response.json()) as { elements?: OverpassElement[] }
        break
      } catch (error) {
        if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
        lastError = error
      } finally {
        window.clearTimeout(timeout)
        signal?.removeEventListener('abort', forwardAbort)
      }
    }

    if (!payload) throw lastError instanceof Error ? lastError : new Error('Nearby scan failed')
    return (payload.elements ?? [])
      .map((element): PlaceCandidate | null => {
        const latitude = element.lat ?? element.center?.lat
        const longitude = element.lon ?? element.center?.lon
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null
        const tags = element.tags ?? {}
        const category = candidateCategory(undefined, undefined, tags)
        const fallbackName = category === 'nightclub' ? 'Unmarked Nightclub' : `Unnamed ${category.replace('-', ' ')}`
        return {
          id: `overpass-${element.type}-${element.id}`,
          name: tags.name ?? tags['name:en'] ?? fallbackName,
          category,
          location: { latitude: latitude as number, longitude: longitude as number },
          address: [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ') || undefined,
          source: 'overpass',
          sourceReference: `${element.type}:${element.id}`,
          tags,
        }
      })
      .filter((candidate): candidate is PlaceCandidate => candidate !== null)
      .filter((candidate, index, candidates) => candidates.findIndex((item) => item.id === candidate.id) === index)
      .slice(0, 40)
  }
}

class BackendRadarGateway implements RadarGateway {
  constructor(private readonly baseUrl: string) {}

  async searchPlaces(request: PlaceSearchRequest, signal?: AbortSignal): Promise<PlaceCandidate[]> {
    const parameters = new URLSearchParams({
      query: request.query,
      cityId: request.city.id,
      latitude: String(request.city.location.latitude),
      longitude: String(request.city.location.longitude),
    })
    return this.request<PlaceCandidate[]>(`/v1/places/search?${parameters}`, { signal })
  }

  async scanNearby(request: NearbyScanRequest, signal?: AbortSignal): Promise<PlaceCandidate[]> {
    return this.request<PlaceCandidate[]>('/v1/radar/scans', {
      method: 'POST',
      signal,
      body: JSON.stringify(request),
    })
  }

  private async request<Response>(path: string, init: RequestInit): Promise<Response> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...init.headers },
    })
    if (!response.ok) throw new Error(`Radar API failed with ${response.status}`)
    return response.json() as Promise<Response>
  }
}

export const radarGateway: RadarGateway = runtimeConfig.radarApiBaseUrl
  ? new BackendRadarGateway(runtimeConfig.radarApiBaseUrl)
  : new DirectRadarGateway()
