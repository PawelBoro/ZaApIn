<script setup>
import { ref } from 'vue'
import { login, session } from '@/auth.js'

const username = ref('')
const password = ref('')
const busy = ref(false)
const error = ref('')

async function submit() {
  busy.value = true
  error.value = ''
  try {
    await login(username.value, password.value)
    password.value = ''
  } catch (e) {
    error.value = e.status === 401 ? 'Nieprawidłowy login lub hasło.' : e.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <form class="login-form" @submit.prevent="submit">
    <h2>Logowanie</h2>
    <div aria-live="polite">
      <p v-if="error" class="msg-error">{{ error }}</p>
      <p v-else-if="session.message" class="msg-error">{{ session.message }}</p>
    </div>

    <div class="form-field">
      <label for="login-username">Login</label>
      <input id="login-username" v-model="username" type="text" autocomplete="username" required />
    </div>
    <div class="form-field">
      <label for="login-password">Hasło</label>
      <input
        id="login-password"
        v-model="password"
        type="password"
        autocomplete="current-password"
        required
      />
    </div>
    <button type="submit" :disabled="busy">{{ busy ? 'Logowanie…' : 'Zaloguj' }}</button>
  </form>
</template>

<style scoped>
.login-form {
  max-width: 320px;
}
</style>
