import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const routes: Array<RouteRecordRaw> = [
  {
    path: '/',
    name: 'Panel',
    component: () => import('@/view/Panel.vue'),
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
