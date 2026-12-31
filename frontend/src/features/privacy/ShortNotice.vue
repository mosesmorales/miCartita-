<script setup lang="ts">
import { contact } from './contact'
import ContactEmail from './ContactEmail.vue'

/**
 * What the law asks to say at the moment of taking someone's data: who answers for it and where,
 * what is kept, what for, and how to limit it. It opens right here, so that nobody has to leave
 * the form to read it, and the rest is one link away.
 */
</script>

<template>
  <details>
    <summary>Ver políticas de privacidad</summary>
    <p>
      {{ contact?.name ?? '[Nombre]' }}, con domicilio en {{ contact?.address ?? '[domicilio]' }},
      es responsable de tus datos. Tu nombre, tu correo, tu contraseña y lo que pongas en tus cartas
      solo se usan para darte tu cuenta, guardar y mostrar tus cartas y cuidar el sitio de abusos.
      Para limitar ese uso o borrar tus datos, escribe a <ContactEmail />.
      <!-- In another tab, so that nobody loses what they have already written. -->
      <RouterLink :to="{ name: 'privacy' }" target="_blank">Lee el aviso completo</RouterLink>.
    </p>
  </details>
</template>

<style scoped>
details {
  font-size: 0.9375rem;
}

summary {
  text-decoration: underline;
  text-underline-offset: 0.2em;
  cursor: pointer;
}

p {
  margin: 0.375rem 0 0;
  text-wrap: pretty;
}
</style>
