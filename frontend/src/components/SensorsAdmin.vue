<script setup>
import { ref, reactive, watch, nextTick } from 'vue'
import { getSensors, createSensor, deleteSensor } from '@/api.js'

const props = defineProps({
  series: { type: Array, required: true },
})

const sensors = ref([])
const form = reactive({ name: '', seriesId: '' })
const errors = reactive({ name: '', seriesId: '' })
const busy = ref(false)
const message = ref({ type: '', text: '' })
// The new sensor with its API key. The key is shown once and dropped on "Gotowe".
const created = ref(null)
const copyMessage = ref('')
const keyBox = ref(null)

const timeFormat = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'medium', timeStyle: 'short' })

function formatTime(iso) {
  return iso ? timeFormat.format(new Date(iso)) : 'brak'
}

function seriesName(id) {
  return props.series.find((s) => s.id === id)?.name ?? `seria ${id}`
}

async function loadSensors() {
  try {
    sensors.value = await getSensors()
  } catch (e) {
    message.value = { type: 'error', text: `Nie udało się pobrać czujników. ${e.message}` }
  }
}

// Deleting a series also deletes its sensors, so reload when series change.
watch(() => props.series, loadSensors, { immediate: true })

function validate() {
  errors.name = ''
  errors.seriesId = ''
  const name = form.name.trim()
  if (name.length < 1 || name.length > 100) errors.name = 'Podaj nazwę (od 1 do 100 znaków).'
  if (form.seriesId === '') errors.seriesId = 'Wybierz serię.'
  return !errors.name && !errors.seriesId
}

async function submit() {
  message.value = { type: '', text: '' }
  if (!validate()) {
    document.getElementById(errors.name ? 'sensor-name' : 'sensor-series').focus()
    return
  }
  busy.value = true
  try {
    const sensor = await createSensor({ name: form.name.trim(), seriesId: form.seriesId })
    created.value = { name: sensor.name, apiKey: sensor.apiKey }
    copyMessage.value = ''
    form.name = ''
    form.seriesId = ''
    await loadSensors()
    // Move focus to the key, so keyboard and screen reader users notice it.
    await nextTick()
    keyBox.value.focus()
  } catch (e) {
    message.value = { type: 'error', text: e.message }
    for (const fieldError of e.fieldErrors ?? []) {
      if (fieldError.field in errors) errors[fieldError.field] = fieldError.message
    }
  } finally {
    busy.value = false
  }
}

async function copyKey() {
  try {
    await navigator.clipboard.writeText(created.value.apiKey)
    copyMessage.value = 'Skopiowano klucz do schowka.'
  } catch {
    document.getElementById('sensor-api-key').select()
    copyMessage.value = 'Nie udało się skopiować – klucz jest zaznaczony, skopiuj go ręcznie (Ctrl+C).'
  }
}

function done() {
  created.value = null
  copyMessage.value = ''
  message.value = { type: 'success', text: 'Czujnik zarejestrowany.' }
}

async function remove(sensor) {
  const ok = confirm(
    `Wyrejestrować czujnik „${sensor.name}”?\n\nKlucz przestanie działać natychmiast, zebrane wyniki zostaną.`,
  )
  if (!ok) return
  message.value = { type: '', text: '' }
  try {
    await deleteSensor(sensor.id)
    message.value = { type: 'success', text: `Wyrejestrowano czujnik „${sensor.name}”.` }
    await loadSensors()
  } catch (e) {
    message.value = { type: 'error', text: e.message }
  }
}
</script>

<template>
  <div class="table-box">
    <table>
      <caption>
        Zarejestrowane czujniki ({{ sensors.length }})
      </caption>
      <thead>
        <tr>
          <th scope="col">Nazwa</th>
          <th scope="col">Seria</th>
          <th scope="col">Zarejestrowany</th>
          <th scope="col">Ostatni wynik</th>
          <th scope="col">Akcje</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="sensor in sensors" :key="sensor.id">
          <th scope="row">{{ sensor.name }}</th>
          <td>{{ seriesName(sensor.seriesId) }}</td>
          <td>{{ formatTime(sensor.createdAt) }}</td>
          <td>{{ formatTime(sensor.lastMeasurementAt) }}</td>
          <td>
            <button
              type="button"
              :aria-label="`Wyrejestruj czujnik ${sensor.name}`"
              @click="remove(sensor)"
            >
              Wyrejestruj
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>

  <div aria-live="polite">
    <p v-if="message.text" :class="message.type === 'success' ? 'msg-success' : 'msg-error'">
      {{ message.text }}
    </p>
  </div>

  <div v-if="created" ref="keyBox" class="key-box" tabindex="-1" aria-labelledby="key-heading">
    <h3 id="key-heading">Klucz API czujnika „{{ created.name }}”</h3>
    <p class="key-warning"><strong>Klucz jest pokazywany tylko raz – zapisz go teraz.</strong></p>
    <div class="form-field">
      <label for="sensor-api-key">Klucz API</label>
      <input id="sensor-api-key" :value="created.apiKey" type="text" readonly class="key-input" />
    </div>
    <button type="button" @click="copyKey">Kopiuj</button>
    <button type="button" class="secondary" @click="done">Gotowe</button>
    <p aria-live="polite" class="msg-success">{{ copyMessage }}</p>
  </div>

  <form v-else class="sensor-form" novalidate @submit.prevent="submit">
    <fieldset>
      <legend>Rejestracja czujnika</legend>
      <div class="form-field">
        <label for="sensor-name">Nazwa</label>
        <input
          id="sensor-name"
          v-model="form.name"
          type="text"
          maxlength="100"
          required
          :aria-invalid="errors.name ? 'true' : 'false'"
          aria-describedby="sensor-name-error"
        />
        <p id="sensor-name-error" class="field-error">{{ errors.name }}</p>
      </div>
      <div class="form-field">
        <label for="sensor-series">Seria</label>
        <select
          id="sensor-series"
          v-model="form.seriesId"
          required
          :aria-invalid="errors.seriesId ? 'true' : 'false'"
          aria-describedby="sensor-series-error"
        >
          <option value="">– wybierz serię –</option>
          <option v-for="s in series" :key="s.id" :value="s.id">{{ s.name }}</option>
        </select>
        <p id="sensor-series-error" class="field-error">{{ errors.seriesId }}</p>
      </div>
      <button type="submit" :disabled="busy">Zarejestruj czujnik</button>
    </fieldset>
  </form>
</template>

<style scoped>
.table-box {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
}

caption {
  text-align: left;
  font-weight: bold;
  padding: 0.4rem 0;
}

th,
td {
  padding: 0.35rem 0.6rem;
  border-bottom: 1px solid #e0e0e0;
  text-align: left;
  white-space: nowrap;
}

thead th {
  background: #f0f3f7;
}

.sensor-form {
  margin-top: 1rem;
}

fieldset {
  border: 1px solid #ccc;
  padding: 0.75rem;
}

.key-box {
  margin-top: 1rem;
  padding: 0.75rem 1rem;
  border: 2px solid #b26a00;
  background: #fff6e0;
}

.key-box h3 {
  margin-top: 0;
}

.key-warning {
  color: #7a4500;
}

.key-input {
  width: 100%;
  font-family: monospace;
}

.secondary {
  margin-left: 0.5rem;
}
</style>
