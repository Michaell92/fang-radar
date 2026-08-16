import { signalTemplates } from '../data/signalTemplates'
import type { City, GeoPoint, HuntingSpot } from '../types/radar'

function hashString(value: string): number {
  return Array.from(value).reduce((hash, character) => (hash * 31 + character.charCodeAt(0)) >>> 0, 2166136261)
}

function projectFrom(center: GeoPoint, distanceKilometers: number, bearingDegrees: number): GeoPoint {
  const bearingRadians = (bearingDegrees * Math.PI) / 180
  const latitudeOffset = (distanceKilometers / 111.32) * Math.cos(bearingRadians)
  const longitudeScale = Math.max(0.2, Math.cos((center.latitude * Math.PI) / 180))
  const longitudeOffset = (distanceKilometers / (111.32 * longitudeScale)) * Math.sin(bearingRadians)

  return {
    latitude: center.latitude + latitudeOffset,
    longitude: center.longitude + longitudeOffset,
  }
}

export function generateRadarSpots(city: City): HuntingSpot[] {
  const cityHash = hashString(city.id)
  const rotation = cityHash % 360
  const radiusVariation = ((cityHash % 19) - 9) / 50

  return signalTemplates.map((template, index) => ({
    id: `${city.id}-signal-${index}`,
    cityId: city.id,
    name: template.name,
    archetype: template.archetype,
    location: projectFrom(
      city.location,
      template.radiusKilometers + radiusVariation,
      template.bearingOffset + rotation,
    ),
    signalStrength: template.signalStrength,
    status: template.status,
    description: template.description,
    evidence: template.evidence,
    lastDetected: index % 3 === 0 ? 'moments ago' : `${11 + index * 7} min ago`,
    source: 'radar',
  }))
}
