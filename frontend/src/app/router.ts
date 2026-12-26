import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import HomePage from './HomePage.vue'
import NotFoundPage from './NotFoundPage.vue'

// Each feature publishes its routes in its own index.ts. Adding a page never touches this file.
const features = import.meta.glob<{ routes: RouteRecordRaw[] }>('../features/*/index.ts', {
  eager: true,
})

export const routes: RouteRecordRaw[] = [
  { path: '/', name: 'home', component: HomePage },
  ...Object.values(features).flatMap((feature) => feature.routes),
  { path: '/:path(.*)*', name: 'not-found', component: NotFoundPage },
]

export const router = createRouter({ history: createWebHistory(), routes })
