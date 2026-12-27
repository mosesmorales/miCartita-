<script setup lang="ts">
import { onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useRouter } from 'vue-router'

import { signInPath, useAccount } from '@/features/account'

import EditorIcon from '../components/EditorIcon.vue'
import LetterEditor from '../LetterEditor.vue'
import { createApiStorage } from '../storage/api-storage'
import type { LetterStorage } from '../storage/types'

const props = defineProps<{ id?: string }>()

const router = useRouter()
const store = useAccount()

const storage = shallowRef<LetterStorage>()

let left = false
onBeforeUnmount(() => (left = true))

/** Nobody writes a letter that could not be saved. Whoever used this device last starts right
 * away, also without a connection, while the page finds out if the session is still open. */
async function prepare() {
  if (store.owner) storage.value = createApiStorage(store.owner)
  await store.load()
  if (left) return
  if (store.account === null) {
    await router.replace(signInPath(router.currentRoute.value.fullPath))
    return
  }
  storage.value ??= createApiStorage(store.owner)
}
void prepare()

/** The letter on the screen. It only starts over when the address names another one. */
const openId = ref(props.id)
const visit = ref(0)
let currentId = props.id
watch(
  () => props.id,
  (id) => {
    if (id === currentId) return
    currentId = id
    openId.value = id
    visit.value += 1
  },
)

/** The address follows the new letter, so that reloading opens it again. */
function onCreated(id: string) {
  currentId = id
  void router.replace({ name: 'letter-edit', params: { id } })
}

const signInUrl = signInPath()
</script>

<template>
  <main class="page">
    <p v-if="!storage" class="message" role="status">
      Abriendo la carta…
    </p>
    <LetterEditor
      v-else
      :key="visit"
      :storage="storage"
      :letter-id="openId"
      :sign-in-url="signInUrl"
      @created="onCreated"
    >
      <template #back>
        <RouterLink class="back" :to="{ name: 'letters' }" aria-label="Mis cartas">
          <EditorIcon name="back" />
        </RouterLink>
      </template>
      <template #published>
        <RouterLink class="primary" :to="{ name: 'letter-qr', params: { id: currentId } }">
          Descargar e imprimir el QR
        </RouterLink>
        <RouterLink class="secondary" :to="{ name: 'letters' }">Mis cartas</RouterLink>
      </template>
    </LetterEditor>
  </main>
</template>

<style scoped src="../components/actions.css" />
<style scoped>
.page {
  position: fixed;
  inset: 0;
}

.back {
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
}
</style>
