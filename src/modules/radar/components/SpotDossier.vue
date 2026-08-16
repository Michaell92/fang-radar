<template>
    <aside class="spot-dossier" aria-labelledby="dossier-title">
        <button class="dossier-close" type="button" aria-label="Close dossier" @click="emit('close')">
            <span></span><span></span>
        </button>

        <div class="dossier-classification">
            <span>{{ classificationLabel }}</span>
            <span>FR–{{ spot.id.slice(-2).toUpperCase() }}</span>
        </div>

        <div class="dossier-sigil" :class="`dossier-sigil--${spot.archetype}`" aria-hidden="true">
            <span></span>
        </div>

        <p class="dossier-eyebrow">{{ spot.archetype.replace('-', ' ') }} · {{ statusLabel }}</p>
        <h2 id="dossier-title">{{ spot.name }}</h2>

        <div class="signal-strength">
            <span>{{ signalLabel }}</span>
            <div :aria-label="`${spot.signalStrength} out of 5`">
                <i v-for="level in 5" :key="level" :class="{ active: level <= spot.signalStrength }"></i>
            </div>
            <strong>{{ spot.signalStrength }}/5</strong>
        </div>

        <p class="dossier-description">{{ spot.description }}</p>

        <div v-if="spot.flavorText" class="dossier-flavor">
            <span>Fang Radar interpretation</span>
            <p>{{ spot.flavorText }}</p>
        </div>

        <div class="evidence-block">
            <p>{{ evidenceLabel }}</p>
            <ul>
                <li v-for="item in spot.evidence" :key="item"><span></span>{{ item }}</li>
            </ul>
        </div>

        <div v-if="trail" class="trail-summary">
            <div class="trail-summary__heading">
                <span class="trail-summary__mark" aria-hidden="true"></span>
                <div>
                    <small>{{
                        trail.originKind === 'live' ? 'Trail from your position' : 'Trail from rendezvous'
                    }}</small>
                    <strong>Approach vector established</strong>
                </div>
            </div>
            <div class="trail-metrics">
                <div>
                    <small>Distance</small>
                    <strong>{{ formattedDistance }}</strong>
                </div>
                <div>
                    <small>On foot</small>
                    <strong>{{ formattedDuration }}</strong>
                </div>
            </div>
        </div>

        <div class="dossier-meta">
            <div>
                <span>{{ sourceCheckLabel }}</span>
                <strong>{{ spot.lastDetected }}</strong>
            </div>
            <div>
                <span>Coordinates</span>
                <strong>{{ spot.location.latitude.toFixed(4) }}, {{ spot.location.longitude.toFixed(4) }}</strong>
            </div>
            <div v-if="isMappedPlace && spot.notes">
                <span>Mapped address</span>
                <strong>{{ compactAddress }}</strong>
            </div>
        </div>

        <div class="dossier-actions">
            <button class="focus-button" type="button" @click="emit('focus')">
                <svg aria-hidden="true" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="7" />
                    <path d="M12 2v5M12 17v5M2 12h5M17 12h5" />
                </svg>
                Focus site
            </button>
            <button
                class="location-button"
                type="button"
                :disabled="locationState === 'requesting'"
                @click="emit('locate')"
            >
                <svg aria-hidden="true" viewBox="0 0 24 24">
                    <path d="M12 21s6-5.1 6-11A6 6 0 0 0 6 10c0 5.9 6 11 6 11Z" />
                    <circle cx="12" cy="10" r="2" />
                </svg>
                {{ locationButtonLabel }}
            </button>
        </div>

        <button
            v-if="spot.source === 'hunter' || spot.source === 'place'"
            class="remove-button"
            type="button"
            @click="emit('remove')"
        >
            Remove saved mark
        </button>
    </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import type { HuntingSpot, LocationState, Trail } from '../types/radar';

