<template>
    <div class="radar-map" :class="{ 'is-adding': addMode, 'is-scanning': scanning }">
        <div class="map-fallback" aria-hidden="true"></div>
        <div ref="mapContainer" class="map-canvas" aria-label="Interactive vampire signal map"></div>

        <div class="cartography-wash" aria-hidden="true"></div>
        <div class="radar-field" aria-hidden="true">
            <div class="radar-field__ring radar-field__ring--outer"></div>
            <div class="radar-field__ring radar-field__ring--middle"></div>
            <div class="radar-field__ring radar-field__ring--inner"></div>
            <div class="radar-field__axis radar-field__axis--horizontal"></div>
            <div class="radar-field__axis radar-field__axis--vertical"></div>
            <div :key="scanSequence" class="radar-field__sweep"></div>
            <div class="radar-field__core"></div>
            <span class="radar-field__bearing radar-field__bearing--north">N</span>
            <span class="radar-field__bearing radar-field__bearing--east">E</span>
            <span class="radar-field__bearing radar-field__bearing--south">S</span>
            <span class="radar-field__bearing radar-field__bearing--west">W</span>
        </div>

        <div v-if="addMode" class="placement-instruction">
            <span class="placement-instruction__reticle" aria-hidden="true"></span>
            <span>
                <small>Hunter mark armed</small>
                <strong>Select a point on the map</strong>
            </span>
        </div>

        <div class="map-readout map-readout--left" aria-hidden="true">
            <span>FR–09</span>
            <i></i>
            <span>{{ formatCoordinate(city.location.latitude, 'N', 'S') }}</span>
        </div>
        <div class="map-readout map-readout--right" aria-hidden="true">
            <span>{{ formatCoordinate(city.location.longitude, 'E', 'W') }}</span>
            <i></i>
            <span>VEIL / {{ city.countryCode }}</span>
        </div>
    </div>
</template>

<script setup lang="ts">
import type { Feature, FeatureCollection, LineString, Point } from 'geojson';
import {
    AttributionControl,
    LngLatBounds,
    Map as MapLibreMap,
    Marker,
    Popup,
    type GeoJSONSource,
    type MapGeoJSONFeature,
    type MapMouseEvent,
} from 'maplibre-gl';
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';

import type { City, GeoPoint, HuntingSpot, MapViewport, Trail } from '../types/radar';

/* === Props & Emits === */
const props = defineProps<{
    city: City;
    spots: HuntingSpot[];
    selectedSpotId: string | null;
    trail: Trail | null;
    hunterPosition: GeoPoint;
    addMode: boolean;
    scanning: boolean;
    scanSequence: number;
    focusHunterSequence: number;
    focusSpotSequence: number;
}>();

const emit = defineEmits<{
    ready: [];
    selectSpot: [spotId: string];
    chooseLocation: [location: GeoPoint];
    viewportChanged: [viewport: MapViewport];
}>();

/* === Map Instance === */
const mapContainer = ref<HTMLDivElement | null>(null);
let map: MapLibreMap | null = null;
let selectedMarker: Marker | null = null;
let hoverPopup: Popup | null = null;
let revealAnimationFrame: number | undefined;
let resizeObserver: ResizeObserver | undefined;

const emptyPoints: FeatureCollection<Point> = { type: 'FeatureCollection', features: [] };
const emptyTrail: Feature<LineString> = {
    type: 'Feature',
    properties: {},
    geometry: { type: 'LineString', coordinates: [] },
};

function formatCoordinate(value: number, positive: string, negative: string): string {
    return `${Math.abs(value).toFixed(3)}°${value >= 0 ? positive : negative}`;
}

function spotsAsGeoJson(): FeatureCollection<Point> {
    return {
        type: 'FeatureCollection',
        features: props.spots.map((spot, index) => ({
            type: 'Feature',
            id: index,
            properties: {
                id: spot.id,
                name: spot.name,
                strength: spot.signalStrength,
                status: spot.status,
                source: spot.source,
                saved: spot.source === 'hunter' || spot.source === 'place' ? 1 : 0,
                selected: spot.id === props.selectedSpotId ? 1 : 0,
            },
            geometry: {
                type: 'Point',
                coordinates: [spot.location.longitude, spot.location.latitude],
            },
        })),
    };
}

