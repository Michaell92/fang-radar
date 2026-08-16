export interface GeoPoint {
  latitude: number
  longitude: number
}

export interface MapViewport {
  center: GeoPoint
  zoom: number
}

export interface City {
  id: string
  name: string
  country: string
  countryCode: string
  region?: string
  location: GeoPoint
  timezone?: string
}

export type SpotArchetype =
  | 'crypt'
  | 'graveyard'
  | 'ruins'
  | 'bell-tower'
  | 'castle'
  | 'passage'
  | 'chapel'
  | 'archive'
  | 'nightclub'
  | 'music-venue'
  | 'bar'
  | 'restaurant'
  | 'casino'
  | 'unknown'

export type SpotStatus = 'active' | 'fading' | 'unverified'

export interface HuntingSpot {
  id: string
  cityId: string
  name: string
  archetype: SpotArchetype
  location: GeoPoint
  signalStrength: 1 | 2 | 3 | 4 | 5
  status: SpotStatus
  description: string
  evidence: string[]
  flavorText?: string
  lastDetected: string
  source: 'radar' | 'map' | 'hunter' | 'place'
  sourceReference?: string
  notes?: string
}

export type PlaceCategory =
  | 'nightclub'
  | 'music-venue'
  | 'bar'
  | 'restaurant'
  | 'casino'
  | 'graveyard'
  | 'historic'
  | 'cave'
  | 'other'

export interface PlaceCandidate {
  id: string
  name: string
  category: PlaceCategory
  location: GeoPoint
  address?: string
  source: 'nominatim' | 'overpass' | 'backend'
  sourceReference?: string
  tags?: Record<string, string>
}

export interface Trail {
  spotId: string
  origin: GeoPoint
  destination: GeoPoint
  path: GeoPoint[]
  distanceMeters: number
  durationSeconds: number
  originKind: 'rendezvous' | 'live'
}

export interface PendingSpot {
  location: GeoPoint
  name: string
  notes: string
  signalStrength: 1 | 2 | 3 | 4 | 5
}

export type LocationState = 'idle' | 'requesting' | 'live' | 'fallback' | 'denied'

export interface OpenMeteoLocation {
  id: number
  name: string
  latitude: number
  longitude: number
  country_code: string
  country?: string
  admin1?: string
  timezone?: string
}
