import type { GeoPoint, Trail } from '../types/radar'

const earthRadiusMeters = 6_371_000
const averageWalkingMetersPerSecond = 1.28

function toRadians(value: number): number {
  return (value * Math.PI) / 180
}

function distanceBetween(origin: GeoPoint, destination: GeoPoint): number {
  const latitudeDelta = toRadians(destination.latitude - origin.latitude)
  const longitudeDelta = toRadians(destination.longitude - origin.longitude)
  const originLatitude = toRadians(origin.latitude)
  const destinationLatitude = toRadians(destination.latitude)

  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(originLatitude) * Math.cos(destinationLatitude) * Math.sin(longitudeDelta / 2) ** 2

  return earthRadiusMeters * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
}

function createCurvedPath(origin: GeoPoint, destination: GeoPoint): GeoPoint[] {
  const longitudeDelta = destination.longitude - origin.longitude
  const latitudeDelta = destination.latitude - origin.latitude
  const curveStrength = Math.min(0.0035, Math.hypot(longitudeDelta, latitudeDelta) * 0.16)
  const length = Math.hypot(longitudeDelta, latitudeDelta) || 1
  const controlPoint: GeoPoint = {
    latitude: (origin.latitude + destination.latitude) / 2 + (longitudeDelta / length) * curveStrength,
    longitude: (origin.longitude + destination.longitude) / 2 - (latitudeDelta / length) * curveStrength,
  }

  return Array.from({ length: 34 }, (_, index) => {
    const progress = index / 33
    const inverse = 1 - progress
    return {
      latitude:
        inverse ** 2 * origin.latitude +
        2 * inverse * progress * controlPoint.latitude +
        progress ** 2 * destination.latitude,
      longitude:
        inverse ** 2 * origin.longitude +
        2 * inverse * progress * controlPoint.longitude +
        progress ** 2 * destination.longitude,
    }
  })
}

export function buildTrail(
  spotId: string,
  origin: GeoPoint,
  destination: GeoPoint,
  originKind: Trail['originKind'],
): Trail {
  const directDistance = distanceBetween(origin, destination)
  const estimatedDistance = Math.round(directDistance * 1.18)

  return {
    spotId,
    origin,
    destination,
    path: createCurvedPath(origin, destination),
    distanceMeters: estimatedDistance,
    durationSeconds: Math.round(estimatedDistance / averageWalkingMetersPerSecond),
    originKind,
  }
}

export function fallbackHunterLocation(cityCenter: GeoPoint): GeoPoint {
  return {
    latitude: cityCenter.latitude - 0.011,
    longitude: cityCenter.longitude - 0.014,
  }
}
