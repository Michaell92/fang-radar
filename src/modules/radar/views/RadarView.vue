<template>
  <main class="radar-view">
    <RadarMap
      ref="radarMap"
      :city="selectedCity"
      :spots="visibleSpots"
      :selected-spot-id="selectedSpot?.id ?? null"
      :trail="activeTrail"
      :hunter-position="hunterPosition"
      :add-mode="isAddingSpot"
      :scanning="isScanning || isDiscoveringNearby"
      :scan-sequence="scanSequence"
      :focus-hunter-sequence="focusHunterSequence"
      :focus-spot-sequence="focusSpotSequence"
      @ready="handleMapReady"
      @select-spot="selectSpot"
      @choose-location="choosePendingSpotLocation"
      @viewport-changed="mapViewport = $event"
    />

    <div class="texture-overlay" aria-hidden="true"></div>
    <RadarHeader
      :city="selectedCity"
      :active-signals="activeSignalCount"
      :threat-level="highestSignal"
      :scanning="isScanning || isDiscoveringNearby"
      @scan="handleRescan"
    />
    <PlaceSearch
      :key="selectedCity.id"
      :city-name="selectedCity.name"
      :results="placeResults"
      :loading="isSearchingPlaces"
      @search="searchPlaces"
      @mark="markPlace"
    />
    <CitySearch
      :results="cityResults"
      :loading="isSearchingCities"
      @query="updateCitySearch"
      @select="selectCity"
    />

    <Transition name="panel-shift" mode="out-in">
      <SpotDossier
        v-if="selectedSpot"
        :key="selectedSpot.id"
        :spot="selectedSpot"
        :trail="activeTrail"
        :location-state="locationState"
        @close="clearSelection"
        @focus="focusSpotSequence += 1"
        @locate="locateHunter"
        @remove="removeSelectedUserSpot"
      />
      <SectorOverview
        v-else
        :key="selectedCity.id"
        :city="selectedCity"
        :spot-count="visibleSpots.length"
        :active-count="activeSignalCount"
        :threat-level="highestSignal"
        @scan="handleRescan"
      />
    </Transition>

    <RadarActions
      :scanning="isScanning || isDiscoveringNearby"
      :location-state="locationState"
      :add-mode="isAddingSpot"
      @scan="handleRescan"
      @focus-hunter="handleFocusHunter"
      @add="isAddingSpot ? cancelAddingSpot() : beginAddingSpot()"
    />

    <SignalDeck
      v-if="!selectedSpot || !isCompactScreen"
      :spots="visibleSpots"
      :selected-spot-id="selectedSpot?.id ?? null"
      @select="selectSpot"
    />

    <Transition name="modal-rise">
      <AddSpotPanel
        v-if="pendingSpotLocation"
        :location="pendingSpotLocation"
        @cancel="cancelAddingSpot"
        @submit="createUserSpot"
      />
    </Transition>

    <Transition name="toast-rise">
      <div v-if="toastMessage" class="radar-toast" role="status">
        <span aria-hidden="true"></span>
        {{ toastMessage }}
      </div>
    </Transition>

    <Transition name="loading-fade">
      <div v-if="!mapReady" class="map-loading" aria-live="polite">
        <div class="map-loading__sigil"><span></span></div>
        <p>Calibrating the veil</p>
      </div>
    </Transition>
  </main>
</template>

<script setup lang="ts">
import { defineAsyncComponent, onBeforeUnmount, onMounted, ref } from 'vue'

import AddSpotPanel from '../components/AddSpotPanel.vue'
import CitySearch from '../components/CitySearch.vue'
import PlaceSearch from '../components/PlaceSearch.vue'
import RadarActions from '../components/RadarActions.vue'
import RadarHeader from '../components/RadarHeader.vue'
import SectorOverview from '../components/SectorOverview.vue'
import SignalDeck from '../components/SignalDeck.vue'
import SpotDossier from '../components/SpotDossier.vue'
import { useRadarSession } from '../composables/useRadarSession'
import type { MapViewport } from '../types/radar'

const RadarMap = defineAsyncComponent(() => import('../components/RadarMap.vue'))

interface RadarMapHandle {
  getViewport: () => MapViewport | null
}

const {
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
} = useRadarSession()

/* === Viewport & Loading State === */
const mapReady = ref(false)
const isCompactScreen = ref(false)
const compactMediaQuery = window.matchMedia('(max-width: 760px)')
const radarMap = ref<RadarMapHandle | null>(null)
const mapViewport = ref<MapViewport>({ center: selectedCity.value.location, zoom: 12.6 })
const focusHunterSequence = ref(0)
const focusSpotSequence = ref(0)
let loadingSafetyTimer: number | undefined

function updateCompactScreen(): void {
  isCompactScreen.value = compactMediaQuery.matches
}

function handleMapReady(): void {
  window.clearTimeout(loadingSafetyTimer)
  mapReady.value = true
  pulseScan()
}

