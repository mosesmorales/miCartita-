import type { RouteRecordRaw } from 'vue-router'

export { default as DecorateButton } from './DecorateButton.vue'
export { decorate, replaceOrnaments } from './decorate'

export const routes: RouteRecordRaw[] = [
  // Only to review the decoration. Nothing links to it.
  {
    path: '/lamina-decorado',
    name: 'decorate-samples',
    component: () => import('./SamplesPage.vue'),
  },
]
