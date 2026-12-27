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
    meta: { requiresAuth: true },
    children: [
      // 兼容旧链接：/plan/:categoryId/:planId -> /plan/:planId?categoryId=...
      {
        path: '/plan/:categoryId(\\d+)/:planId(\\d+)',
        redirect: (to) => ({
          name: 'PlanMode',
          params: { planId: String(to.params.planId) },
          query: { categoryId: String(to.params.categoryId) },
        }),
      },
      {
        path: '/plan/:planId(\\d+)?',
        name: 'PlanMode',
        component: () => import('@/view/PlanModeView.vue'),
      },
      // 兼容旧链接：/schedule/:scheduleTime/:taskId? -> /schedule/:taskId?date=...
      {
        path: '/schedule/:scheduleTime(\\d{9,})/:taskId(\\d+)?',
        redirect: (to) => ({
          name: 'ScheduleMode',
          params: to.params.taskId ? { taskId: String(to.params.taskId) } : {},
          query: { date: String(to.params.scheduleTime) },
        }),
      },
      {
        path: '/schedule/:taskId(\\d+)?',
        name: 'ScheduleMode',
        component: () => import('@/view/ScheduleModeView.vue'),
      },
      {
        path: '/focus',
        name: 'FocusMode',
        component: () => import('@/view/FocusView.vue'),
      },
      {
        path: '/me',
        name: 'ProfileMode',
        component: () => import('@/view/ProfileView.vue'),
      },
    ],
  },
  {
    path: '/auth',
    name: 'Auth',
    component: () => import('@/view/Auth.vue'),
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to) => {
  const requiresAuth = to.matched.some((record) => record.meta.requiresAuth)
  if (requiresAuth && !localStorage.getItem('token')) {
    return {
      name: 'Auth',
      query: to.fullPath && to.fullPath !== '/' ? { redirect: to.fullPath } : undefined,
    }
  }
  return true
})

export default router
