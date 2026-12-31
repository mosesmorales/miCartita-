import type { RouteRecordRaw } from 'vue-router'

export { contact } from './contact'
export { default as ShortNotice } from './ShortNotice.vue'

export const routes: RouteRecordRaw[] = [
  { path: '/privacidad', name: 'privacy', component: () => import('./PrivacyPage.vue') },
]
