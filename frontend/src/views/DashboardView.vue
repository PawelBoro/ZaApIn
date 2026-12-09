<script setup>
import { ref, computed, onMounted } from 'vue'
import { format } from 'date-fns'
import { getSeries, getMeasurements } from '@/api.js'
import SeriesChart from '@/components/SeriesChart.vue'
import MeasurementsTable from '@/components/MeasurementsTable.vue'
import FiltersPanel from '@/components/FiltersPanel.vue'

const series = ref([])
const measurements = ref([])
const status = ref('loading') // 'loading' | 'error' | 'ok'
const errorMessage = ref('')
const slowLoading = ref(false)
const hasData = ref(false) // true after the first successful load

// Filters. The range is kept as datetime-local strings (local time).
const rangeFrom = ref('')
const rangeTo = ref('')
const hiddenIds = ref([])

// Timestamp chosen in the table, highlighted on the chart (F6).
const selectedTimestamp = ref(null)

const visibleSeries = computed(() => series.value.filter((s) => !hiddenIds.value.includes(s.id)))

// Printed instead of the filter form: the active range and visible series.
const timeFormat = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'medium', timeStyle: 'short' })
const printSummary = computed(() => {
  const from = rangeFrom.value ? timeFormat.format(new Date(rangeFrom.value)) : 'początek danych'
  const to = rangeTo.value ? timeFormat.format(new Date(rangeTo.value)) : 'koniec danych'
  const names = visibleSeries.value.map((s) => `${s.name} (${s.unit})`).join(', ') || 'brak'
  return { range: `${from} – ${to}`, names }
})

function print() {
  window.print()
}

// "YYYY-MM-DDTHH:mm" in local time, as the datetime-local input expects.
function toInputValue(isoString) {
  return format(new Date(isoString), "yyyy-MM-dd'T'HH:mm")
}

// Local datetime-local value -> ISO string with Z. The input has minute
// precision, so "to" covers the whole selected minute.
function toIso(inputValue, endOfMinute = false) {
  if (!inputValue) return undefined
  const time = new Date(inputValue).getTime() + (endOfMinute ? 59_999 : 0)
  return new Date(time).toISOString()
}

// Loads series and measurements for the current range. After 3 s we tell
// the user the server may be waking up (free Render instance).
async function load() {
  status.value = 'loading'
  slowLoading.value = false
  const slowTimer = setTimeout(() => (slowLoading.value = true), 3000)
  try {
    const [seriesList, measurementList] = await Promise.all([
      getSeries(),
      getMeasurements({ from: toIso(rangeFrom.value), to: toIso(rangeTo.value, true) }),
    ])
    series.value = seriesList
    measurements.value = measurementList
    selectedTimestamp.value = null

    // First load without filters: the default range is the range of the data.
    if (!hasData.value && measurementList.length > 0) {
      rangeFrom.value = toInputValue(measurementList[0].timestamp)
      rangeTo.value = toInputValue(measurementList.at(-1).timestamp)
    }
    hasData.value = true
    status.value = 'ok'
  } catch (error) {
    errorMessage.value = error.message
    status.value = 'error'
  } finally {
    clearTimeout(slowTimer)
  }
}

function applyRange({ from, to }) {
  rangeFrom.value = from
  rangeTo.value = to
  load()
}

onMounted(load)
</script>

<template>
  <div class="title-bar">
    <h1>Dashboard</h1>
    <button v-if="hasData" type="button" @click="print">Drukuj</button>
  </div>

  <div class="status" aria-live="polite">
    <p v-if="status === 'loading'">
      Ładowanie danych…
      <template v-if="slowLoading">Budzenie serwera, to może potrwać do minuty…</template>
    </p>
    <p v-else-if="status === 'error'" class="error">
      Nie udało się pobrać danych. {{ errorMessage }}
    </p>
  </div>
  <button v-if="status === 'error'" type="button" @click="load">Spróbuj ponownie</button>

  <template v-if="hasData">
    <FiltersPanel
      v-model:hidden-ids="hiddenIds"
      :series="series"
      :from="rangeFrom"
      :to="rangeTo"
      @apply="applyRange"
    />

    <div class="print-only">
      <p>Zakres czasu: {{ printSummary.range }}</p>
      <p>Widoczne serie: {{ printSummary.names }}</p>
    </div>

    <p v-if="measurements.length === 0">Brak wyników w wybranym zakresie czasu.</p>

    <section aria-labelledby="chart-heading">
      <h2 id="chart-heading">Wykres</h2>
      <SeriesChart
        :series="series"
        :measurements="measurements"
        :hidden-ids="hiddenIds"
        :selected-timestamp="selectedTimestamp"
      />
    </section>

    <section aria-labelledby="table-heading">
      <h2 id="table-heading">Tabela</h2>
      <MeasurementsTable
        :series="visibleSeries"
        :measurements="measurements"
        :selected-timestamp="selectedTimestamp"
        @select="selectedTimestamp = $event"
      />
    </section>
  </template>
</template>

<style scoped>
.title-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
}

.error {
  color: #b00020;
}
</style>
