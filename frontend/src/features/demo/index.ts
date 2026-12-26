import type { RouteRecordRaw } from 'vue-router'

export const routes: RouteRecordRaw[] = [
  { path: '/demo', name: 'demo', component: () => import('./DemoPage.vue') },
  { path: '/demo/editor', name: 'demo-editor', component: () => import('./TryPage.vue') },
]
