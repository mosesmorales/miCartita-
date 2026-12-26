import { defineAsyncComponent } from 'vue'
import type { RouteRecordRaw } from 'vue-router'

export const routes: RouteRecordRaw[] = [
  { path: '/c/:slug', name: 'letter', component: () => import('./LetterPage.vue'), props: true },
]

/** The envelope that opens and leaves the letter. It downloads when it is first shown. */
export const LetterReveal = defineAsyncComponent(() => import('./LetterReveal.vue'))
