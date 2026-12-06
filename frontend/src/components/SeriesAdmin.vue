<script setup>
import { ref, reactive, nextTick } from 'vue'
import { createSeries, updateSeries, deleteSeries } from '@/api.js'
import { SERIES_ICONS, findIcon } from '@/seriesIcons.js'

defineProps({
  series: { type: Array, required: true },
})
const emit = defineEmits(['changed'])

const EMPTY_FORM = { name: '', minValue: '', maxValue: '', color: '#1f77b4', icon: 'thermometer', unit: '' }
const FIELDS = ['name', 'minValue', 'maxValue', 'color', 'icon', 'unit']

const form = reactive({ ...EMPTY_FORM })
const errors = reactive({})
const editingId = ref(null) // null = creating a new series
const busy = ref(false)
const message = ref({ type: '', text: '' })

function clearErrors() {
  for (const field of FIELDS) errors[field] = ''
}
clearErrors()

function resetForm() {
  Object.assign(form, EMPTY_FORM)
  editingId.value = null
  clearErrors()
}

async function startEdit(s) {
  Object.assign(form, {
    name: s.name,
    minValue: s.minValue,
    maxValue: s.maxValue,
    color: s.color,
    icon: s.icon ?? '',
    unit: s.unit ?? '',
  })
  editingId.value = s.id
  clearErrors()
  message.value = { type: '', text: '' }
  await nextTick()
  document.getElementById('series-name').focus()
}

function isNumber(value) {
  return value !== '' && value !== null && Number.isFinite(Number(value))
}

// Checks the form before sending; returns true when it is valid.
function validate() {
  clearErrors()
  const name = form.name.trim()
  if (name.length < 1 || name.length > 100) errors.name = 'Podaj nazwę (od 1 do 100 znaków).'
  if (!isNumber(form.minValue)) errors.minValue = 'Podaj wartość minimalną (liczba).'
  if (!isNumber(form.maxValue)) errors.maxValue = 'Podaj wartość maksymalną (liczba).'
  if (!errors.minValue && !errors.maxValue && Number(form.minValue) >= Number(form.maxValue)) {
    errors.maxValue = 'Wartość maksymalna musi być większa niż minimalna.'
  }
  if (form.unit.trim().length > 20) errors.unit = 'Jednostka może mieć najwyżej 20 znaków.'
  return FIELDS.every((field) => !errors[field])
}

function focusFirstError() {
  const field = FIELDS.find((f) => errors[f])
  if (field) document.getElementById(`series-${field}`)?.focus()
}

async function submit() {
  message.value = { type: '', text: '' }
  if (!validate()) {
    focusFirstError()
    return
  }
  const body = {
    name: form.name.trim(),
    minValue: Number(form.minValue),
    maxValue: Number(form.maxValue),
    color: form.color,
    icon: form.icon || null,
    unit: form.unit.trim() || null,
  }
  busy.value = true
  try {
    if (editingId.value === null) {
      await createSeries(body)
      message.value = { type: 'success', text: `Utworzono serię „${body.name}”.` }
    } else {
      await updateSeries(editingId.value, body)
      message.value = { type: 'success', text: `Zapisano zmiany serii „${body.name}”.` }
    }
    resetForm()
    emit('changed')
  } catch (e) {
    if (e.status === 409) {
      message.value = {
        type: 'error',
        text: 'Nie można zmienić zakresu: istniejące wyniki wykraczają poza nowy przedział.',
      }
    } else {
      message.value = { type: 'error', text: e.message }
      // Show field errors from Problem Details next to the matching fields.
      for (const fieldError of e.fieldErrors ?? []) {
        if (FIELDS.includes(fieldError.field)) errors[fieldError.field] = fieldError.message
      }
    }
  } finally {
    busy.value = false
  }
}

async function remove(s) {
  const ok = confirm(
    `Usunąć serię „${s.name}”?\n\nZostaną usunięte także wszystkie wyniki tej serii i przypisane do niej czujniki.`,
  )
  if (!ok) return
  message.value = { type: '', text: '' }
  try {
    await deleteSeries(s.id)
    if (editingId.value === s.id) resetForm()
    message.value = { type: 'success', text: `Usunięto serię „${s.name}”.` }
    emit('changed')
  } catch (e) {
    message.value = { type: 'error', text: e.message }
  }
}

function iconLabel(value) {
  const icon = findIcon(value)
  return icon ? `${icon.label} (${icon.shape})` : 'brak'
}
</script>