function hunterAsGeoJson(): FeatureCollection<Point> {
    return {
        type: 'FeatureCollection',
        features: [
            {
                type: 'Feature',
                properties: {},
                geometry: {
                    type: 'Point',
                    coordinates: [props.hunterPosition.longitude, props.hunterPosition.latitude],
                },
            },
        ],
    };
}

function trailAsGeoJson(): Feature<LineString> {
    if (!props.trail) return emptyTrail;
    return {
        type: 'Feature',
        properties: {},
        geometry: {
            type: 'LineString',
            coordinates: props.trail.path.map((point) => [point.longitude, point.latitude]),
        },
    };
}

/* === Layer Setup === */
function improveBaseMapLabelContrast(): void {
    if (!map) return;

    for (const layer of map.getStyle().layers ?? []) {
        if (layer.type !== 'symbol' || !layer.layout?.['text-field']) continue;
        if (layer.id.startsWith('place_')) {
            map.setPaintProperty(layer.id, 'text-color', '#747474');
        } else if (layer.id === 'highway_name_other') {
            map.setPaintProperty(layer.id, 'text-color', '#5c5959');
        } else if (layer.id === 'highway_name_motorway') {
            map.setPaintProperty(layer.id, 'text-color', '#6c6969');
        }
    }
}

function installRadarLayers(): void {
    if (!map) return;

    map.addSource('fang-spots', { type: 'geojson', data: emptyPoints });
    map.addSource('fang-hunter', { type: 'geojson', data: emptyPoints });
    map.addSource('fang-trail', { type: 'geojson', data: emptyTrail, lineMetrics: true });

    map.addLayer({
        id: 'fang-spot-halo',
        type: 'circle',
        source: 'fang-spots',
        paint: {
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 9, 11, 14, 24, 17, 34],
            'circle-color': ['case', ['==', ['get', 'saved'], 0], '#8f2229', '#a98b66'],
            'circle-opacity': ['case', ['==', ['get', 'selected'], 1], 0.4, 0.17],
            'circle-blur': 0.86,
        },
    });

    map.addLayer({
        id: 'fang-spot-ring',
        type: 'circle',
        source: 'fang-spots',
        paint: {
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 9, 7, 14, 11, 17, 15],
            'circle-color': 'rgba(0,0,0,0)',
            'circle-stroke-width': ['case', ['==', ['get', 'selected'], 1], 1.8, 0.8],
            'circle-stroke-color': ['case', ['==', ['get', 'saved'], 0], '#c26968', '#d8b982'],
            'circle-stroke-opacity': ['case', ['==', ['get', 'selected'], 1], 1, 0.56],
        },
    });

    map.addLayer({
        id: 'fang-spot-point',
        type: 'circle',
        source: 'fang-spots',
        paint: {
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 9, 2.8, 14, 4.5, 17, 6],
            'circle-color': ['case', ['==', ['get', 'saved'], 0], '#be4a4f', '#d7bc8c'],
            'circle-opacity': 0.96,
            'circle-stroke-width': 1,
            'circle-stroke-color': '#f1d8cb',
            'circle-stroke-opacity': 0.72,
        },
    });

    map.addLayer({
        id: 'fang-spot-hitbox',
        type: 'circle',
        source: 'fang-spots',
        paint: {
            'circle-radius': 22,
            'circle-color': '#000000',
            'circle-opacity': 0,
        },
    });

    map.addLayer({
        id: 'fang-trail-glow',
        type: 'line',
        source: 'fang-trail',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
            'line-color': '#7f1e25',
            'line-width': ['interpolate', ['linear'], ['zoom'], 8, 2, 14, 5],
            'line-opacity': 0.18,
            'line-blur': 3,
            'line-dasharray': [0.2, 2.25],
        },
    });

    map.addLayer({
        id: 'fang-trail-dots',
        type: 'line',
        source: 'fang-trail',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
            'line-color': '#a73a41',
            'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1.3, 14, 2.35],
            'line-opacity': 0.18,
            'line-dasharray': [0.2, 2.25],
            'line-opacity-transition': { duration: 420, delay: 0 },
        },
    });

    map.addLayer({
        id: 'fang-trail-reveal',
        type: 'line',
        source: 'fang-trail',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
            'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1.2, 14, 2.2],
            'line-opacity': 0.95,
            'line-dasharray': [0.2, 2.25],
            'line-opacity-transition': { duration: 420, delay: 0 },
            'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, '#f5d0bf', 1, 'rgba(245,208,191,0)'],
        },
    });

    map.addLayer({
        id: 'fang-hunter-halo',
        type: 'circle',
        source: 'fang-hunter',
        paint: {
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 7, 14, 13],
            'circle-color': '#9eaaa5',
            'circle-opacity': 0.14,
            'circle-blur': 0.5,
        },
    });

    map.addLayer({
        id: 'fang-hunter-point',
        type: 'circle',
        source: 'fang-hunter',
        paint: {
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 2, 14, 4],
            'circle-color': '#d9e3de',
            'circle-stroke-width': 2,
            'circle-stroke-color': '#7e9089',
            'circle-stroke-opacity': 0.4,
        },
    });

    updateSpotSource();
    updateHunterSource();
    updateTrailSource(false);
}

