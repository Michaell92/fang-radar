<template>
  <section class="place-search" :class="{ 'is-open': isOpen }" aria-label="Search places">
    <form class="place-search__field" role="search" @submit.prevent="submitSearch">
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M4 18h16M7 18V9l5-4 5 4v9M10 18v-5h4v5" />
      </svg>
      <input
        v-model="query"
        type="search"
        autocomplete="off"
        spellcheck="false"
        placeholder="Find a club, venue, restaurant…"
        aria-label="Find a specific place in the current city"
        @focus="isOpen = true"
        @keydown.escape="closeResults"
      />
      <span v-if="loading" class="place-search__loader" aria-label="Searching"></span>
      <button v-else type="submit">Find</button>
    </form>

    <Transition name="place-results">
      <div v-if="isOpen && (hasSearched || results.length > 0)" class="place-search__results">
        <div class="place-search__heading">
          <span>Places in {{ cityName }}</span>
          <button type="button" aria-label="Close place results" @click="closeResults">×</button>
        </div>
        <article v-for="place in results" :key="place.id" class="place-result">
          <span class="place-result__glyph" :class="`place-result__glyph--${place.category}`" aria-hidden="true"></span>
          <div>
            <strong>{{ place.name }}</strong>
            <small>{{ place.category.replace('-', ' ') }}<template v-if="place.address"> · {{ compactAddress(place.address) }}</template></small>
          </div>
          <button type="button" @click="markPlace(place)">Mark suspect</button>
        </article>
        <p v-if="!loading && results.length === 0" class="place-search__empty">
          No exact place found. Try its full name or category.
        </p>
        <p class="place-search__credit">Place search © OpenStreetMap contributors · runs only when submitted</p>
      </div>
    </Transition>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import type { PlaceCandidate } from '../types/radar'

/* === Props & Emits === */
defineProps<{
  cityName: string
  results: PlaceCandidate[]
  loading: boolean
}>()

const emit = defineEmits<{
  search: [query: string]
  mark: [place: PlaceCandidate]
}>()

/* === Explicit Search Interaction === */
const query = ref('')
const isOpen = ref(false)
const hasSearched = ref(false)

function submitSearch(): void {
  const trimmedQuery = query.value.trim()
  if (trimmedQuery.length < 2) return
  hasSearched.value = true
  isOpen.value = true
  emit('search', trimmedQuery)
}

function markPlace(place: PlaceCandidate): void {
  isOpen.value = false
  emit('mark', place)
}

function closeResults(): void {
  isOpen.value = false
}

function compactAddress(address: string): string {
  return address.split(',').slice(0, 2).join(', ')
}
</script>

<style scoped>
.place-search {
  position: absolute;
  z-index: 29;
  top: max(142px, calc(env(safe-area-inset-top) + 128px));
  left: 50%;
  width: min(430px, calc(100vw - 48px));
  transform: translateX(-50%);
}

.place-search__field {
  height: 38px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 7px 0 14px;
  border: 1px solid rgba(193, 174, 164, 0.1);
  background: rgba(10, 10, 12, 0.78);
  box-shadow: 0 14px 35px rgba(0, 0, 0, 0.24);
  transition: border-color 160ms ease, background 160ms ease;
}

.place-search:focus-within .place-search__field {
  border-color: rgba(172, 114, 96, 0.28);
  background: rgba(12, 11, 13, 0.92);
}

.place-search__field svg {
  width: 15px;
  flex: 0 0 auto;
  fill: none;
  stroke: #746765;
  stroke-width: 1.35;
}

