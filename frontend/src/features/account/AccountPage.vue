<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { contact, ShortNotice } from '@/features/privacy'
import { LetterInEnvelope } from '@/shared/envelope'
import { getTheme } from '@/shared/themes'
import { useAccount } from './account'
import AccountForm from './AccountForm.vue'
import { pageAfter } from './next'

const props = defineProps<{ mode: 'sign-in' | 'sign-up' }>()

/** What LetterInEnvelope takes to put the sheet away, and then to close the envelope. */
const PUT_AWAY_MS = 420
const CLOSE_MS = 1250

const TITLES = { 'sign-in': 'Entra a tus cartas', 'sign-up': 'Crea tu cuenta' }

const route = useRoute()
const router = useRouter()
const store = useAccount()
const kit = getTheme('flores-prensadas', 1)

/** What the sheet says. It changes while the sheet is inside the envelope. */
const shown = ref(props.mode)
const state = ref<'sealed' | 'inside' | 'out'>('inside')
const shaking = ref(false)
const name = ref('')
const email = ref('')
const heading = useTemplateRef('heading')

const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, calm ? 0 : ms))

const siteTitle = document.title
watch(shown, (mode) => (document.title = `${TITLES[mode]} · miCartita`), { immediate: true })
onBeforeUnmount(() => (document.title = siteTitle))

onMounted(async () => {
  requestAnimationFrame(() => (state.value = 'out'))
  await store.load()
  if (store.account && state.value !== 'sealed') await leave()
})

watch(
  () => props.mode,
  async (mode) => {
    state.value = 'inside'
    await pause(PUT_AWAY_MS)
    shown.value = mode
    state.value = 'out'
    await nextTick()
    heading.value?.focus({ preventScroll: true })
  },
)

async function close() {
  state.value = 'sealed'
  await pause(CLOSE_MS)
  await leave()
}

async function leave() {
  await router.replace(pageAfter(route.query.next))
}
</script>

<template>
  <main class="page">
    <RouterLink class="brand" :to="{ name: 'home' }">miCartita</RouterLink>

    <LetterInEnvelope class="letter" :class="{ shaking }" :theme="kit" :state="state">
      <div class="content" @animationend.self="shaking = false">
        <h1 ref="heading" tabindex="-1">
          {{ TITLES[shown] }}
        </h1>
        <p class="intro">
          <template v-if="shown === 'sign-up'">
            Aquí se guardan tus cartas y el QR de cada una.
          </template>
          <template v-else>
            Tus borradores y tus cartas publicadas te esperan adentro.
          </template>
        </p>

        <AccountForm
          :key="shown"
          v-model:name="name"
          v-model:email="email"
          :mode="shown"
          @done="close"
          @refused="shaking = true"
        />

        <template v-if="shown === 'sign-up'">
          <p class="note">
            Tu correo solo sirve para tu cuenta. No mandamos publicidad.
          </p>
          <ShortNotice />
          <p class="switch">
            ¿Ya tienes cuenta?
            <RouterLink :to="{ name: 'sign-in', query: route.query }">Entra</RouterLink>
          </p>
        </template>
        <template v-else>
          <p class="switch">
            ¿Todavía no tienes cuenta?
            <RouterLink :to="{ name: 'sign-up', query: route.query }">Crea una</RouterLink>
          </p>
          <details>
            <summary>¿Olvidaste tu contraseña?</summary>
            <p v-if="contact">
              Todavía no se puede cambiar desde aquí. Escribe a
              <a :href="`mailto:${contact.email}`">{{ contact.email }}</a> desde el correo de tu
              cuenta y te ayudamos.
            </p>
            <p v-else>
              Todavía no se puede cambiar desde aquí. Pídele una nueva a quien administra miCartita.
            </p>
          </details>
          <p class="switch">
            <RouterLink :to="{ name: 'privacy' }">Aviso de privacidad</RouterLink>
          </p>
        </template>
      </div>

      <template #nook>
        <img class="flower" :src="kit.stickerUrls.margarita" alt="" />
      </template>

      <template #written>
        <p class="sender">
          <span v-if="shown === 'sign-up' ? name.trim() : email.trim()">
            De: {{ shown === 'sign-up' ? name : email }}
          </span>
        </p>
      </template>
    </LetterInEnvelope>

    <p class="status" role="status">
      {{ state === 'sealed' ? 'Listo. Abriendo tus cartas…' : '' }}
    </p>
  </main>
</template>

<style scoped>
.page {
  display: grid;
  align-content: start;
  gap: 1rem;
  min-height: 100svh;
  padding: 1rem 0.75rem 2rem;
  overflow-x: clip;
  background: radial-gradient(110% 75% at 30% 12%, #f4eee4, transparent) no-repeat;
}

.brand {
  justify-self: start;
  padding: 0 0.5rem;
  font: 500 2rem / 1.25 Caveat, cursive;
  text-decoration: none;
}

.letter {
  width: min(100%, 27rem);
  margin: 0 auto;
}

.content {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;
  padding: 1.75rem 1.5rem 0.5rem;
}

h1 {
  margin: 0;
  font: 500 2.75rem / 1 Caveat, cursive;
  outline: none;
}

.intro {
  margin: -0.5rem 0 0.25rem;
}

.note,
.switch {
  margin: 0;
  font-size: 0.9375rem;
}

.switch a {
  font-weight: 600;
}

summary {
  font-size: 0.9375rem;
  text-decoration: underline;
  text-underline-offset: 0.2em;
  cursor: pointer;
}

details p {
  margin: 0.375rem 0 0;
  font-size: 0.9375rem;
}

.flower {
  position: absolute;
  top: 4%;
  left: 50%;
  width: 24%;
  translate: -50%;
  rotate: -8deg;
}

/* On the lower flap of the envelope, where the sender goes. */
.sender {
  position: absolute;
  right: 14%;
  bottom: 7%;
  left: 14%;
  margin: 0;
  overflow: hidden;
  font: 500 1.625rem / 1.3 Caveat, cursive;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.status {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

@media (prefers-reduced-motion: no-preference) {
  .shaking .content {
    animation: shake 360ms;
  }
}

@keyframes shake {
  20%,
  60% {
    transform: translateX(-6px);
  }
  40%,
  80% {
    transform: translateX(6px);
  }
}
</style>
