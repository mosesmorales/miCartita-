<script setup lang="ts">
import { contact } from './contact'
</script>

<template>
  <a v-if="contact" :href="`mailto:${contact.email}`">{{ contact.email }}</a>
  <span v-else>[correo]</span>
</template>

<style scoped>
a {
  overflow-wrap: anywhere;
}
</style>
