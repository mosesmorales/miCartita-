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
          <img
            :src="url"
            alt=""
            width="80"
            height="80"
            loading="lazy"
            :style="{ background: kit.theme.paper.color }"
          />
          {{ stickerLabel(id) }}
        </button>
      </li>
    </ul>
  </EditorPanel>
</template>

<style scoped>
ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(5.25rem, 1fr));
  gap: 0.5rem 0.25rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

button {
  display: grid;
  justify-items: center;
  align-content: start;
  gap: 0.25rem;
  width: 100%;
  height: 100%;
  /* The name takes the whole width, so that a long word fits on one line. */
  padding: 0.25rem 0;
  border: 0;
  border-radius: 0.625rem;
  background: none;
  color: inherit;
  font: 0.8125rem / 1.2 system-ui, sans-serif;
  overflow-wrap: anywhere;
  cursor: pointer;
}

button:hover {
  background: rgb(74 44 42 / 7%);
}

img {
  box-sizing: border-box;
  width: calc(100% - 0.5rem);
  height: auto;
  aspect-ratio: 1;
  padding: 0.5rem;
  border-radius: 0.5rem;
}
</style>