/* === Layer Synchronization === */
function getSource(sourceId: string): GeoJSONSource | null {
    return (map?.getSource(sourceId) as GeoJSONSource | undefined) ?? null;
}

function updateSpotSource(): void {
    getSource('fang-spots')?.setData(spotsAsGeoJson());
    updateSelectedMarker();
}

function updateHunterSource(): void {
    getSource('fang-hunter')?.setData(hunterAsGeoJson());
}

function updateSelectedMarker(): void {
    selectedMarker?.remove();
    selectedMarker = null;
    if (!map || !props.selectedSpotId) return;

    const spot = props.spots.find((candidate) => candidate.id === props.selectedSpotId);
    if (!spot) return;

    const element = document.createElement('div');
    element.className = 'fang-selected-target';
    element.setAttribute('aria-hidden', 'true');
    element.innerHTML =
        '<span class="fang-selected-target__orbit"></span><span class="fang-selected-target__corners"></span>';
    selectedMarker = new Marker({ element, anchor: 'center', subpixelPositioning: true })
        .setLngLat([spot.location.longitude, spot.location.latitude])
        .addTo(map);
}

function animateTrailReveal(): void {
    if (!map?.getLayer('fang-trail-reveal')) return;
    window.cancelAnimationFrame(revealAnimationFrame ?? 0);
    const startedAt = performance.now();
    let lastPaintAt = 0;
    map.setPaintProperty('fang-trail-dots', 'line-opacity', 0.18);
    map.setPaintProperty('fang-trail-reveal', 'line-opacity', 0.95);

    function renderFrame(timestamp: number): void {
        if (!map?.getLayer('fang-trail-reveal')) return;
        const progress = Math.min(1, (timestamp - startedAt) / 1_450);
        const easedProgress = 1 - (1 - progress) ** 3;
        if (progress < 1 && timestamp - lastPaintAt < 34) {
            revealAnimationFrame = window.requestAnimationFrame(renderFrame);
            return;
        }
        lastPaintAt = timestamp;
        if (progress >= 1) {
            map.setPaintProperty('fang-trail-reveal', 'line-gradient', [
                'interpolate',
                ['linear'],
                ['line-progress'],
                0,
                '#f1c8b7',
                1,
                '#e9a895',
            ]);
            map.setPaintProperty('fang-trail-dots', 'line-opacity', 0.86);
            map.setPaintProperty('fang-trail-reveal', 'line-opacity', 0.1);
        } else {
            const visibleEdge = Math.max(0.001, Math.min(0.997, easedProgress));
            map.setPaintProperty('fang-trail-reveal', 'line-gradient', [
                'interpolate',
                ['linear'],
                ['line-progress'],
                0,
                '#f1c8b7',
                visibleEdge,
                '#e9a895',
                visibleEdge + 0.002,
                'rgba(233,168,149,0)',
                1,
                'rgba(233,168,149,0)',
            ]);
        }
        if (progress < 1) revealAnimationFrame = window.requestAnimationFrame(renderFrame);
    }

    revealAnimationFrame = window.requestAnimationFrame(renderFrame);
}

