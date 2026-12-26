<script setup lang="ts">
import { useAccount } from '@/features/account'

const store = useAccount()
</script>

<template>
  <header>
    <p class="brand">
      miCartita
    </p>
    <nav aria-label="Tu cuenta">
      <RouterLink v-if="store.account" class="new" :to="{ name: 'letters' }">Mis cartas</RouterLink>
      <template v-else>
        <RouterLink :to="{ name: 'sign-in' }">Entrar</RouterLink>
        <RouterLink class="new" :to="{ name: 'sign-up' }">Crear cuenta</RouterLink>
      </template>
    </nav>
  </header>
</template>

<style scoped>
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  max-width: 76rem;
  margin: 0 auto;
  padding: 0.875rem 1.25rem;
}

.brand {
  margin: 0;
  font: 500 2rem / 1.25 Caveat, cursive;
}

nav {
  display: flex;
  gap: 0.25rem;
}

a {
  display: grid;
  place-items: center;
  min-height: 2.75rem;
  padding: 0 0.875rem;
  font-weight: 600;
  text-decoration: none;
}

a:hover {
  text-decoration: underline;
  text-underline-offset: 0.25em;
}

.new {
  border: 1.5px solid currentcolor;
  border-radius: 0.5rem;
}
</style>
