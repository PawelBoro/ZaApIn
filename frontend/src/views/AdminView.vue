<script setup>
import { ref, watch } from 'vue'
import { isLoggedIn, session, logout } from '@/auth.js'
import { getSeries } from '@/api.js'
import LoginForm from '@/components/LoginForm.vue'
import SeriesAdmin from '@/components/SeriesAdmin.vue'
import SensorsAdmin from '@/components/SensorsAdmin.vue'
import PasswordForm from '@/components/PasswordForm.vue'

// The series list is shared by the series and sensors sections.
const series = ref([])
const loadError = ref('')

async function loadSeries() {
  loadError.value = ''
  try {
    series.value = await getSeries()
  } catch (e) {
    loadError.value = `Nie udało się pobrać serii. ${e.message}`
  }
}

// Load after logging in (and at once when the session is still active).
watch(isLoggedIn, (loggedIn) => loggedIn && loadSeries(), { immediate: true })
</script>

<template>
  <h1>Panel administratora</h1>

  <LoginForm v-if="!isLoggedIn" />

  <template v-else>
    <div class="admin-bar">
      <p>Zalogowano jako <strong>{{ session.username }}</strong></p>
      <button type="button" @click="logout">Wyloguj</button>
    </div>

    <div aria-live="polite">
      <p v-if="loadError" class="msg-error">
        {{ loadError }}
        <button type="button" @click="loadSeries">Spróbuj ponownie</button>
      </p>
    </div>

    <!-- Sections one below another: simpler than tabs and easy to scan. -->
    <section aria-labelledby="series-heading">
      <h2 id="series-heading">Serie</h2>
      <SeriesAdmin :series="series" @changed="loadSeries" />
    </section>

    <section aria-labelledby="sensors-heading">
      <h2 id="sensors-heading">Czujniki</h2>
      <SensorsAdmin :series="series" />
    </section>

    <section aria-labelledby="account-heading">
      <h2 id="account-heading">Konto</h2>
      <PasswordForm />
    </section>
  </template>
</template>

<style scoped>
.admin-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
  padding: 0.5rem 0.75rem;
  background: #f0f3f7;
  border: 1px solid #d5dbe3;
}

.admin-bar p {
  margin: 0;
}

section {
  margin-top: 1.5rem;
}
</style>
