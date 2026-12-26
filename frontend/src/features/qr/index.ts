import type { RouteRecordRaw } from 'vue-router'

export { default as ThemedQr } from './ThemedQr.vue'
export { letterUrl, publicUrl } from './links'

export const routes: RouteRecordRaw[] = [
  {
    path: '/mis-cartas/:id/qr',
    name: 'letter-qr',
    component: () => import('./QrPage.vue'),
    props: true,
  },
]
