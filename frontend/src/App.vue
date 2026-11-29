<script setup>
import { RouterLink, RouterView } from 'vue-router'
</script>

<template>
  <header class="site-header">
    <p class="site-name">ZaApIn Pogoda</p>
    <nav aria-label="Nawigacja główna">
      <RouterLink to="/">Dashboard</RouterLink>
      <RouterLink to="/admin">Admin</RouterLink>
    </nav>
  </header>

  <main class="site-main">
    <RouterView />
  </main>

  <footer class="site-footer">
    <a href="https://open-meteo.com/">Weather data by Open-Meteo.com</a>
  </footer>
</template>

<style scoped>
.site-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1.5rem;
  padding: 1rem;
  background: #1e3a5f;
  color: #fff;
}

.site-name {
  margin: 0;
  font-size: 1.25rem;
  font-weight: bold;
}

nav {
  display: flex;
  gap: 1rem;
}

nav a {
  color: #fff;
}

nav a:focus-visible {
  outline-color: #fff;
}

nav a.router-link-exact-active {
  font-weight: bold;
}

.site-main {
  flex: 1;
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  padding: 1rem;
}

.site-footer {
  padding: 1rem;
  border-top: 1px solid #ddd;
  text-align: center;
  font-size: 0.875rem;
}

/* Phones: stack the site name above the navigation. */
@media (max-width: 480px) {
  .site-header {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