function updateTrailSource(animate = true): void {
    getSource('fang-trail')?.setData(trailAsGeoJson());
    if (!props.trail || !map) return;
    if (animate) {
        animateTrailReveal();
    } else {
        map.setPaintProperty('fang-trail-dots', 'line-opacity', 0.86);
        map.setPaintProperty('fang-trail-reveal', 'line-opacity', 0.1);
    }

    const bounds = new LngLatBounds();
    bounds.extend([props.trail.origin.longitude, props.trail.origin.latitude]);
    bounds.extend([props.trail.destination.longitude, props.trail.destination.latitude]);
    const isCompact = window.matchMedia('(max-width: 760px)').matches;
    map.fitBounds(bounds, {
        padding: isCompact
            ? { top: 150, right: 42, bottom: 290, left: 42 }
            : { top: 145, right: 420, bottom: 100, left: 95 },
        maxZoom: 13.8,
        duration: 1_050,
    });
}

/* === Map Interaction === */
function featureSpotId(feature?: MapGeoJSONFeature): string | null {
    const value = feature?.properties?.id;
    return typeof value === 'string' ? value : null;
}

function handleSpotClick(event: MapMouseEvent & { features?: MapGeoJSONFeature[] }): void {
    if (props.addMode) return;
    const spotId = featureSpotId(event.features?.[0]);
    if (spotId) emit('selectSpot', spotId);
}

function handleMapClick(event: MapMouseEvent): void {
    if (!props.addMode || !map) return;
    const spotsUnderPointer = map.queryRenderedFeatures(event.point, { layers: ['fang-spot-hitbox'] });
    if (spotsUnderPointer.length > 0) return;
    emit('chooseLocation', { latitude: event.lngLat.lat, longitude: event.lngLat.lng });
}

function handleSpotEnter(event: MapMouseEvent & { features?: MapGeoJSONFeature[] }): void {
    if (!map) return;
    map.getCanvas().style.cursor = 'pointer';
    const feature = event.features?.[0];
    const spotId = featureSpotId(feature);
    const spot = props.spots.find((candidate) => candidate.id === spotId);
    if (!spot) return;

    const content = document.createElement('div');
    content.className = 'fang-map-tooltip';
    const eyebrow = document.createElement('small');
    eyebrow.textContent = `Signal ${spot.signalStrength} / ${spot.status}`;
    const title = document.createElement('strong');
    title.textContent = spot.name;
    content.append(eyebrow, title);

    hoverPopup?.remove();
    hoverPopup = new Popup({ closeButton: false, closeOnClick: false, offset: 18, className: 'fang-popup' })
        .setLngLat([spot.location.longitude, spot.location.latitude])
        .setDOMContent(content)
        .addTo(map);
}

function handleSpotLeave(): void {
    if (map) map.getCanvas().style.cursor = props.addMode ? 'crosshair' : '';
    hoverPopup?.remove();
    hoverPopup = null;
}

function getViewport(): MapViewport | null {
    if (!map) return null;
    const center = map.getCenter();
    return {
        center: { latitude: center.lat, longitude: center.lng },
        zoom: map.getZoom(),
    };
}

function emitViewport(): void {
    const viewport = getViewport();
    if (viewport) emit('viewportChanged', viewport);
}

defineExpose({ getViewport });

function handleMapMoveStart(): void {
    mapContainer.value?.parentElement?.classList.add('is-map-moving');
}

function handleMapMoveEnd(): void {
    mapContainer.value?.parentElement?.classList.remove('is-map-moving');
    emitViewport();
}

function focusHunter(): void {
    map?.flyTo({
        center: [props.hunterPosition.longitude, props.hunterPosition.latitude],
        zoom: 16.1,
        pitch: 24,
        bearing: 0,
        duration: 950,
        essential: true,
    });
}

function focusSelectedSpot(): void {
    const spot = props.spots.find((candidate) => candidate.id === props.selectedSpotId);
    if (!spot) return;
    map?.flyTo({
        center: [spot.location.longitude, spot.location.latitude],
        zoom: 16.35,
        pitch: 27,
        bearing: -5,
        duration: 950,
        essential: true,
    });
}

