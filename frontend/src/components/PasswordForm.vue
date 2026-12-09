<script setup>
import { ref, reactive } from 'vue'
import { changePassword } from '@/api.js'

const MIN_LENGTH = 8
const FIELDS = ['current', 'new', 'repeat']

const form = reactive({ current: '', new: '', repeat: '' })
const errors = reactive({ current: '', new: '', repeat: '' })
const busy = ref(false)
const message = ref({ type: '', text: '' })

function validate() {
  errors.current = form.current ? '' : 'Podaj obecne hasło.'
  errors.new = form.new.length >= MIN_LENGTH ? '' : `Nowe hasło musi mieć co najmniej ${MIN_LENGTH} znaków.`
  errors.repeat = form.repeat === form.new ? '' : 'Hasła nie są takie same.'
  return FIELDS.every((field) => !errors[field])
}

async function submit() {
  message.value = { type: '', text: '' }
  if (!validate()) {
    document.getElementById(`password-${FIELDS.find((f) => errors[f])}`).focus()
    return
  }
  busy.value = true
  try {
    await changePassword(form.current, form.new)
    Object.assign(form, { current: '', new: '', repeat: '' })
    message.value = { type: 'success', text: 'Hasło zostało zmienione.' }
  } catch (e) {
    if (e.status === 403) {
      errors.current = 'Obecne hasło jest nieprawidłowe.'
      document.getElementById('password-current').focus()
    } else {
      message.value = { type: 'error', text: e.message }
    }
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <form class="password-form" novalidate @submit.prevent="submit">
    <fieldset>
      <legend>Zmiana hasła</legend>
      <div class="form-grid">
        <div class="form-field">
          <label for="password-current">Obecne hasło</label>
          <input
            id="password-current"
            v-model="form.current"
            type="password"
            autocomplete="current-password"
            required
            :aria-invalid="errors.current ? 'true' : 'false'"
            aria-describedby="password-current-error"
          />
          <p id="password-current-error" class="field-error">{{ errors.current }}</p>
        </div>
        <div class="form-field">
          <label for="password-new">Nowe hasło (co najmniej {{ MIN_LENGTH }} znaków)</label>
          <input
            id="password-new"
            v-model="form.new"
            type="password"
            autocomplete="new-password"
            required
            :minlength="MIN_LENGTH"
            :aria-invalid="errors.new ? 'true' : 'false'"
            aria-describedby="password-new-error"
          />
          <p id="password-new-error" class="field-error">{{ errors.new }}</p>
        </div>
        <div class="form-field">
          <label for="password-repeat">Powtórz nowe hasło</label>
          <input
            id="password-repeat"
            v-model="form.repeat"
            type="password"
            autocomplete="new-password"
            required
            :aria-invalid="errors.repeat ? 'true' : 'false'"
            aria-describedby="password-repeat-error"
          />
          <p id="password-repeat-error" class="field-error">{{ errors.repeat }}</p>
        </div>
      </div>
      <button type="submit" :disabled="busy">Zmień hasło</button>
    </fieldset>
    <div aria-live="polite">
      <p v-if="message.text" :class="message.type === 'success' ? 'msg-success' : 'msg-error'">
        {{ message.text }}
      </p>
    </div>
  </form>
</template>

<style scoped>
fieldset {
  border: 1px solid #ccc;
  padding: 0.75rem;
}
</style>
