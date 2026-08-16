import { computed, onBeforeUnmount, ref, shallowRef } from 'vue'

import { featuredCities, searchCities } from '../services/citySearchService'
import { placeCandidateToSpot } from '../services/placeSpotService'
import { radarGateway } from '../services/radarGateway'
import { generateRadarSpots } from '../services/spotGenerationService'
import { loadLastCity, loadUserSpots, saveLastCity, saveUserSpots } from '../services/spotRepository'
import { buildTrail, fallbackHunterLocation } from '../services/trailService'
import type {
  City,
  GeoPoint,
  HuntingSpot,
  LocationState,
  PendingSpot,
  PlaceCandidate,
  Trail,
} from '../types/radar'

export function useRadarSession() {
  /* === City & Signal State === */
  const selectedCity = ref<City>(loadLastCity() ?? featuredCities[0])
  const generatedSpots = shallowRef<HuntingSpot[]>(generateRadarSpots(selectedCity.value))
  const savedSpots = shallowRef<HuntingSpot[]>(loadUserSpots())
  const selectedSpotId = ref<string | null>(null)
  const activeTrail = shallowRef<Trail | null>(null)
  const isScanning = ref(false)
  const scanSequence = ref(0)
  let scanTimer: number | undefined

  const visibleSpots = computed(() => [
    ...generatedSpots.value,
    ...savedSpots.value.filter((spot) => spot.cityId === selectedCity.value.id),
  ])
  const selectedSpot = computed(
    () => visibleSpots.value.find((spot) => spot.id === selectedSpotId.value) ?? null,
  )
  const activeSignalCount = computed(
    () => visibleSpots.value.filter((spot) => spot.status === 'active').length,
  )
  const highestSignal = computed(() =>
    visibleSpots.value.reduce((highest, spot) => Math.max(highest, spot.signalStrength), 0),
  )

  /* === Hunter Location === */
  const hunterPosition = shallowRef<GeoPoint>(fallbackHunterLocation(selectedCity.value.location))
  const locationState = ref<LocationState>('fallback')

  function refreshTrail(): void {
    if (!selectedSpot.value) {
      activeTrail.value = null
      return
    }

    activeTrail.value = buildTrail(
      selectedSpot.value.id,
      hunterPosition.value,
      selectedSpot.value.location,
      locationState.value === 'live' ? 'live' : 'rendezvous',
    )
  }

  function locateHunter(showFeedback = true): Promise<boolean> {
    if (!navigator.geolocation) {
      locationState.value = 'fallback'
      if (showFeedback) showToast('Live position unavailable — rendezvous origin retained')
      return Promise.resolve(false)
    }

    locationState.value = 'requesting'
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          hunterPosition.value = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          }
          locationState.value = 'live'
          refreshTrail()
          if (showFeedback) showToast('Live hunter position acquired')
          resolve(true)
        },
        (error) => {
          locationState.value = error.code === error.PERMISSION_DENIED ? 'denied' : 'fallback'
          refreshTrail()
          if (showFeedback) showToast('Using the city rendezvous as your origin')
          resolve(false)
        },
        { enableHighAccuracy: false, timeout: 8_000, maximumAge: 120_000 },
      )
    })
  }

  /* === Map Actions === */
  function pulseScan(): void {
    window.clearTimeout(scanTimer)
    scanSequence.value += 1
    isScanning.value = true
    scanTimer = window.setTimeout(() => {
      isScanning.value = false
    }, 1_900)
  }

  function selectSpot(spotId: string): void {
    selectedSpotId.value = spotId
    refreshTrail()
    pulseScan()
    if (locationState.value !== 'live' && locationState.value !== 'requesting') locateHunter(false)
  }

  function clearSelection(): void {
    selectedSpotId.value = null
    activeTrail.value = null
  }

  function selectCity(city: City): void {
    selectedCity.value = city
    saveLastCity(city)
    generatedSpots.value = generateRadarSpots(city)
    hunterPosition.value = fallbackHunterLocation(city.location)
    locationState.value = 'fallback'
    clearSelection()
    placeResults.value = []
    pulseScan()
    showToast(`${city.name} sector calibrated`)
  }

  /* === Place Search & Nearby Discovery === */
  const placeResults = shallowRef<PlaceCandidate[]>([])
  const isSearchingPlaces = ref(false)
  const isDiscoveringNearby = ref(false)
  let placeSearchController: AbortController | undefined
  let nearbyScanController: AbortController | undefined

  async function searchPlaces(query: string): Promise<void> {
    placeSearchController?.abort()
    const trimmedQuery = query.trim()
    if (trimmedQuery.length < 2) {
      placeResults.value = []
      return
    }

    const controller = new AbortController()
    placeSearchController = controller
    isSearchingPlaces.value = true
    try {
      placeResults.value = await radarGateway.searchPlaces(
        { query: trimmedQuery, city: selectedCity.value },
        controller.signal,
      )
      if (placeResults.value.length === 0) showToast('No matching places found in this sector')
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        placeResults.value = []
        showToast('Place search is temporarily unavailable')
      }
    } finally {
      if (placeSearchController === controller) isSearchingPlaces.value = false
    }
  }

  function markPlace(place: PlaceCandidate): void {
    const newSpot = placeCandidateToSpot(place, selectedCity.value.id, 'place')
    const existingSpot = savedSpots.value.find(
      (spot) => spot.sourceReference === newSpot.sourceReference && spot.cityId === newSpot.cityId,
    )
    if (existingSpot) {
      selectSpot(existingSpot.id)
      showToast(`${existingSpot.name} is already in your ledger`)
      return
    }

    savedSpots.value = [...savedSpots.value, newSpot]
    saveUserSpots(savedSpots.value)
    placeResults.value = []
    selectSpot(newSpot.id)
    showToast(`${newSpot.name} marked as a suspected location`)
  }

  async function rescanNearby(center: GeoPoint, radiusMeters: number): Promise<void> {
    nearbyScanController?.abort()
    const controller = new AbortController()
    nearbyScanController = controller
    isDiscoveringNearby.value = true
    pulseScan()
    const radiusLabel = radiusMeters < 1_000 ? `${radiusMeters} m` : `${(radiusMeters / 1_000).toFixed(1)} km`
    showToast(`Sweeping ${radiusLabel} around the current radar center…`)
    try {
      const candidates = await radarGateway.scanNearby(
        { center, city: selectedCity.value, radiusMeters },
        controller.signal,
      )
      const existingReferences = new Set(
        generatedSpots.value.map((spot) => spot.sourceReference).filter((reference): reference is string => Boolean(reference)),
      )
      const nearbySpots = candidates.map((place) => placeCandidateToSpot(place, selectedCity.value.id, 'map'))
      const newlyDiscoveredCount = nearbySpots.filter(
        (spot) => !spot.sourceReference || !existingReferences.has(spot.sourceReference),
      ).length
      generatedSpots.value = [...nearbySpots, ...generatedSpots.value]
        .filter(
          (spot, index, spots) =>
            spots.findIndex(
              (candidate) =>
                candidate.id === spot.id ||
                (candidate.sourceReference && candidate.sourceReference === spot.sourceReference),
            ) === index,
        )
        .slice(0, 40)
      showToast(
        nearbySpots.length > 0
          ? newlyDiscoveredCount > 0
            ? `${nearbySpots.length} mapped sites found · ${newlyDiscoveredCount} new`
            : `Scan complete · ${nearbySpots.length} mapped sites already shown`
          : 'Immediate proximity is quiet — no mapped sites found',
      )
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        showToast('Nearby scan could not reach the field network')
      }
    } finally {
      if (nearbyScanController === controller) isDiscoveringNearby.value = false
    }
  }

  /* === City Search === */
  const cityResults = shallowRef<City[]>([])
  const isSearchingCities = ref(false)
  let citySearchController: AbortController | undefined

  async function updateCitySearch(query: string): Promise<void> {
    citySearchController?.abort()
    if (query.trim().length < 2) {
      cityResults.value = []
      isSearchingCities.value = false
      return
    }

    const controller = new AbortController()
    citySearchController = controller
    isSearchingCities.value = true

    try {
      cityResults.value = await searchCities(query, controller.signal)
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) cityResults.value = []
    } finally {
      if (citySearchController === controller) isSearchingCities.value = false
    }
  }

  /* === User-Created Signals === */
  const isAddingSpot = ref(false)
  const pendingSpotLocation = shallowRef<GeoPoint | null>(null)

  function beginAddingSpot(): void {
    clearSelection()
    pendingSpotLocation.value = null
    isAddingSpot.value = true
    showToast('Mark the suspected location on the map')
  }

  function cancelAddingSpot(): void {
    isAddingSpot.value = false
    pendingSpotLocation.value = null
  }

  function choosePendingSpotLocation(location: GeoPoint): void {
    pendingSpotLocation.value = location
  }

  function createUserSpot(draft: PendingSpot): void {
    const newSpot: HuntingSpot = {
      id: window.crypto.randomUUID?.() ?? `hunter-${Date.now()}`,
      cityId: selectedCity.value.id,
      name: draft.name.trim() || 'Unmarked Threshold',
      archetype: 'unknown',
      location: draft.location,
      signalStrength: draft.signalStrength,
      status: 'unverified',
      description: draft.notes.trim() || 'A hunter-recorded anomaly awaiting field verification.',
      evidence: ['Hunter report', 'Manual coordinate'],
      lastDetected: 'just reported',
      source: 'hunter',
      notes: draft.notes.trim(),
    }

    savedSpots.value = [...savedSpots.value, newSpot]
    saveUserSpots(savedSpots.value)
    isAddingSpot.value = false
    pendingSpotLocation.value = null
    selectSpot(newSpot.id)
    showToast('Suspected location sealed in the ledger')
  }

  function removeSelectedUserSpot(): void {
    if (!selectedSpot.value || !['hunter', 'place'].includes(selectedSpot.value.source)) return
    const spotName = selectedSpot.value.name
    savedSpots.value = savedSpots.value.filter((spot) => spot.id !== selectedSpot.value?.id)
    saveUserSpots(savedSpots.value)
    clearSelection()
    showToast(`${spotName} removed from the ledger`)
  }

  /* === Transient Feedback === */
  const toastMessage = ref('')
  let toastTimer: number | undefined

  function showToast(message: string): void {
    window.clearTimeout(toastTimer)
    toastMessage.value = message
    toastTimer = window.setTimeout(() => {
      toastMessage.value = ''
    }, 3_100)
  }

  onBeforeUnmount(() => {
    citySearchController?.abort()
    placeSearchController?.abort()
    nearbyScanController?.abort()
    window.clearTimeout(scanTimer)
    window.clearTimeout(toastTimer)
  })

  return {
    activeSignalCount,
    activeTrail,
    beginAddingSpot,
    cancelAddingSpot,
    choosePendingSpotLocation,
    cityResults,
    clearSelection,
    createUserSpot,
    highestSignal,
    hunterPosition,
    isAddingSpot,
    isScanning,
    isSearchingCities,
    isSearchingPlaces,
    isDiscoveringNearby,
    locateHunter,
    locationState,
    pendingSpotLocation,
    placeResults,
    pulseScan,
    markPlace,
    removeSelectedUserSpot,
    scanSequence,
    selectCity,
    selectedCity,
    selectedSpot,
    selectSpot,
    searchPlaces,
    rescanNearby,
    toastMessage,
    updateCitySearch,
    visibleSpots,
  }
}
