<script setup lang="ts">
import { contact } from './contact'
import ContactEmail from './ContactEmail.vue'

/**
 * What the law asks to say at the moment of taking someone's data: who answers for it and where,
 * what is kept, what for, and how to limit it. The rest is one link away.
 */
</script>

<template>
  <p>
    {{ contact?.name ?? '[Nombre]' }}, con domicilio en {{ contact?.address ?? '[domicilio]' }},
    es responsable de tus datos. Tu nombre, tu correo, tu contraseña y lo que pongas en tus cartas
    solo se usan para darte tu cuenta, guardar y mostrar tus cartas y cuidar el sitio de abusos. Sin
    publicidad. Para limitar ese uso o borrar tus datos, escribe a <ContactEmail />.
    <!-- In another tab, so that nobody loses what they have already written. -->
    <RouterLink :to="{ name: 'privacy' }" target="_blank">Lee el aviso de privacidad completo</RouterLink>.
  </p>
</template>

<style scoped>
p {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.5;
  text-wrap: pretty;
}
</style>