function scanRadiusForZoom(zoom: number): number {
  if (zoom >= 15) return 900
  if (zoom >= 13.5) return 1_800
  if (zoom >= 12) return 3_000
  return 5_000
}

function handleRescan(): void {
  const currentViewport = radarMap.value?.getViewport() ?? mapViewport.value
  mapViewport.value = currentViewport
  void rescanNearby(currentViewport.center, scanRadiusForZoom(currentViewport.zoom))
}

async function handleFocusHunter(): Promise<void> {
  const positionAvailable = locationState.value === 'live' || (await locateHunter())
  if (positionAvailable) focusHunterSequence.value += 1
}

onMounted(() => {
  updateCompactScreen()
  compactMediaQuery.addEventListener('change', updateCompactScreen)
  loadingSafetyTimer = window.setTimeout(() => {
    mapReady.value = true
  }, 8_000)
})

onBeforeUnmount(() => {
  window.clearTimeout(loadingSafetyTimer)
  compactMediaQuery.removeEventListener('change', updateCompactScreen)
})
</script>

<style scoped>
.radar-view {
  position: fixed;
  inset: 0;
  min-width: 320px;
  overflow: hidden;
  color: var(--silver);
  background: #07080a;
  isolation: isolate;
}

.texture-overlay {
  position: absolute;
  z-index: 8;
  inset: 0;
  pointer-events: none;
  opacity: 0.25;
  background-image:
    repeating-radial-gradient(circle at 17% 32%, transparent 0 1px, rgba(255, 255, 255, 0.012) 1px 2px),
    linear-gradient(115deg, transparent 0 48%, rgba(255, 255, 255, 0.01) 49%, transparent 50%);
  background-size: 5px 5px, 130px 130px;
}

.radar-toast {
  position: absolute;
  z-index: 40;
  left: 50%;
  bottom: 28px;
  display: flex;
  align-items: center;
  gap: 9px;
  transform: translateX(-50%);
  border: 1px solid rgba(188, 146, 134, 0.2);
  padding: 10px 14px;
  color: #bcaea8;
  background: rgba(9, 9, 11, 0.92);
  box-shadow: 0 16px 45px rgba(0, 0, 0, 0.45);
  font-size: 8px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  white-space: nowrap;
}
.radar-toast span { width: 5px; height: 5px; border-radius: 50%; background: #ad3d43; box-shadow: 0 0 8px #ad3d43; }

.map-loading {
  position: absolute;
  z-index: 50;
  inset: 0;
  display: grid;
  place-content: center;
  justify-items: center;
  background: #08090a;
}
.map-loading__sigil { position: relative; width: 72px; height: 72px; border: 1px solid rgba(169, 66, 68, 0.35); border-radius: 50%; animation: loading-orbit 2.8s linear infinite; }
.map-loading__sigil::before { content: ''; position: absolute; inset: 10px; border: 1px dashed rgba(169, 66, 68, 0.32); border-radius: 50%; }
.map-loading__sigil span { position: absolute; inset: 31px; border-radius: 50%; background: #aa3940; box-shadow: 0 0 18px rgba(182, 49, 58, 0.65); }
.map-loading p { margin: 20px 0 0; font: 8px/1 var(--font-ui); letter-spacing: 0.25em; text-transform: uppercase; color: #7a6b67; }

.panel-shift-enter-active,
.panel-shift-leave-active { transition: opacity 220ms ease, filter 260ms ease; }
.panel-shift-enter-from,
.panel-shift-leave-to { opacity: 0; filter: blur(4px); }
.modal-rise-enter-active,
.modal-rise-leave-active { transition: opacity 180ms ease, transform 240ms cubic-bezier(0.22, 1, 0.36, 1); }
.modal-rise-enter-from,
.modal-rise-leave-to { opacity: 0; transform: translate(-50%, calc(-50% + 16px)) scale(0.98); }
.toast-rise-enter-active,
.toast-rise-leave-active { transition: opacity 180ms ease, transform 220ms ease; }
.toast-rise-enter-from,
.toast-rise-leave-to { opacity: 0; transform: translate(-50%, 8px); }
.loading-fade-leave-active { transition: opacity 600ms ease; }
.loading-fade-leave-to { opacity: 0; }

@keyframes loading-orbit { to { transform: rotate(360deg); } }

@media (max-width: 760px) {
  .radar-toast { bottom: 72px; max-width: calc(100vw - 32px); overflow: hidden; text-overflow: ellipsis; }
}

@media (prefers-reduced-motion: reduce) {
  .map-loading__sigil { animation: none; }
  .panel-shift-enter-active,
  .panel-shift-leave-active,
  .modal-rise-enter-active,
  .modal-rise-leave-active,
  .toast-rise-enter-active,
  .toast-rise-leave-active { transition-duration: 1ms; }
}
</style>
