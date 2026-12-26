import type { RouteRecordRaw } from 'vue-router'

export { useAccount } from './account'
export { signInPath } from './next'

const AccountPage = () => import('./AccountPage.vue')

// Both open the same page, so going from one to the other only changes the sheet of paper.
export const routes: RouteRecordRaw[] = [
  { path: '/entrar', name: 'sign-in', component: AccountPage, props: { mode: 'sign-in' } },
  { path: '/crear-cuenta', name: 'sign-up', component: AccountPage, props: { mode: 'sign-up' } },
]
