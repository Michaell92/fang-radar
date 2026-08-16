<template>
  <div class="city-search" :class="{ 'is-open': isOpen }" @focusout="handleFocusOut">
    <div class="city-search__field">
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <circle cx="11" cy="11" r="6.5" />
        <path d="m16 16 4 4" />
      </svg>
      <input
        v-model="query"
        type="search"
        autocomplete="off"
        spellcheck="false"
        aria-label="Search for a city"
        placeholder="Search a city to scan…"
        @focus="isOpen = query.length >= 2"
        @input="handleInput"
        @keydown.escape="isOpen = false"
      />
      <span v-if="loading" class="city-search__loader" aria-label="Searching"></span>
    </div>

    <Transition name="search-results">
      <div v-if="isOpen" class="city-search__results">
        <p class="results-eyebrow">Matching sectors</p>
        <button
          v-for="result in results"
          :key="result.id"
          type="button"
          class="city-result"
          @mousedown.prevent="selectResult(result)"
        >
          <span class="city-result__reticle" aria-hidden="true"></span>
          <span>
            <strong>{{ result.name }}</strong>
            <small>{{ [result.region, result.country].filter(Boolean).join(', ') }}</small>
          </span>
          <span class="city-result__code">{{ result.countryCode }}</span>
        </button>
        <p v-if="!loading && results.length === 0" class="empty-result">No sector found. Try a nearby city.</p>
        <p class="results-credit">Location search by Open-Meteo</p>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

import type { City } from '../types/radar'

/* === Props & Emits === */
defineProps<{
  results: City[]
  loading: boolean
}>()

const emit = defineEmits<{
  query: [value: string]
  select: [city: City]
}>()

/* === Search Interaction === */
const query = ref('')
const isOpen = ref(false)
let queryTimer: number | undefined
let closeTimer: number | undefined

function handleInput(): void {
  window.clearTimeout(queryTimer)
  isOpen.value = query.value.trim().length >= 2
  queryTimer = window.setTimeout(() => emit('query', query.value), 260)
}

function selectResult(city: City): void {
  query.value = city.name
  isOpen.value = false
  emit('select', city)
}

function handleFocusOut(): void {
  window.clearTimeout(closeTimer)
  closeTimer = window.setTimeout(() => {
    isOpen.value = false
  }, 120)
}

onBeforeUnmount(() => {
  window.clearTimeout(queryTimer)
  window.clearTimeout(closeTimer)
})
</script>

<style scoped>
.city-search {
  position: absolute;
  z-index: 30;
  top: max(86px, calc(env(safe-area-inset-top) + 72px));
  left: 50%;
  width: min(430px, calc(100vw - 48px));
  transform: translateX(-50%);
}

.city-search__field {
  height: 48px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 14px 0 16px;
  border: 1px solid rgba(193, 174, 164, 0.19);
  border-radius: 2px;
  background: linear-gradient(135deg, rgba(19, 18, 20, 0.92), rgba(9, 9, 11, 0.88));
  box-shadow: 0 18px 60px rgba(0, 0, 0, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.035);
  transition: border-color 180ms ease, box-shadow 180ms ease;
}

.city-search:focus-within .city-search__field {
  border-color: rgba(179, 91, 89, 0.48);
  box-shadow: 0 20px 70px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(117, 26, 31, 0.2);
}

.city-search__field svg {
  width: 18px;
  flex: 0 0 auto;
  fill: none;
  stroke: #9d8981;
  stroke-width: 1.5;
}

.city-search__field input {
  min-width: 0;
  flex: 1;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--bone);
  font: 12px/1 var(--font-ui);
  letter-spacing: 0.045em;
}

.city-search__field input::placeholder { color: #756b68; }
.city-search__field input::-webkit-search-cancel-button { display: none; }

.city-search__loader {
  width: 13px;
  height: 13px;
  border: 1px solid rgba(194, 159, 150, 0.2);
  border-top-color: #b95356;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.city-search__results {
  margin-top: 7px;
  padding: 10px;
  border: 1px solid rgba(193, 174, 164, 0.14);
  border-radius: 2px;
  background: rgba(10, 10, 12, 0.96);
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.55);
}

.results-eyebrow,
.results-credit {
  margin: 5px 8px 9px;
  font-size: 8px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: #6f6664;
}

.results-credit {
  margin: 10px 8px 2px;
  text-align: right;
  letter-spacing: 0.08em;
  text-transform: none;
}

.city-result {
  width: 100%;
  min-height: 54px;
  display: grid;
  grid-template-columns: 22px 1fr auto;
  align-items: center;
  gap: 10px;
  border: 0;
  border-top: 1px solid rgba(255, 255, 255, 0.045);
  padding: 8px 9px;
  color: var(--silver);
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: background 150ms ease, color 150ms ease;
}

.city-result:hover,
.city-result:focus-visible {
  outline: 0;
  background: linear-gradient(90deg, rgba(111, 26, 31, 0.2), transparent);
  color: var(--bone);
}

.city-result strong,
.city-result small { display: block; }
.city-result strong { font: 500 12px/1.25 var(--font-ui); }
.city-result small { margin-top: 3px; font-size: 9px; color: #7f7471; }
.city-result__code { font-size: 8px; letter-spacing: 0.18em; color: #655d5b; }

.city-result__reticle {
  width: 15px;
  height: 15px;
  border: 1px solid rgba(160, 65, 67, 0.55);
  border-radius: 50%;
  box-shadow: inset 0 0 0 4px rgba(155, 48, 51, 0.08);
}

.empty-result {
  margin: 16px 8px;
  color: #8a7d79;
  font-size: 11px;
}

.search-results-enter-active,
.search-results-leave-active { transition: opacity 160ms ease, transform 160ms ease; }
.search-results-enter-from,
.search-results-leave-to { opacity: 0; transform: translateY(-5px) scale(0.99); }

@keyframes spin { to { transform: rotate(360deg); } }

@media (max-width: 760px) {
  .city-search {
    top: max(72px, calc(env(safe-area-inset-top) + 62px));
    width: calc(100vw - 32px);
  }
  .city-search__field { height: 44px; }
}
</style>
