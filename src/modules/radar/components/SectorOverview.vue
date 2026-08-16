<template>
  <aside class="sector-overview">
    <div class="sector-overview__ornament" aria-hidden="true">✦</div>
    <p class="eyebrow">Current observation field</p>
    <h1>{{ city.name }}</h1>
    <p class="location-line">{{ [city.region, city.country].filter(Boolean).join(' · ') }}</p>
    <p class="briefing">
      The veil is thin tonight. Select a signal to open its field dossier and reveal the shortest known trail.
    </p>
    <div class="sector-metrics">
      <div>
        <strong>{{ spotCount.toString().padStart(2, '0') }}</strong>
        <span>signals</span>
      </div>
      <div>
        <strong>{{ activeCount.toString().padStart(2, '0') }}</strong>
        <span>active</span>
      </div>
      <div>
        <strong>{{ threatLevel }}/5</strong>
        <span>threat</span>
      </div>
    </div>
    <button class="scan-button" type="button" @click="emit('scan')">
      <span aria-hidden="true"></span>
      Sweep sector again
    </button>
    <p class="fiction-note">Fictional field intelligence · do not trespass</p>
  </aside>
</template>

<script setup lang="ts">
import type { City } from '../types/radar'

/* === Props & Emits === */
defineProps<{
  city: City
  spotCount: number
  activeCount: number
  threatLevel: number
}>()

const emit = defineEmits<{ scan: [] }>()
</script>

<style scoped>
.sector-overview {
  position: absolute;
  z-index: 13;
  top: 50%;
  left: 24px;
  width: 275px;
  padding: 27px 26px 23px;
  transform: translateY(-53%);
  border: 1px solid rgba(195, 173, 162, 0.13);
  background:
    linear-gradient(135deg, rgba(20, 18, 20, 0.91), rgba(9, 9, 11, 0.89)),
    radial-gradient(circle at top, rgba(98, 29, 33, 0.22), transparent 50%);
  box-shadow: 0 28px 80px rgba(0, 0, 0, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.025);
}

.sector-overview::before,
.sector-overview::after {
  content: '';
  position: absolute;
  width: 16px;
  height: 16px;
  pointer-events: none;
}
.sector-overview::before { top: 7px; left: 7px; border-top: 1px solid rgba(184, 91, 87, 0.4); border-left: 1px solid rgba(184, 91, 87, 0.4); }
.sector-overview::after { right: 7px; bottom: 7px; border-right: 1px solid rgba(184, 91, 87, 0.3); border-bottom: 1px solid rgba(184, 91, 87, 0.3); }

.sector-overview__ornament { color: #823137; font-size: 13px; }
.eyebrow { margin: 13px 0 0; font-size: 8px; letter-spacing: 0.22em; text-transform: uppercase; color: #766c69; }
h1 { margin: 9px 0 0; font: 400 33px/1 var(--font-display); letter-spacing: 0.015em; color: #e1d5ce; }
.location-line { margin: 7px 0 0; font-size: 8px; letter-spacing: 0.16em; text-transform: uppercase; color: #916966; }
.briefing { margin: 22px 0; color: #958a86; font: 12px/1.65 var(--font-display); }

.sector-metrics {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  border-block: 1px solid rgba(255, 255, 255, 0.055);
  padding: 13px 0;
}
.sector-metrics div + div { border-left: 1px solid rgba(255, 255, 255, 0.055); padding-left: 12px; }
.sector-metrics strong,
.sector-metrics span { display: block; }
.sector-metrics strong { font: 500 12px/1 var(--font-ui); color: #c7b7b1; }
.sector-metrics span { margin-top: 5px; font-size: 7px; letter-spacing: 0.14em; text-transform: uppercase; color: #665f5d; }

.scan-button {
  width: 100%;
  height: 39px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  margin-top: 17px;
  border: 1px solid rgba(154, 55, 59, 0.36);
  color: #c5aaa4;
  background: rgba(85, 22, 26, 0.18);
  font: 8px/1 var(--font-ui);
  letter-spacing: 0.18em;
  text-transform: uppercase;
  cursor: pointer;
  transition: border-color 160ms ease, background 160ms ease, color 160ms ease;
}
.scan-button:hover,
.scan-button:focus-visible { outline: 0; border-color: rgba(205, 83, 83, 0.65); background: rgba(109, 25, 30, 0.28); color: #ead2ca; }
.scan-button span { width: 7px; height: 7px; border: 1px solid #a54b4d; border-radius: 50%; box-shadow: 0 0 8px rgba(182, 60, 64, 0.5); }
.fiction-note { margin: 14px 0 0; text-align: center; font-size: 7px; letter-spacing: 0.1em; text-transform: uppercase; color: #514d4c; }

@media (max-width: 1040px) {
  .sector-overview { display: none; }
}
</style>
