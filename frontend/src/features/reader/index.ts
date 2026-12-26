import type { RouteRecordRaw } from 'vue-router'

export const routes: RouteRecordRaw[] = [
  { path: '/c/:slug', name: 'letter', component: () => import('./LetterPage.vue') },
]
