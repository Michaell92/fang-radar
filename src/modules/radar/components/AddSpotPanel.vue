<template>
  <aside class="add-spot-panel" aria-labelledby="add-spot-title">
    <div class="add-spot-panel__header">
      <div>
        <p>Hunter field report</p>
        <h2 id="add-spot-title">Mark suspected ground</h2>
      </div>
      <button type="button" aria-label="Cancel adding spot" @click="emit('cancel')">×</button>
    </div>

    <form @submit.prevent="submitReport">
      <label>
        <span>Designation</span>
        <input v-model="name" type="text" maxlength="60" placeholder="e.g. The Unlit Door" autofocus />
      </label>
      <label>
        <span>Field notes</span>
        <textarea v-model="notes" rows="3" maxlength="240" placeholder="What did you observe?"></textarea>
      </label>
      <fieldset>
        <legend>Signal strength</legend>
        <div class="strength-picker">
          <button
            v-for="level in 5"
            :key="level"
            type="button"
            :class="{ active: level <= signalStrength }"
            :aria-label="`Set signal strength to ${level}`"
            @click="signalStrength = level as 1 | 2 | 3 | 4 | 5"
          ></button>
        </div>
        <strong>{{ signalStrength }} / 5</strong>
      </fieldset>
      <p class="coordinate-readout">{{ location.latitude.toFixed(5) }} · {{ location.longitude.toFixed(5) }}</p>
      <button class="seal-button" type="submit">Seal in the ledger</button>
    </form>
  </aside>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import type { GeoPoint, PendingSpot } from '../types/radar'

/* === Props & Emits === */
const props = defineProps<{ location: GeoPoint }>()
const emit = defineEmits<{
  cancel: []
  submit: [draft: PendingSpot]
}>()

/* === Report Draft === */
const name = ref('')
const notes = ref('')
const signalStrength = ref<1 | 2 | 3 | 4 | 5>(3)

function submitReport(): void {
  emit('submit', {
    location: props.location,
    name: name.value,
    notes: notes.value,
    signalStrength: signalStrength.value,
  })
}
</script>

<style scoped>
.add-spot-panel {
  position: absolute;
  z-index: 22;
  top: 50%;
  left: 50%;
  width: min(390px, calc(100vw - 36px));
  padding: 24px;
  transform: translate(-50%, -50%);
  border: 1px solid rgba(196, 158, 116, 0.3);
  background: linear-gradient(145deg, rgba(23, 20, 19, 0.98), rgba(9, 9, 10, 0.97));
  box-shadow: 0 40px 120px rgba(0, 0, 0, 0.68), 0 0 0 999px rgba(4, 4, 5, 0.3);
}

.add-spot-panel::before,
.add-spot-panel::after { content: ''; position: absolute; width: 20px; height: 20px; }
.add-spot-panel::before { top: 7px; left: 7px; border-top: 1px solid #96704e; border-left: 1px solid #96704e; }
.add-spot-panel::after { right: 7px; bottom: 7px; border-right: 1px solid #96704e; border-bottom: 1px solid #96704e; }

.add-spot-panel__header { display: flex; justify-content: space-between; gap: 15px; }
.add-spot-panel__header p { margin: 0; font-size: 7px; letter-spacing: 0.2em; text-transform: uppercase; color: #8d6d50; }
.add-spot-panel__header h2 { margin: 7px 0 0; font: 400 23px/1.1 var(--font-display); color: #e1d4c5; }
.add-spot-panel__header button { width: 27px; height: 27px; border: 0; color: #7e726b; background: transparent; font-size: 24px; cursor: pointer; }

form { display: grid; gap: 15px; margin-top: 23px; }
label > span,
legend { display: block; margin-bottom: 7px; font-size: 7px; letter-spacing: 0.18em; text-transform: uppercase; color: #716763; }
input,
textarea {
  width: 100%;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 0;
  outline: 0;
  padding: 11px 12px;
  color: #d4c6bd;
  background: rgba(255, 255, 255, 0.025);
  font: 11px/1.4 var(--font-ui);
  resize: none;
}
input:focus,
textarea:focus { border-color: rgba(164, 118, 78, 0.48); background: rgba(107, 74, 44, 0.05); }
input::placeholder,
textarea::placeholder { color: #5c5552; }

fieldset { display: grid; grid-template-columns: 1fr auto; align-items: center; border: 0; margin: 0; padding: 0; }
fieldset legend { grid-column: 1 / -1; }
fieldset > strong { font: 500 9px/1 var(--font-ui); color: #a98864; }
.strength-picker { display: flex; gap: 5px; }
.strength-picker button { width: 34px; height: 5px; border: 0; background: rgba(164, 139, 116, 0.12); cursor: pointer; }
.strength-picker button.active { background: #9f744e; box-shadow: 0 0 8px rgba(163, 115, 70, 0.4); }
.coordinate-readout { margin: 0; font-size: 8px; letter-spacing: 0.14em; color: #625954; }
.seal-button { height: 43px; border: 1px solid rgba(167, 118, 74, 0.48); color: #d6c0a6; background: linear-gradient(135deg, rgba(120, 79, 42, 0.28), rgba(68, 48, 30, 0.18)); font: 8px/1 var(--font-ui); letter-spacing: 0.18em; text-transform: uppercase; cursor: pointer; }
.seal-button:hover,
.seal-button:focus-visible { outline: 0; border-color: rgba(205, 155, 103, 0.72); background: rgba(117, 76, 40, 0.35); }
</style>
