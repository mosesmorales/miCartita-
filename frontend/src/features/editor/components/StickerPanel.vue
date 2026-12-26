<script setup lang="ts">
import { useLetterEditor } from '../editor/useLetterEditor'
import { stickerLabel } from '../model/labels'
import EditorPanel from './EditorPanel.vue'

const editor = useLetterEditor()
const { kit } = editor
</script>

<template>
  <EditorPanel title="Stickers" @close="editor.openPanel(null)">
    <ul>
      <li v-for="(url, id) in kit.stickerUrls" :key="id">
        <button type="button" @click="editor.addSticker(id)">
          <img :src="url" alt="" :style="{ background: kit.theme.paper.color }" />
          {{ stickerLabel(id) }}
        </button>
      </li>
    </ul>
  </EditorPanel>
</template>

<style scoped>
ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(6rem, 1fr));
  gap: 0.75rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

button {
  display: grid;
  justify-items: center;
  gap: 0.25rem;
  width: 100%;
  padding: 0.5rem;
  border: 0;
  border-radius: 0.625rem;
  background: none;
  color: inherit;
  font: 0.875rem / 1.2 system-ui, sans-serif;
  cursor: pointer;
}

button:hover {
  background: rgb(74 44 42 / 7%);
}

img {
  width: 5rem;
  height: 5rem;
  padding: 0.5rem;
  border-radius: 0.5rem;
}
</style>