.place-search__field input {
  min-width: 0;
  flex: 1;
  border: 0;
  outline: 0;
  color: #c9bdb8;
  background: transparent;
  font: 10px/1 var(--font-ui);
  letter-spacing: 0.04em;
}
.place-search__field input::placeholder { color: #625a58; }
.place-search__field input::-webkit-search-cancel-button { display: none; }

.place-search__field button {
  height: 26px;
  border: 1px solid rgba(155, 74, 72, 0.28);
  padding: 0 10px;
  color: #9e7d79;
  background: rgba(91, 24, 27, 0.15);
  font-size: 7px;
  letter-spacing: 0.13em;
  text-transform: uppercase;
  cursor: pointer;
}
.place-search__field button:hover,
.place-search__field button:focus-visible { outline: 0; color: #dbc2bb; border-color: rgba(190, 82, 79, 0.5); }

.place-search__loader {
  width: 12px;
  height: 12px;
  margin-right: 8px;
  border: 1px solid rgba(185, 147, 138, 0.18);
  border-top-color: #a94347;
  border-radius: 50%;
  animation: place-spin 0.8s linear infinite;
}

.place-search__results {
  max-height: min(360px, calc(100vh - 220px));
  overflow-y: auto;
  margin-top: 6px;
  border: 1px solid rgba(193, 174, 164, 0.13);
  padding: 9px;
  background: rgba(9, 9, 11, 0.97);
  box-shadow: 0 25px 70px rgba(0, 0, 0, 0.52);
  scrollbar-width: thin;
  scrollbar-color: #4d292b transparent;
}

.place-search__heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 3px 7px 9px;
  font-size: 7px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #6f6562;
}
.place-search__heading button { border: 0; color: #766c69; background: transparent; font-size: 17px; cursor: pointer; }

.place-result {
  min-height: 55px;
  display: grid;
  grid-template-columns: 21px minmax(0, 1fr) auto;
  align-items: center;
  gap: 9px;
  border-top: 1px solid rgba(255, 255, 255, 0.045);
  padding: 8px 7px;
}
.place-result__glyph { width: 14px; height: 14px; border: 1px solid #794044; border-radius: 50%; box-shadow: inset 0 0 0 4px rgba(124, 40, 45, 0.12); }
.place-result__glyph--nightclub,
.place-result__glyph--music-venue { border-color: #ba4b51; box-shadow: inset 0 0 0 4px rgba(175, 48, 56, 0.18), 0 0 8px rgba(176, 46, 54, 0.25); }
.place-result__glyph--restaurant,
.place-result__glyph--bar { border-color: #9d795f; }
.place-result div { min-width: 0; }
.place-result strong,
.place-result small { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.place-result strong { color: #c9bcb7; font: 500 11px/1.25 var(--font-ui); }
.place-result small { margin-top: 4px; color: #6f6663; font-size: 8px; text-transform: capitalize; }
.place-result > button { border: 1px solid rgba(157, 76, 73, 0.3); padding: 7px 8px; color: #a77f7b; background: rgba(91, 24, 27, 0.12); font-size: 7px; letter-spacing: 0.1em; text-transform: uppercase; cursor: pointer; }
.place-result > button:hover,
.place-result > button:focus-visible { outline: 0; color: #e0c5bd; border-color: rgba(192, 79, 77, 0.55); }
.place-search__empty { margin: 18px 8px; color: #7b706d; font-size: 10px; }
.place-search__credit { margin: 9px 7px 2px; text-align: right; color: #504b49; font-size: 7px; letter-spacing: 0.04em; }

.place-results-enter-active,
.place-results-leave-active { transition: opacity 160ms ease, transform 160ms ease; }
.place-results-enter-from,
.place-results-leave-to { opacity: 0; transform: translateY(-4px); }
@keyframes place-spin { to { transform: rotate(360deg); } }

@media (max-width: 760px) {
  .place-search {
    top: max(122px, calc(env(safe-area-inset-top) + 112px));
    width: calc(100vw - 32px);
  }
  .place-search__field { height: 36px; }
  .place-search__results { max-height: calc(100vh - 180px); }
  .place-result { grid-template-columns: 18px minmax(0, 1fr) auto; }
  .place-result > button { padding-inline: 6px; }
}

@media (prefers-reduced-motion: reduce) {
  .place-search__loader { animation: none; }
}
</style>
