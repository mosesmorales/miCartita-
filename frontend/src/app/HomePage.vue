<script setup lang="ts">
import { getLatestThemes } from '@/shared/themes'

const sheets = getLatestThemes().map(({ theme, textureUrl, tapeUrl, stickerUrls }) => ({
  name: theme.name,
  paper: {
    color: theme.ink,
    background: `${theme.paper.color} url("${textureUrl}")`,
    fontFamily: `"${theme.font}", cursive`,
  },
  tape: { backgroundImage: `url("${tapeUrl}")` },
  // Some themes have many more. Three fill one row, so every sheet is the same height.
  stickers: Object.values(stickerUrls).slice(0, 3),
}))
</script>

<template>
  <main class="home">
    <header>
      <h1>miCartita</h1>
      <p>Cartas decoradas que se abren con un QR.</p>
    </header>

    <ul class="sheets" aria-label="Temas">
      <li v-for="sheet in sheets" :key="sheet.name" class="sheet" :style="sheet.paper">
        <span class="tape" :style="sheet.tape" />
        <h2>{{ sheet.name }}</h2>
        <div class="stickers">
          <img v-for="url in sheet.stickers" :key="url" :src="url" alt="" />
        </div>
      </li>
    </ul>
  </main>
</template>

<style scoped>
.home {
  max-width: 68rem;
  margin: 0 auto;
  padding: clamp(2.5rem, 8vw, 5.5rem) 1.25rem 4rem;
}

header {
  margin-bottom: clamp(2.5rem, 7vw, 4rem);
}

h1 {
  margin: 0;
  font: 500 clamp(3.5rem, 15vw, 6rem) / 1 Caveat, cursive;
}

header p {
  margin: 0.75rem 0 0;
  font-size: 1.125rem;
}

.sheets {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
  gap: 2.25rem 1.75rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sheet {
  position: relative;
  padding: 3.25rem 1.5rem 1.75rem;
  box-shadow: 0 1px 2px rgb(60 40 20 / 20%), 0 10px 24px rgb(60 40 20 / 14%);
}

.sheet:nth-child(odd) {
  rotate: -1.2deg;
}

.sheet:nth-child(even) {
  rotate: 1deg;
}

.tape {
  position: absolute;
  top: -0.75rem;
  left: calc(50% - 4rem);
  width: 8rem;
  height: 1.875rem;
  background-size: auto 100%;
  rotate: -2deg;
}

h2 {
  margin: 0 0 1.25rem;
  font: inherit;
  font-size: 2.125rem;
  line-height: 1.1;
  text-align: center;
}

.stickers {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.75rem;
}

.stickers img {
  display: block;
  width: 100%;
  aspect-ratio: 1;
}
</style>
