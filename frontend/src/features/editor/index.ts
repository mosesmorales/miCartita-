import type { RouteRecordRaw } from 'vue-router'

export { default as LetterEditor } from './LetterEditor.vue'
export { createMemoryStorage } from './storage/memory-storage'
export type { LetterStorage } from './storage/types'

const EditorPage = () => import('./pages/EditorPage.vue')

export const routes: RouteRecordRaw[] = [
  {
    path: '/mis-cartas',
    name: 'letters',
    component: () => import('./pages/LettersPage.vue'),
  },
  { path: '/mis-cartas/nueva', name: 'letter-new', component: EditorPage },
  { path: '/mis-cartas/:id/editar', name: 'letter-edit', component: EditorPage, props: true },
]
