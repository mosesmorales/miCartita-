<script setup lang="ts">
import { computed } from 'vue'
import type { Letter, LetterElement } from '@/shared/contracts'
import type { ThemeKit } from '@/shared/themes'
import { elementBox } from './element-box'
import { useTextureSize } from './texture-size'

const props = defineProps<{
  letter: Letter
  theme: ThemeKit
  /** Address of a photo. Without one, the photo stays blank inside its frame. */
  photoUrl: (photoId: string) => string | undefined
  /**
   * Name of each element while it is on the screen: its key, and its data-element-id in the page.
   * The position in the list when missing, because letters do not name their elements.
   */
  elementId?: (element: LetterElement, index: number) => string | number
}>()

const textureSize = useTextureSize(() => props.theme.textureUrl)

const sheet = computed(() => {
  const { theme, textureUrl, tapeUrl } = props.theme
  return {
    aspectRatio: `1 / ${props.letter.sheetRatio}`,
    color: theme.ink,
    fontFamily: `"${theme.font}", cursive`,
    backgroundColor: theme.paper.color,
    backgroundImage: textureSize.value && `url("${textureUrl}")`,
    backgroundSize: textureSize.value,
    '--tape': `url("${tapeUrl}")`,
    '--on-white': readableOnWhite(theme.ink, theme.paper.color),
  }
})

/** The frame of a photo is white in every theme, and on dark paper the ink is light. */
function readableOnWhite(ink: string, paper: string): string {
  return brightness(ink) < brightness(paper) ? ink : paper
}

function brightness(color: string): number {
  const [red, green, blue] = [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16))
  return 0.299 * red! + 0.587 * green! + 0.114 * blue!
}
</script>

<template>
  <div class="sheet" :style="sheet">
    <div
      v-for="(element, index) in letter.elements"
      :key="elementId ? elementId(element, index) : index"
      class="element"
      :data-element-id="elementId ? elementId(element, index) : index"
      :data-type="element.type"
      :style="[elementBox(element), { '--y': element.y }]"
    >
      <p
        v-if="element.type === 'text'"
        class="text"
        :style="{ '--font-size': element.fontSize, textAlign: element.align }"
        v-text="element.text"
      />

      <img
        v-else-if="element.type === 'sticker'"
        class="sticker"
        :src="theme.stickerUrls[element.sticker]"
        alt=""
        draggable="false"
      />

      <div v-else-if="element.type === 'tape'" class="tape" />

      <figure v-else class="photo" :style="{ '--width': element.width }">
        <img
          class="picture"
          :src="photoUrl(element.photoId)"
          :alt="element.alt ?? 'Foto'"
          draggable="false"
        />
        <figcaption v-if="element.caption" v-text="element.caption" />
      </figure>
    </div>
  </div>
</template>

<style scoped>
/* Every length below is a share of the width of the sheet: 1cqw is 1% of it. */
.sheet {
  container-type: inline-size;
  position: relative;
  isolation: isolate;
  width: 100%;
}

.element {
  position: absolute;
}

.text {
  margin: 0;
  font-size: calc(var(--font-size) * 100cqw);
  line-height: 1.3;
  /* Lines have to break at the same word on every screen, so nothing may rebalance them. */
  text-wrap: wrap;
  text-rendering: geometricPrecision;
  white-space: pre-wrap;
  overflow-wrap: break-word;
}

.sticker {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 0.3cqw 0.35cqw rgb(0 0 0 / 22%));
}

.tape {
  height: 100%;
  background: var(--tape) center / auto 100% repeat-x;
}

.photo {
  --edge: calc(var(--width) * 6cqw);

  display: grid;
  grid-template-rows: minmax(0, 1fr) minmax(calc(var(--width) * 15cqw), auto);
  height: 100%;
  margin: 0;
  padding: var(--edge) var(--edge) 0;
  color: var(--on-white);
  background: #fffdf8;
  box-shadow: 0 0.3cqw 0.6cqw rgb(0 0 0 / 22%), 0 1.2cqw 3cqw rgb(0 0 0 / 16%);
}

.picture {
  display: block;
  width: 100%;
  height: 100%;
  background: rgb(0 0 0 / 8%);
  object-fit: cover;
}

figcaption {
  align-self: center;
  padding: 0.4cqw 0;
  /* The smallest text that a letter may have. */
  font-size: max(4.5cqw, calc(var(--width) * 9cqw));
  line-height: 1.1;
  text-align: center;
  text-wrap: balance;
  overflow-wrap: anywhere;
}
</style>
