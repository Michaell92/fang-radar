import type { HuntingSpot, SpotArchetype, SpotStatus } from '../types/radar'

interface SignalTemplate {
  name: string
  archetype: SpotArchetype
  signalStrength: HuntingSpot['signalStrength']
  status: SpotStatus
  radiusKilometers: number
  bearingOffset: number
  description: string
  evidence: string[]
}

export const signalTemplates: readonly SignalTemplate[] = [
  {
    name: 'The Velvet Crypt',
    archetype: 'crypt',
    signalStrength: 5,
    status: 'active',
    radiusKilometers: 1.25,
    bearingOffset: 18,
    description: 'A dense nocturnal signature pulses beneath the street line. The signal predates every structure visible on the current chart.',
    evidence: ['Subterranean echo', 'Thermal void', 'Three witness marks'],
  },
  {
    name: 'Ashen Gate',
    archetype: 'ruins',
    signalStrength: 4,
    status: 'fading',
    radiusKilometers: 2.4,
    bearingOffset: 64,
    description: 'Residual movement circles a ruined threshold after dusk. Nothing crosses the gate twice in the same direction.',
    evidence: ['Repeated footfall', 'Iron residue', 'Broken ward'],
  },
  {
    name: 'Nocturne Archive',
    archetype: 'archive',
    signalStrength: 3,
    status: 'unverified',
    radiusKilometers: 1.8,
    bearingOffset: 117,
    description: 'Records vanish from the catalogue at sunset and reappear before first light with fresh annotations in an unknown hand.',
    evidence: ['Altered records', 'Wax trace', 'Uncatalogued key'],
  },
  {
    name: 'The Black Bell',
    archetype: 'bell-tower',
    signalStrength: 4,
    status: 'active',
    radiusKilometers: 3.1,
    bearingOffset: 169,
    description: 'A bell registers on acoustic instruments at 03:13, though no audible sound has been reported at street level.',
    evidence: ['Infrasound spike', 'Avian silence', 'Clock drift'],
  },
  {
    name: 'Hollow Crown',
    archetype: 'castle',
    signalStrength: 5,
    status: 'active',
    radiusKilometers: 3.7,
    bearingOffset: 218,
    description: 'The strongest return in the district. Satellite light falls around the site but never appears to settle within it.',
    evidence: ['Light occlusion', 'Cold perimeter', 'Ancient seal'],
  },
  {
    name: 'Veiled Passage',
    archetype: 'passage',
    signalStrength: 2,
    status: 'fading',
    radiusKilometers: 2.85,
    bearingOffset: 264,
    description: 'A narrow transit signal moves below the mapped roads. Its direction changes whenever the moon is obscured.',
    evidence: ['Underground motion', 'Map discrepancy', 'Silver reaction'],
  },
  {
    name: 'Chapel of Red Glass',
    archetype: 'chapel',
    signalStrength: 3,
    status: 'unverified',
    radiusKilometers: 1.55,
    bearingOffset: 309,
    description: 'The western panes cast a crimson reflection before sunrise, independent of weather or season.',
    evidence: ['Anomalous refraction', 'Salt disturbance', 'Missing inscription'],
  },
  {
    name: 'Mourning Garden',
    archetype: 'graveyard',
    signalStrength: 4,
    status: 'active',
    radiusKilometers: 3.35,
    bearingOffset: 343,
    description: 'A perimeter of dead radio space surrounds the oldest plot. Fresh soil appears without corresponding records.',
    evidence: ['Radio silence', 'Disturbed earth', 'Night bloom'],
  },
]
