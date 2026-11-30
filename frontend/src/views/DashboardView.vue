<script setup>
import { ref, onMounted } from 'vue'

// Temporary connection check with the backend - will be removed later.
const healthStatus = ref('sprawdzanie…')

onMounted(async () => {
  try {
    const response = await fetch('/api/health')
    const data = await response.json()
    healthStatus.value = data.status
  } catch (error) {
    healthStatus.value = 'błąd połączenia z API'
  }
})
</script>

<template>
  <h1>Dashboard</h1>
  <p>Status API: {{ healthStatus }}</p>
</template>
