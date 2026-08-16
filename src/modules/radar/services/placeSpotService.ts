import type { HuntingSpot, PlaceCandidate, SpotArchetype } from '../types/radar'

function archetypeFor(place: PlaceCandidate): SpotArchetype {
  if (place.category === 'historic') return 'ruins'
  if (place.category === 'cave') return 'passage'
  return place.category === 'other' ? 'unknown' : place.category
}

function signalStrengthFor(place: PlaceCandidate): HuntingSpot['signalStrength'] {
  if (place.category === 'nightclub' || place.tags?.['music:genre']?.toLowerCase().includes('techno')) return 5
  if (['music-venue', 'graveyard', 'historic', 'cave'].includes(place.category)) return 4
  if (['bar', 'casino'].includes(place.category)) return 4
  if (place.category === 'restaurant') return 3
  return 2
}

function flavorTextFor(place: PlaceCandidate): string {
  const flavorText: Record<PlaceCandidate['category'], string> = {
    nightclub: 'High-density nocturnal movement, heavy bass, and irregular closing hours make this a prime concealment site.',
    'music-venue': 'Sustained night activity and high acoustic interference obscure conventional field instruments.',
    bar: 'A late-night gathering point with repeated transient signatures and limited daylight activity.',
    restaurant: 'A public-facing location with enough evening traffic to conceal unusual feeding patterns.',
    casino: 'Windowless interiors, continuous night access, and unreliable time perception raise its signal profile.',
    graveyard: 'Burial ground with persistent low-temperature returns and unusually stable nocturnal silence.',
    historic: 'An old structure whose age, enclosed spaces, and incomplete records warrant observation.',
    cave: 'A subterranean threshold with natural light exclusion and a difficult-to-monitor interior.',
    other: 'A named location manually elevated for Fang Radar field observation.',
  }
  return flavorText[place.category]
}

function mappedTypeFor(place: PlaceCandidate): string {
  const tags = place.tags
  if (tags?.historic) return tags.historic.replaceAll('_', ' ')
  if (tags?.natural === 'cave_entrance') return 'cave entrance'
  if (tags?.landuse === 'cemetery') return 'cemetery'
  if (tags?.club === 'nightclub') return 'nightclub'
  if (tags?.amenity) return tags.amenity.replaceAll('_', ' ')
  if (tags?.club) return tags.club.replaceAll('_', ' ')
  if (tags?.leisure === 'dance') return 'dance venue'
  return place.category.replace('-', ' ')
}

function mappedDescriptionFor(place: PlaceCandidate): string {
  const mappedType = mappedTypeFor(place)
  const article = /^[aeiou]/i.test(mappedType) ? 'an' : 'a'
  const address = place.address ? ` at ${place.address.split(',').slice(0, 3).join(',')}` : ''
  const nightclubFact = mappedType === 'nightclub'
    ? `The current OpenStreetMap record identifies ${place.name} as a real nightclub${address}.`
    : `The current OpenStreetMap record identifies ${place.name} as ${article} ${mappedType}${address}.`
  return `${nightclubFact} This describes the mapped venue type, not whether it is open tonight.`
}

function mappedFactsFor(place: PlaceCandidate): string[] {
  const tags = place.tags ?? {}
  const facts = [`Mapped type: ${mappedTypeFor(place)}`]
  if (place.address) facts.push(`Mapped address: ${place.address}`)
  if (tags['music:genre']) facts.push(`Mapped music genre: ${tags['music:genre']}`)
  if (tags.location) facts.push(`Mapped location: ${tags.location.replaceAll('_', ' ')}`)
  if (tags.opening_hours) facts.push(`Mapped opening hours: ${tags.opening_hours}`)
  if (tags.description) facts.push(`Map description: ${tags.description}`)
  if (tags.operator) facts.push(`Mapped operator: ${tags.operator}`)
  if (tags.website) facts.push(`Website in map data: ${tags.website}`)
  if (tags.wikipedia) facts.push(`Wikipedia entry: ${tags.wikipedia}`)
  if (facts.length < 3) facts.push(`OpenStreetMap reference: ${place.sourceReference ?? place.id}`)
  return facts.slice(0, 6)
}

export function placeCandidateToSpot(
  place: PlaceCandidate,
  cityId: string,
  source: HuntingSpot['source'],
): HuntingSpot {
  return {
    id: source === 'place' ? `saved-${place.id}` : `scan-${place.id}`,
    cityId,
    name: place.name,
    archetype: archetypeFor(place),
    location: place.location,
    signalStrength: signalStrengthFor(place),
    status: 'unverified',
    description: mappedDescriptionFor(place),
    evidence: mappedFactsFor(place),
    flavorText: flavorTextFor(place),
    lastDetected: source === 'place' ? 'OpenStreetMap · saved place' : 'OpenStreetMap · current scan',
    source,
    sourceReference: place.sourceReference ?? place.id,
    notes: place.address,
  }
}