<template>
  <div class="table-box">
    <table>
      <caption>
        Serie pomiarowe ({{ series.length }})
      </caption>
      <thead>
        <tr>
          <th scope="col">Nazwa</th>
          <th scope="col">Zakres</th>
          <th scope="col">Jednostka</th>
          <th scope="col">Kolor i znacznik</th>
          <th scope="col">Akcje</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="s in series" :key="s.id">
          <th scope="row">{{ s.name }}</th>
          <td>{{ s.minValue }} – {{ s.maxValue }}</td>
          <td>{{ s.unit ?? '' }}</td>
          <td>
            <span
              class="marker"
              :class="`marker-${findIcon(s.icon)?.pointStyle ?? 'none'}`"
              :style="{ background: s.color }"
              aria-hidden="true"
            ></span>
            {{ s.color }}, {{ iconLabel(s.icon) }}
          </td>
          <td class="actions">
            <button type="button" :aria-label="`Edytuj serię ${s.name}`" @click="startEdit(s)">
              Edytuj
            </button>
            <button type="button" :aria-label="`Usuń serię ${s.name}`" @click="remove(s)">Usuń</button>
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

  <form class="series-form" novalidate @submit.prevent="submit">
    <fieldset>
      <legend>{{ editingId === null ? 'Nowa seria' : 'Edycja serii' }}</legend>

      <div class="form-field">
        <label for="series-name">Nazwa</label>
        <input
          id="series-name"
          v-model="form.name"
          type="text"
          maxlength="100"
          required
          :aria-invalid="errors.name ? 'true' : 'false'"
          aria-describedby="series-name-error"
        />
        <p id="series-name-error" class="field-error">{{ errors.name }}</p>
      </div>

      <div class="row">
        <div class="form-field">
          <label for="series-minValue">Wartość minimalna</label>
          <input
            id="series-minValue"
            v-model="form.minValue"
            type="number"
            step="any"
            required
            :aria-invalid="errors.minValue ? 'true' : 'false'"
            aria-describedby="series-minValue-error"
          />
          <p id="series-minValue-error" class="field-error">{{ errors.minValue }}</p>
        </div>
        <div class="form-field">
          <label for="series-maxValue">Wartość maksymalna</label>
          <input
            id="series-maxValue"
            v-model="form.maxValue"
            type="number"
            step="any"
            required
            :aria-invalid="errors.maxValue ? 'true' : 'false'"
            aria-describedby="series-maxValue-error"
          />
          <p id="series-maxValue-error" class="field-error">{{ errors.maxValue }}</p>
        </div>
      </div>

      <div class="row">
        <div class="form-field">
          <label for="series-color">Kolor</label>
          <input
            id="series-color"
            v-model="form.color"
            type="color"
            :aria-invalid="errors.color ? 'true' : 'false'"
            aria-describedby="series-color-error"
          />
          <p id="series-color-error" class="field-error">{{ errors.color }}</p>
        </div>
        <div class="form-field">
          <label for="series-icon">Ikona (kształt punktu)</label>
          <select
            id="series-icon"
            v-model="form.icon"
            :aria-invalid="errors.icon ? 'true' : 'false'"
            aria-describedby="series-icon-error"
          >
            <option v-for="icon in SERIES_ICONS" :key="icon.value" :value="icon.value">
              {{ icon.label }} ({{ icon.shape }})
            </option>
            <option value="">Brak</option>
          </select>
          <p id="series-icon-error" class="field-error">{{ errors.icon }}</p>
        </div>
        <div class="form-field">
          <label for="series-unit">Jednostka (opcjonalnie)</label>
          <input
            id="series-unit"
            v-model="form.unit"
            type="text"
            maxlength="20"
            :aria-invalid="errors.unit ? 'true' : 'false'"
            aria-describedby="series-unit-error"
          />
          <p id="series-unit-error" class="field-error">{{ errors.unit }}</p>
        </div>
      </div>

      <button type="submit" :disabled="busy">
        {{ editingId === null ? 'Utwórz serię' : 'Zapisz zmiany' }}
      </button>
      <button v-if="editingId !== null" type="button" class="secondary" @click="resetForm">
        Anuluj edycję
      </button>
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

.actions button + button {
  margin-left: 0.4rem;
}

/* Small marker with the series color in the shape used on the chart. */
.marker {
  display: inline-block;
  width: 0.9rem;
  height: 0.9rem;
  margin-right: 0.35rem;
  vertical-align: middle;
}

.marker-circle {
  border-radius: 50%;
}

.marker-triangle {
  clip-path: polygon(50% 0, 100% 100%, 0 100%);
}

.marker-rectRot {
  transform: rotate(45deg) scale(0.8);
}

.series-form {
  margin-top: 1rem;
}

fieldset {
  border: 1px solid #ccc;
  padding: 0.75rem;
}

.row {
  display: flex;
  flex-wrap: wrap;
  gap: 0 1.5rem;
}

.secondary {
  margin-left: 0.5rem;
}
</style>