function initializeMap(): void {
    if (!mapContainer.value) return;

    map = new MapLibreMap({
        container: mapContainer.value,
        style: 'https://tiles.openfreemap.org/styles/dark',
        center: [props.city.location.longitude, props.city.location.latitude],
        zoom: 12.6,
        bearing: -8,
        pitch: 18,
        minZoom: 2.5,
        maxZoom: 18,
        maxPitch: 45,
        pixelRatio: Math.min(window.devicePixelRatio || 1, 1.5),
        fadeDuration: 0,
        refreshExpiredTiles: false,
        renderWorldCopies: false,
        attributionControl: false,
        cooperativeGestures: false,
    });

    map.addControl(
        new AttributionControl({ compact: true, customAttribution: 'Signals are fictional' }),
        'bottom-left',
    );
    map.on('load', () => {
        improveBaseMapLabelContrast();
        installRadarLayers();
        emitViewport();
        emit('ready');
    });
    map.on('click', 'fang-spot-hitbox', handleSpotClick);
    map.on('mouseenter', 'fang-spot-hitbox', handleSpotEnter);
    map.on('mouseleave', 'fang-spot-hitbox', handleSpotLeave);
    map.on('click', handleMapClick);
    map.on('movestart', handleMapMoveStart);
    map.on('moveend', handleMapMoveEnd);

    resizeObserver = new ResizeObserver(() => map?.resize());
    resizeObserver.observe(mapContainer.value);
}

/* === Lifecycle & Prop Effects === */
onMounted(initializeMap);

watch(
    () => props.city.id,
    () => {
        map?.flyTo({
            center: [props.city.location.longitude, props.city.location.latitude],
            zoom: 12.6,
            bearing: -8,
            pitch: 18,
            duration: 1_650,
            essential: true,
        });
    },
);
watch(() => [props.spots, props.selectedSpotId] as const, updateSpotSource);
watch(() => props.hunterPosition, updateHunterSource);
watch(
    () => props.trail,
    () => updateTrailSource(true),
);
watch(() => props.focusHunterSequence, focusHunter);
watch(() => props.focusSpotSequence, focusSelectedSpot);
watch(
    () => props.addMode,
    (isAdding) => {
        if (map) map.getCanvas().style.cursor = isAdding ? 'crosshair' : '';
    },
);

onBeforeUnmount(() => {
    window.cancelAnimationFrame(revealAnimationFrame ?? 0);
    resizeObserver?.disconnect();
    hoverPopup?.remove();
    selectedMarker?.remove();
    map?.remove();
    map = null;
});
</script>

<style scoped>
.radar-map,
.map-canvas,
.map-fallback {
    position: absolute;
    inset: 0;
}

.radar-map {
    overflow: hidden;
    background: #08090a;
    contain: strict;
}

.map-fallback {
    background-color: #0b0d0e;
    background-image:
        linear-gradient(rgba(104, 84, 78, 0.045) 1px, transparent 1px),
        linear-gradient(90deg, rgba(104, 84, 78, 0.045) 1px, transparent 1px),
        radial-gradient(circle at 50% 48%, rgba(66, 28, 31, 0.14), transparent 42%);
    background-size:
        42px 42px,
        42px 42px,
        100% 100%;
}

.map-canvas {
    z-index: 1;
}

.cartography-wash {
    position: absolute;
    z-index: 2;
    inset: 0;
    pointer-events: none;
    background:
        radial-gradient(circle at 50% 48%, transparent 0 26%, rgba(4, 4, 6, 0.12) 52%, rgba(4, 4, 6, 0.72) 100%),
        linear-gradient(180deg, rgba(7, 7, 8, 0.3) 0%, transparent 30%, rgba(6, 6, 8, 0.25) 100%);
}

.radar-field {
    --field-size: min(72vw, 760px);
    position: absolute;
    z-index: 3;
    top: 50%;
    left: 50%;
    width: var(--field-size);
    height: var(--field-size);
    transform: translate(-50%, -50%);
    pointer-events: none;
    opacity: 0.72;
    will-change: transform;
    transition: opacity 120ms ease;
}

.radar-field__ring,
.radar-field__sweep,
.radar-field__core {
    position: absolute;
    top: 50%;
    left: 50%;
    border-radius: 50%;
    transform: translate(-50%, -50%);
}

