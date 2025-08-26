import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const routes: Array<RouteRecordRaw> = [
  {
    path: '/',
    name: 'Loading',
    component: () => import('@/view/Loading.vue'),
  },
  {
    path: '/panel',
    name: 'Panel',
    component: () => import('@/view/Panel.vue'),
    redirect: '/plan',
    children: [
      {
        path: '/plan/:categoryId?/:planId?',
        name: 'PlanMode',
        component: () => import('@/view/PlanModeView.vue'),
      },
      {
        path: '/schedule/:scheduleTime?/:taskId?',
        name: 'ScheduleMode',
        component: () => import('@/view/ScheduleModeView.vue'),
      }
    ]
  },
  {
    path: '/auth',
    name: 'Auth',
    component: () => import('@/view/Auth.vue'),
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
