<template>
  <nav class="radar-actions" aria-label="Map actions">
    <button type="button" :class="{ active: scanning }" aria-label="Rescan sector" @click="emit('scan')">
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="2" />
        <path d="M12 4v8l5-5" />
      </svg>
      <span>Rescan</span>
    </button>
    <button type="button" :class="{ active: locationState === 'live' }" aria-label="Zoom to my current location" @click="emit('focusHunter')">
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M12 21s6-5.1 6-11A6 6 0 0 0 6 10c0 5.9 6 11 6 11Z" />
        <circle cx="12" cy="10" r="2" />
      </svg>
      <span>{{ locationState === 'requesting' ? 'Locating' : 'Focus me' }}</span>
    </button>
    <button type="button" :class="{ active: addMode }" aria-label="Add suspected location" @click="emit('add')">
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M12 5v14M5 12h14" />
      </svg>
      <span>Add mark</span>
    </button>
  </nav>
</template>

<script setup lang="ts">
import type { LocationState } from '../types/radar'

/* === Props & Emits === */
defineProps<{
  scanning: boolean
  locationState: LocationState
  addMode: boolean
}>()

const emit = defineEmits<{
  scan: []
  focusHunter: []
  add: []
}>()
</script>

<style scoped>
.radar-actions {
  position: absolute;
  z-index: 14;
  top: 50%;
  right: 24px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  transform: translateY(-50%);
}

.radar-actions button {
  position: relative;
  width: 43px;
  height: 43px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(194, 175, 166, 0.13);
  border-radius: 1px;
  color: #8e827f;
  background: rgba(10, 10, 12, 0.84);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
  cursor: pointer;
  transition: color 150ms ease, border-color 150ms ease, background 150ms ease;
}

.radar-actions button:hover,
.radar-actions button:focus-visible,
.radar-actions button.active {
  outline: 0;
  color: #dbc9c2;
  border-color: rgba(185, 75, 75, 0.44);
  background: rgba(47, 15, 18, 0.86);
}

.radar-actions svg {
  width: 17px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.35;
}

.radar-actions span {
  position: absolute;
  right: calc(100% + 8px);
  top: 50%;
  padding: 6px 8px;
  transform: translate(4px, -50%);
  opacity: 0;
  color: #bcaeaa;
  background: rgba(8, 8, 10, 0.92);
  font-size: 8px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  white-space: nowrap;
  pointer-events: none;
  transition: opacity 140ms ease, transform 140ms ease;
}

.radar-actions button:hover span,
.radar-actions button:focus-visible span { opacity: 1; transform: translate(0, -50%); }

@media (max-width: 760px) {
  .radar-actions {
    top: auto;
    right: 16px;
    bottom: 92px;
    transform: none;
  }
  .radar-actions button { width: 39px; height: 39px; }
  .radar-actions span { display: none; }
}
</style>
