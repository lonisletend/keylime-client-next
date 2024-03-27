import { createRouter, createWebHistory } from "vue-router";

import Loading from "/src/components/Loading.vue";

const routes = [
  {
    path: '/',
    name: 'Loading',
    component: Loading
  },
  {
    path: '/auth',
    name: 'Auth',
    component: () => import('/src/components/Auth.vue')
  },
  {
    path: '/panel',
    name: 'Panel',
    component: () => import('/src/components/Panel.vue')
  },
  {
    path: '/example',
    name: 'Example',
    component: () => import('/src/components/example/Example.vue')
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
