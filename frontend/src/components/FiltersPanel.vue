<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  series: { type: Array, required: true },
  hiddenIds: { type: Array, required: true },
  // Values for the datetime-local inputs ("YYYY-MM-DDTHH:mm", local time).
  from: { type: String, default: '' },
  to: { type: String, default: '' },
})

const emit = defineEmits(['apply', 'update:hiddenIds'])

const fromInput = ref(props.from)
const toInput = ref(props.to)
const rangeError = ref('')

// The default range arrives after the first load, so follow the props.
watch(() => props.from, (value) => (fromInput.value = value))
watch(() => props.to, (value) => (toInput.value = value))

function submit() {
  if (fromInput.value && toInput.value && fromInput.value > toInput.value) {
    rangeError.value = 'Data „do” nie może być wcześniejsza niż data „od”.'
    return
  }
  rangeError.value = ''
  emit('apply', { from: fromInput.value, to: toInput.value })
}

function toggleSeries(id, visible) {
  const hidden = props.hiddenIds.filter((hiddenId) => hiddenId !== id)
  if (!visible) hidden.push(id)
  emit('update:hiddenIds', hidden)
}
</script>

<template>
  <form class="filters" novalidate @submit.prevent="submit">
    <fieldset>
      <legend>Zakres czasu</legend>
      <div class="field">
        <label for="filter-from">Od</label>
        <input id="filter-from" v-model="fromInput" type="datetime-local" />
      </div>
      <div class="field">
        <label for="filter-to">Do</label>
        <input
          id="filter-to"
          v-model="toInput"
          type="datetime-local"
          :aria-invalid="rangeError ? 'true' : 'false'"
          aria-describedby="filter-to-error"
        />
        <p id="filter-to-error" class="field-error" aria-live="polite">{{ rangeError }}</p>
      </div>
      <button type="submit">Pokaż</button>
    </fieldset>

    <fieldset>
      <legend>Serie</legend>
      <div v-for="s in series" :key="s.id" class="checkbox">
        <input
          :id="`filter-series-${s.id}`"
          type="checkbox"
          :checked="!hiddenIds.includes(s.id)"
          @change="toggleSeries(s.id, $event.target.checked)"
        />
        <label :for="`filter-series-${s.id}`">
          <span class="swatch" :style="{ background: s.color }" aria-hidden="true"></span>
          {{ s.name }} ({{ s.unit }})
        </label>
      </div>
    </fieldset>
  </form>
</template>

<style scoped>
.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  margin-bottom: 1rem;
}

fieldset {
  flex: 1 1 280px;
  border: 1px solid #ccc;
  padding: 0.75rem;
}

.field {
  margin-bottom: 0.5rem;
}

.field label {
  display: block;
  font-weight: bold;
}

.field-error {
  margin: 0.25rem 0 0;
  min-height: 1.2em;
  color: #b00020;
}

.checkbox {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin-bottom: 0.25rem;
}

.swatch {
  display: inline-block;
  width: 0.8rem;
  height: 0.8rem;
  margin-right: 0.2rem;
  border-radius: 2px;
}
</style>