.radar-field__ring {
    border: 1px solid rgba(161, 58, 62, 0.16);
    box-shadow: inset 0 0 34px rgba(86, 21, 25, 0.03);
}

.radar-field__ring--outer {
    width: 100%;
    height: 100%;
    border-style: dashed;
}
.radar-field__ring--middle {
    width: 66.666%;
    height: 66.666%;
}
.radar-field__ring--inner {
    width: 33.333%;
    height: 33.333%;
}

.radar-field__axis {
    position: absolute;
    top: 50%;
    left: 50%;
    background: linear-gradient(90deg, transparent, rgba(157, 55, 58, 0.14), transparent);
}

.radar-field__axis--horizontal {
    width: 100%;
    height: 1px;
    transform: translate(-50%, -50%);
}
.radar-field__axis--vertical {
    width: 1px;
    height: 100%;
    transform: translate(-50%, -50%);
    background: linear-gradient(transparent, rgba(157, 55, 58, 0.14), transparent);
}

.radar-field__sweep {
    width: 100%;
    height: 100%;
    background: conic-gradient(
        from 12deg,
        transparent 0deg 280deg,
        rgba(103, 20, 25, 0.01) 300deg,
        rgba(158, 37, 44, 0.19) 351deg,
        rgba(214, 78, 82, 0.36) 359deg,
        transparent 360deg
    );
    mask-image: radial-gradient(circle, transparent 0 2%, #000 5% 48%, rgba(0, 0, 0, 0.5) 68%, transparent 72%);
    animation: radar-sweep 7.2s linear infinite;
    transform-origin: center;
    will-change: transform;
}

.radar-map.is-scanning .radar-field__sweep {
    animation-duration: 2.7s;
    opacity: 1;
}

.radar-map.is-map-moving :global(.fang-selected-target__orbit),
.radar-map.is-map-moving :global(.fang-selected-target::before) {
    animation-play-state: paused;
}

.radar-field__core {
    width: 7px;
    height: 7px;
    border: 1px solid rgba(228, 143, 132, 0.75);
    background: #8a252b;
    box-shadow:
        0 0 0 7px rgba(126, 28, 33, 0.12),
        0 0 22px rgba(203, 59, 66, 0.6);
}

.radar-field__bearing {
    position: absolute;
    font: 8px/1 var(--font-ui);
    letter-spacing: 0.12em;
    color: rgba(188, 151, 141, 0.38);
}

.radar-field__bearing--north {
    top: -15px;
    left: 50%;
    transform: translateX(-50%);
}
.radar-field__bearing--east {
    right: -15px;
    top: 50%;
    transform: translateY(-50%);
}
.radar-field__bearing--south {
    bottom: -15px;
    left: 50%;
    transform: translateX(-50%);
}
.radar-field__bearing--west {
    left: -15px;
    top: 50%;
    transform: translateY(-50%);
}

.placement-instruction {
    position: absolute;
    z-index: 15;
    left: 50%;
    bottom: 42px;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 11px 16px;
    border: 1px solid rgba(197, 157, 119, 0.28);
    background: rgba(11, 10, 11, 0.9);
    box-shadow: 0 15px 50px rgba(0, 0, 0, 0.45);
    pointer-events: none;
}

.placement-instruction small,
.placement-instruction strong {
    display: block;
    text-transform: uppercase;
}
.placement-instruction small {
    font-size: 8px;
    letter-spacing: 0.2em;
    color: #8a7770;
}
.placement-instruction strong {
    margin-top: 4px;
    font-size: 10px;
    letter-spacing: 0.12em;
    color: #d9c4ac;
}
.placement-instruction__reticle {
    width: 19px;
    height: 19px;
    border: 1px dashed #ad855f;
    border-radius: 50%;
    animation: simple-spin 3s linear infinite;
}

.map-readout {
    position: absolute;
    z-index: 4;
    top: 50%;
    display: flex;
    align-items: center;
    gap: 8px;
    font: 7px/1 var(--font-ui);
    letter-spacing: 0.18em;
    color: rgba(157, 141, 135, 0.36);
    text-transform: uppercase;
    pointer-events: none;
}

.map-readout i {
    display: block;
    width: 30px;
    height: 1px;
    background: rgba(154, 137, 130, 0.2);
}
.map-readout--left {
    left: 18px;
    transform: translateY(-50%) rotate(-90deg) translateX(-50%);
    transform-origin: left center;
}
.map-readout--right {
    right: 18px;
    transform: translateY(-50%) rotate(90deg) translateX(50%);
    transform-origin: right center;
}

:global(.maplibregl-canvas) {
    outline: none;
}
:global(.maplibregl-ctrl-attrib) {
    color: rgba(176, 164, 158, 0.62) !important;
    background: rgba(8, 8, 10, 0.72) !important;
    font: 8px/1.3 var(--font-ui) !important;
}
:global(.maplibregl-ctrl-attrib a) {
    color: rgba(202, 174, 162, 0.7) !important;
}
:global(.maplibregl-popup-content) {
    padding: 0 !important;
    border: 1px solid rgba(186, 124, 116, 0.24);
    border-radius: 1px !important;
    background: rgba(11, 10, 12, 0.94) !important;
    box-shadow: 0 12px 36px rgba(0, 0, 0, 0.55) !important;
}
:global(.maplibregl-popup-tip) {
    border-top-color: rgba(11, 10, 12, 0.94) !important;
}
:global(.fang-map-tooltip) {
    min-width: 130px;
    padding: 10px 12px;
}
:global(.fang-map-tooltip small),
:global(.fang-map-tooltip strong) {
    display: block;
}
:global(.fang-map-tooltip small) {
    font: 7px/1 var(--font-ui);
    letter-spacing: 0.17em;
    text-transform: uppercase;
    color: #9f6463;
}
:global(.fang-map-tooltip strong) {
    margin-top: 6px;
    font: 500 12px/1.2 var(--font-display);
    letter-spacing: 0.04em;
    color: #e2d6ce;
}

:global(.fang-selected-target) {
    position: relative;
    width: 46px;
    height: 46px;
    pointer-events: none;
}
:global(.fang-selected-target::before) {
    content: '';
    position: absolute;
    inset: 13px;
    border-radius: 50%;
    background: rgba(196, 58, 63, 0.28);
    box-shadow: 0 0 20px rgba(202, 54, 62, 0.72);
    animation: target-pulse 1.8s ease-in-out infinite;
}
:global(.fang-selected-target__orbit) {
    position: absolute;
    inset: 3px;
    border: 1px dashed rgba(227, 139, 126, 0.8);
    border-radius: 50%;
    animation: simple-spin 8s linear infinite;
}
:global(.fang-selected-target__corners) {
    position: absolute;
    inset: 0;
    background:
        linear-gradient(#e6b1a2, #e6b1a2) left top / 9px 1px no-repeat,
        linear-gradient(#e6b1a2, #e6b1a2) left top / 1px 9px no-repeat,
        linear-gradient(#e6b1a2, #e6b1a2) right top / 9px 1px no-repeat,
        linear-gradient(#e6b1a2, #e6b1a2) right top / 1px 9px no-repeat,
        linear-gradient(#e6b1a2, #e6b1a2) left bottom / 9px 1px no-repeat,
        linear-gradient(#e6b1a2, #e6b1a2) left bottom / 1px 9px no-repeat,
        linear-gradient(#e6b1a2, #e6b1a2) right bottom / 9px 1px no-repeat,
        linear-gradient(#e6b1a2, #e6b1a2) right bottom / 1px 9px no-repeat;
}

@keyframes radar-sweep {
    to {
        transform: translate(-50%, -50%) rotate(360deg);
    }
}
@keyframes simple-spin {
    to {
        transform: rotate(360deg);
    }
}
@keyframes target-pulse {
    50% {
        transform: scale(1.38);
        opacity: 0.45;
    }
}

@media (max-width: 760px) {
    .radar-field {
        --field-size: min(112vw, 620px);
        top: 45%;
    }
    .map-readout {
        display: none;
    }
    .placement-instruction {
        bottom: 190px;
        white-space: nowrap;
    }
}

@media (prefers-reduced-motion: reduce) {
    .radar-field__sweep,
    .placement-instruction__reticle,
    :global(.fang-selected-target__orbit),
    :global(.fang-selected-target::before) {
        animation: none;
    }
}
</style>