/* === Props & Emits === */
const props = defineProps<{
    spot: HuntingSpot;
    trail: Trail | null;
    locationState: LocationState;
}>();

const emit = defineEmits<{
    close: [];
    focus: [];
    locate: [];
    remove: [];
}>();

/* === Trail Presentation === */
const formattedDistance = computed(() => {
    if (!props.trail) return '—';
    if (props.trail.distanceMeters < 1_000) return `${props.trail.distanceMeters} m`;
    return `${(props.trail.distanceMeters / 1_000).toFixed(1)} km`;
});

const formattedDuration = computed(() => {
    if (!props.trail) return '—';
    const totalMinutes = Math.max(1, Math.round(props.trail.durationSeconds / 60));
    if (totalMinutes < 60) return `${totalMinutes} min`;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours}h ${minutes.toString().padStart(2, '0')}`;
});

const locationButtonLabel = computed(() => {
    if (props.locationState === 'requesting') return 'Acquiring position…';
    if (props.locationState === 'live') return 'Refresh live position';
    if (props.locationState === 'denied') return 'Retry live position';
    return 'Route from my position';
});

const classificationLabel = computed(() => {
    if (props.spot.source === 'hunter') return 'Hunter intelligence';
    if (props.spot.source === 'place') return 'Saved place intelligence';
    if (props.spot.source === 'map') return 'Live map scan · factual record';
    return 'Radar return';
});

const isMappedPlace = computed(() => props.spot.source === 'map' || props.spot.source === 'place');
const statusLabel = computed(() => (isMappedPlace.value ? 'mapped · opening status unknown' : props.spot.status));
const signalLabel = computed(() => (isMappedPlace.value ? 'Radar relevance' : 'Signal strength'));
const evidenceLabel = computed(() => (isMappedPlace.value ? 'Mapped facts' : 'Observed traces'));
const sourceCheckLabel = computed(() => (isMappedPlace.value ? 'Data source' : 'Last detected'));
const compactAddress = computed(() => props.spot.notes?.split(',').slice(0, 3).join(', ') ?? '');
</script>

<style scoped>
.spot-dossier {
    position: absolute;
    z-index: 18;
    top: 94px;
    right: 78px;
    bottom: 24px;
    width: 350px;
    overflow-y: auto;
    border: 1px solid rgba(204, 181, 170, 0.16);
    padding: 22px 25px 24px;
    color: var(--silver);
    background:
        linear-gradient(145deg, rgba(20, 18, 20, 0.96), rgba(8, 8, 10, 0.95)),
        radial-gradient(circle at 50% 0, rgba(104, 25, 29, 0.28), transparent 42%);
    box-shadow:
        0 35px 100px rgba(0, 0, 0, 0.52),
        inset 0 1px 0 rgba(255, 255, 255, 0.03);
    scrollbar-width: thin;
    scrollbar-color: #54282b transparent;
}

.spot-dossier::before,
.spot-dossier::after {
    content: '';
    position: absolute;
    width: 22px;
    height: 22px;
    pointer-events: none;
}
.spot-dossier::before {
    top: 8px;
    left: 8px;
    border-top: 1px solid rgba(193, 77, 75, 0.48);
    border-left: 1px solid rgba(193, 77, 75, 0.48);
}
.spot-dossier::after {
    right: 8px;
    bottom: 8px;
    border-right: 1px solid rgba(193, 77, 75, 0.33);
    border-bottom: 1px solid rgba(193, 77, 75, 0.33);
}

.dossier-close {
    position: absolute;
    top: 16px;
    right: 17px;
    width: 29px;
    height: 29px;
    border: 0;
    background: transparent;
    cursor: pointer;
}
.dossier-close span {
    position: absolute;
    top: 14px;
    left: 7px;
    width: 15px;
    height: 1px;
    background: #827470;
}
.dossier-close span:first-child {
    transform: rotate(45deg);
}
.dossier-close span:last-child {
    transform: rotate(-45deg);
}
.dossier-close:hover span {
    background: #d4bdb5;
}

.dossier-classification {
    display: flex;
    justify-content: space-between;
    margin-right: 33px;
    font-size: 7px;
    letter-spacing: 0.19em;
    text-transform: uppercase;
    color: #6c6260;
}

.dossier-sigil {
    position: relative;
    width: 62px;
    height: 62px;
    margin: 25px auto 15px;
    border: 1px solid rgba(178, 76, 74, 0.45);
    border-radius: 50%;
    box-shadow:
        inset 0 0 20px rgba(113, 25, 29, 0.2),
        0 0 25px rgba(113, 25, 29, 0.12);
}
.dossier-sigil::before,
.dossier-sigil::after {
    content: '';
    position: absolute;
    inset: 10px;
    border: 1px solid rgba(170, 81, 79, 0.25);
    transform: rotate(45deg);
}
.dossier-sigil::after {
    inset: 20px 7px;
    transform: rotate(-45deg);
}
.dossier-sigil span {
    position: absolute;
    inset: 25px;
    border-radius: 50%;
    background: #a7373d;
    box-shadow: 0 0 13px rgba(197, 61, 67, 0.62);
}

.dossier-eyebrow {
    margin: 0;
    text-align: center;
    font-size: 8px;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: #915a59;
}
h2 {
    margin: 8px auto 0;
    max-width: 270px;
    text-align: center;
    font: 400 28px/1.08 var(--font-display);
    letter-spacing: 0.02em;
    color: #eadfd8;
}

.signal-strength {
    display: grid;
    grid-template-columns: 1fr auto auto;
    align-items: center;
    gap: 11px;
    margin-top: 22px;
    padding: 10px 0;
    border-block: 1px solid rgba(255, 255, 255, 0.055);
    font-size: 8px;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: #786e6b;
}
.signal-strength div {
    display: flex;
    gap: 3px;
}
.signal-strength i {
    display: block;
    width: 13px;
    height: 2px;
    background: rgba(180, 159, 151, 0.12);
}
.signal-strength i.active {
    background: #b03b40;
    box-shadow: 0 0 7px rgba(187, 52, 60, 0.5);
}
.signal-strength strong {
    color: #bd908b;
    font-weight: 500;
}
.dossier-description {
    margin: 18px 0;
    color: #9f9490;
    font: 12px/1.65 var(--font-display);
}

.dossier-flavor {
    margin: -4px 0 18px;
    border-left: 1px solid rgba(168, 66, 67, 0.35);
    padding: 2px 0 2px 12px;
}
.dossier-flavor span {
    display: block;
    color: #765654;
    font-size: 7px;
    letter-spacing: 0.15em;
    text-transform: uppercase;
}
.dossier-flavor p {
    margin: 7px 0 0;
    color: #8e7e79;
    font: italic 11px/1.55 var(--font-display);
}

.evidence-block {
    padding: 13px 14px;
    border: 1px solid rgba(255, 255, 255, 0.055);
    background: rgba(255, 255, 255, 0.018);
}
.evidence-block p {
    margin: 0 0 10px;
    font-size: 7px;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: #675e5c;
}
.evidence-block ul {
    display: grid;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
}
.evidence-block li {
    display: flex;
    align-items: center;
    gap: 8px;
    color: #938885;
    font-size: 9px;
    letter-spacing: 0.04em;
}
.evidence-block li span {
    width: 4px;
    height: 4px;
    transform: rotate(45deg);
    background: #743135;
}

.trail-summary {
    margin-top: 14px;
    padding: 15px;
    border: 1px solid rgba(145, 57, 59, 0.22);
    background: linear-gradient(135deg, rgba(89, 22, 26, 0.16), rgba(255, 255, 255, 0.012));
}
.trail-summary__heading {
    display: flex;
    align-items: center;
    gap: 11px;
}
.trail-summary__heading small,
.trail-summary__heading strong {
    display: block;
}
.trail-summary__heading small {
    font-size: 7px;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: #7e625f;
}
.trail-summary__heading strong {
    margin-top: 4px;
    font: 500 10px/1 var(--font-ui);
    color: #b7a5a0;
}
.trail-summary__mark {
    width: 23px;
    height: 23px;
    flex: 0 0 auto;
    border: 1px dashed #994348;
    border-radius: 50%;
    box-shadow: inset 0 0 0 7px rgba(130, 35, 39, 0.16);
}
.trail-metrics {
    display: grid;
    grid-template-columns: 1fr 1fr;
    margin-top: 14px;
    padding-top: 12px;
    border-top: 1px solid rgba(255, 255, 255, 0.05);
}
.trail-metrics > div + div {
    border-left: 1px solid rgba(255, 255, 255, 0.05);
    padding-left: 17px;
}
.trail-metrics small,
.trail-metrics strong {
    display: block;
}
.trail-metrics small {
    font-size: 7px;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: #665d5b;
}
.trail-metrics strong {
    margin-top: 5px;
    font: 400 20px/1 var(--font-display);
    color: #dacac3;
}

.dossier-meta {
    display: grid;
    gap: 8px;
    margin-top: 14px;
    padding: 12px 0;
    border-top: 1px solid rgba(255, 255, 255, 0.05);
}
.dossier-meta div {
    display: flex;
    justify-content: space-between;
    gap: 15px;
}
.dossier-meta span {
    font-size: 7px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #5e5755;
}
.dossier-meta strong {
    font-size: 8px;
    letter-spacing: 0.08em;
    color: #8d807c;
    font-weight: 400;
}

.dossier-actions {
    display: grid;
    grid-template-columns: 0.72fr 1.28fr;
    gap: 7px;
}
.location-button,
.focus-button {
    min-height: 42px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    border: 1px solid rgba(171, 65, 66, 0.42);
    color: #d2b6af;
    background: linear-gradient(135deg, rgba(112, 26, 31, 0.38), rgba(58, 18, 21, 0.28));
    font-size: 8px;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    cursor: pointer;
}
.focus-button {
    border: 1px solid rgba(170, 148, 138, 0.2);
    color: #a89b96;
    background: rgba(255, 255, 255, 0.018);
}
.location-button:hover:not(:disabled),
.location-button:focus-visible,
.focus-button:hover,
.focus-button:focus-visible {
    outline: 0;
    border-color: rgba(213, 90, 86, 0.7);
    background: rgba(116, 28, 33, 0.48);
    color: #dfc9c1;
}
.location-button:disabled {
    opacity: 0.55;
    cursor: wait;
}
.location-button svg,
.focus-button svg {
    width: 15px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.4;
}
.remove-button {
    display: block;
    margin: 13px auto 0;
    border: 0;
    color: #665d5b;
    background: transparent;
    font-size: 7px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    cursor: pointer;
}
.remove-button:hover {
    color: #ad7370;
}

@media (max-width: 760px) {
    .spot-dossier {
        top: auto;
        right: 0;
        bottom: 0;
        left: 0;
        width: auto;
        max-height: 48vh;
        padding: 19px 20px calc(20px + env(safe-area-inset-bottom));
        border-inline: 0;
        border-bottom: 0;
        border-radius: 14px 14px 0 0;
    }
    .dossier-sigil {
        float: left;
        width: 48px;
        height: 48px;
        margin: 7px 15px 13px 0;
    }
    .dossier-sigil span {
        inset: 19px;
    }
    .dossier-eyebrow,
    h2 {
        text-align: left;
        max-width: none;
    }
    .dossier-eyebrow {
        margin-top: 18px;
    }
    h2 {
        font-size: 24px;
    }
    .signal-strength {
        clear: both;
        margin-top: 17px;
    }
    .evidence-block {
        display: none;
    }
}
</style>
