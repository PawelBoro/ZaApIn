import { createRouter, createWebHistory } from 'vue-router'
import DashboardView from '../views/DashboardView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'dashboard',
      component: DashboardView,
    },
    {
      path: '/admin',
      name: 'admin',
      // Lazy-loaded: most visitors never open the admin panel,
      // so its code is downloaded only when the route is visited.
      component: () => import('../views/AdminView.vue'),
    },
  ],
})

export default router
