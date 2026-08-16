<template>
  <section class="signal-deck" aria-label="Detected signals">
    <div class="signal-deck__header">
      <span>Signal ledger</span>
      <small>{{ spots.length.toString().padStart(2, '0') }} returns</small>
    </div>
    <div class="signal-deck__list">
      <button
        v-for="(spot, index) in spots"
        :key="spot.id"
        type="button"
        class="signal-card"
        :class="{
          'is-selected': spot.id === selectedSpotId,
          'is-hunter': spot.source === 'hunter',
          'is-saved-place': spot.source === 'place',
        }"
        @click="emit('select', spot.id)"
      >
        <span class="signal-card__number">{{ String(index + 1).padStart(2, '0') }}</span>
        <span class="signal-card__copy">
          <strong>{{ spot.name }}</strong>
          <small>{{ spot.archetype.replace('-', ' ') }} · {{ spot.source === 'map' ? 'mapped' : spot.status }}</small>
        </span>
        <span
          class="signal-card__meter"
          :aria-label="`${spot.source === 'map' || spot.source === 'place' ? 'Radar relevance' : 'Signal strength'} ${spot.signalStrength} of 5`"
        >
          <i v-for="level in 5" :key="level" :class="{ active: level <= spot.signalStrength }"></i>
        </span>
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { HuntingSpot } from '../types/radar'

/* === Props & Emits === */
defineProps<{
  spots: HuntingSpot[]
  selectedSpotId: string | null
}>()

const emit = defineEmits<{
  select: [spotId: string]
}>()
</script>

<style scoped>
.signal-deck {
  position: absolute;
  z-index: 12;
  bottom: 23px;
  left: 24px;
  width: min(440px, calc(100vw - 48px));
  pointer-events: none;
}

.signal-deck__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0 2px 8px;
  font-size: 8px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: rgba(175, 157, 149, 0.58);
}

.signal-deck__header small { font-size: inherit; }

.signal-deck__list {
  display: flex;
  gap: 7px;
  overflow-x: auto;
  padding: 1px 1px 4px;
  scrollbar-width: none;
  pointer-events: auto;
  mask-image: linear-gradient(90deg, #000 90%, transparent);
}

.signal-deck__list::-webkit-scrollbar { display: none; }

.signal-card {
  flex: 0 0 176px;
  min-height: 58px;
  display: grid;
  grid-template-columns: 23px 1fr;
  grid-template-rows: 1fr auto;
  column-gap: 8px;
  border: 1px solid rgba(194, 175, 166, 0.12);
  border-radius: 1px;
  padding: 10px 11px 8px;
  color: #aea3a0;
  background: linear-gradient(135deg, rgba(15, 14, 16, 0.91), rgba(9, 9, 11, 0.82));
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.22);
  text-align: left;
  cursor: pointer;
  transition: transform 170ms ease, border-color 170ms ease, background 170ms ease;
}

.signal-card:hover,
.signal-card:focus-visible {
  outline: 0;
  transform: translateY(-2px);
  border-color: rgba(180, 87, 84, 0.32);
}

.signal-card.is-selected {
  border-color: rgba(208, 92, 88, 0.5);
  color: #e2d6d0;
  background: linear-gradient(135deg, rgba(72, 19, 23, 0.84), rgba(13, 11, 13, 0.92));
}

.signal-card.is-hunter,
.signal-card.is-saved-place { border-color: rgba(191, 156, 108, 0.35); }

.signal-card__number {
  grid-row: 1 / 3;
  padding-top: 1px;
  font: 9px/1 var(--font-ui);
  letter-spacing: 0.08em;
  color: #754549;
}

.signal-card.is-hunter .signal-card__number,
.signal-card.is-saved-place .signal-card__number { color: #9c7c56; }
.signal-card__copy { min-width: 0; }
.signal-card__copy strong,
.signal-card__copy small { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.signal-card__copy strong { font: 500 11px/1.25 var(--font-display); letter-spacing: 0.035em; }
.signal-card__copy small { margin-top: 4px; font-size: 7px; letter-spacing: 0.11em; text-transform: uppercase; color: #746a68; }

.signal-card__meter {
  display: flex;
  gap: 3px;
  align-items: center;
  margin-top: 8px;
}

.signal-card__meter i {
  display: block;
  width: 11px;
  height: 1px;
  background: rgba(162, 143, 136, 0.16);
}

.signal-card__meter i.active { background: #a83a40; box-shadow: 0 0 5px rgba(175, 52, 59, 0.5); }
.signal-card.is-hunter .signal-card__meter i.active,
.signal-card.is-saved-place .signal-card__meter i.active { background: #ad895e; box-shadow: 0 0 5px rgba(173, 137, 94, 0.45); }

@media (max-width: 760px) {
  .signal-deck {
    left: 16px;
    bottom: 18px;
    width: calc(100vw - 32px);
  }
  .signal-deck__header { display: none; }
  .signal-card { flex-basis: 158px; min-height: 53px; }
}
</style>
