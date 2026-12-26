<script setup lang="ts">
const paths = {
  back: 'M15 5l-7 7 7 7',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
  preview: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  paper: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  text: 'M5 7V5h14v2M12 5v14M9 19h6',
  sticker: 'M12 3a9 9 0 1 0 9 9c-5 0-9-4-9-9zM12 3c4 1.500 7.500 5 9 9',
  tape: 'M3 14.500L17.500 5l3.500 4.500L6.500 19zM8 11.200l3.500 4.500M12.500 8.300l3.500 4.500',
  photo: 'M5 3h14v18H5zM8 6h8v8H8zM8 12.500l2.500-2.500 2 2 1.500-1.500 2 2',
  decorate: 'M4 20L14.500 9.500M13 8l3 3M17 3v4M15 5h4M7 4v3M5.500 5.500h3M19 13v3M17.500 14.500h3',
  edit: 'M4 20l1-4.500L16.500 4 20 7.500 8.500 19zM14 6.500l3.500 3.500',
  adjust: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM9 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  trash: 'M4 7h16M9 7V4h6v3M6.500 7l1 13h9l1-13M10 11v5M14 11v5',
  check: 'M5 12.500l4.500 4.500L19 7.500',
  left: 'M4 6h16M4 12h10M4 18h13',
  center: 'M4 6h16M7 12h10M5.500 18h13',
  right: 'M4 6h16M10 12h10M7 18h13',
  resize: 'M8 16L16 8M10.500 8H16v5.500M13.500 16H8v-5.500',
  rotate: 'M19 12a7 7 0 1 1-2.200-5.100M17.500 3v4.500H13',
  stretch: 'M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4',
} as const

export type IconName = keyof typeof paths

defineProps<{ name: IconName }>()
</script>

<template>
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path :d="paths[name]" />
  </svg>
</template>

<style scoped>
svg {
  display: block;
  width: 1.5rem;
  height: 1.5rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
