<template>
  <header class="radar-header">
    <div class="brand-lockup" aria-label="Fang Radar">
      <div class="brand-mark" aria-hidden="true">
        <span></span>
        <span></span>
      </div>
      <div>
        <p class="brand-name">Fang Radar</p>
        <p class="brand-subtitle">Nocturnal field unit</p>
      </div>
    </div>

    <div class="sector-readout">
      <span class="sector-readout__label">Sector</span>
      <strong>{{ city.name }}</strong>
      <span>{{ city.countryCode }}</span>
    </div>

    <button class="scan-status" type="button" :class="{ 'is-scanning': scanning }" @click="emit('scan')">
      <span class="scan-status__dot" aria-hidden="true"></span>
      <span>
        <small>{{ scanning ? 'Sweeping sector' : 'Radar standing by' }}</small>
        <strong>{{ activeSignals }} active / threat {{ threatLevel }}</strong>
      </span>
    </button>
  </header>
</template>

<script setup lang="ts">
import type { City } from '../types/radar'

/* === Props & Emits === */
defineProps<{
  city: City
  activeSignals: number
  threatLevel: number
  scanning: boolean
}>()

const emit = defineEmits<{
  scan: []
}>()
</script>

<style scoped>
.radar-header {
  position: absolute;
  z-index: 20;
  top: 0;
  left: 0;
  right: 0;
  height: 78px;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  padding: max(14px, env(safe-area-inset-top)) 24px 12px;
  pointer-events: none;
  background: linear-gradient(180deg, rgba(7, 7, 9, 0.95) 0%, rgba(7, 7, 9, 0.72) 58%, transparent 100%);
}

.brand-lockup,
.scan-status,
.sector-readout {
  pointer-events: auto;
}

.brand-lockup {
  display: flex;
  align-items: center;
  gap: 13px;
}

.brand-mark {
  position: relative;
  width: 35px;
  height: 42px;
  border: 1px solid rgba(204, 164, 145, 0.35);
  border-radius: 50% 50% 48% 48%;
  transform: rotate(45deg);
  box-shadow: inset 0 0 14px rgba(131, 22, 29, 0.25), 0 0 22px rgba(131, 22, 29, 0.16);
}

.brand-mark::before,
.brand-mark::after {
  content: '';
  position: absolute;
  background: #d5c0b3;
  width: 4px;
  height: 17px;
  top: 10px;
  clip-path: polygon(0 0, 100% 0, 50% 100%);
  filter: drop-shadow(0 0 4px rgba(229, 180, 170, 0.45));
}

.brand-mark::before { left: 9px; }
.brand-mark::after { right: 9px; }

.brand-mark span {
  position: absolute;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--blood-bright);
  top: 11px;
  box-shadow: 0 0 8px var(--blood-bright);
}

.brand-mark span:first-child { left: 7px; }
.brand-mark span:last-child { right: 7px; }

.brand-name {
  margin: 0;
  font-family: var(--font-display);
  font-size: 18px;
  line-height: 1;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--bone);
}

.brand-subtitle {
  margin: 6px 0 0;
  font-size: 9px;
  letter-spacing: 0.25em;
  text-transform: uppercase;
  color: var(--silver-dim);
}

.sector-readout {
  text-align: center;
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 8px;
  color: var(--silver);
}

.sector-readout__label,
.sector-readout > span:last-child {
  font-size: 9px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--silver-dim);
}

.sector-readout strong {
  font-family: var(--font-display);
  font-size: 15px;
  font-weight: 500;
  letter-spacing: 0.06em;
}

.scan-status {
  justify-self: end;
  display: flex;
  align-items: center;
  gap: 10px;
  border: 0;
  padding: 7px 0;
  color: var(--silver);
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.scan-status small,
.scan-status strong {
  display: block;
  text-transform: uppercase;
}

.scan-status small {
  font-size: 8px;
  letter-spacing: 0.19em;
  color: var(--silver-dim);
}

.scan-status strong {
  margin-top: 4px;
  font-size: 9px;
  letter-spacing: 0.12em;
  font-weight: 500;
}

.scan-status__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #7e2529;
  box-shadow: 0 0 0 5px rgba(126, 37, 41, 0.08), 0 0 12px rgba(184, 48, 56, 0.6);
}

.scan-status.is-scanning .scan-status__dot {
  animation: status-pulse 1.1s ease-out infinite;
  background: var(--blood-bright);
}

@keyframes status-pulse {
  50% { box-shadow: 0 0 0 9px rgba(153, 35, 42, 0), 0 0 18px rgba(205, 56, 65, 0.85); }
}

@media (max-width: 760px) {
  .radar-header {
    height: 66px;
    grid-template-columns: 1fr auto;
    padding-inline: 16px;
  }

  .brand-name { font-size: 15px; }
  .brand-subtitle { display: none; }
  .brand-mark { width: 29px; height: 34px; }
  .brand-mark::before,
  .brand-mark::after { top: 8px; height: 14px; }
  .brand-mark span { top: 9px; }
  .sector-readout { display: none; }
  .scan-status strong { display: none; }
}
</style>
