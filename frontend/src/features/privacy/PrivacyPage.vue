<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { getTheme } from '@/shared/themes'
import { contact } from './contact'
import ContactEmail from './ContactEmail.vue'

// This page has to say what the site really does. Whoever changes what is kept, for how long or
// who receives it, changes it here too, with its date.
const UPDATED = '31 de diciembre de 2026'

const { name, address } = contact ?? { name: '[Nombre]', address: '[domicilio]' }

const { theme, textureUrl, tapeUrl, stickerUrls } = getTheme('flores-prensadas', 1)
const paper = { background: `url("${textureUrl}") 50% 0 / 28rem, ${theme.paper.color}` }

const siteTitle = document.title
document.title = 'Aviso de privacidad · miCartita'
onBeforeUnmount(() => (document.title = siteTitle))

// The link is at the end of the home page, and the browser stays that far down.
onMounted(() => window.scrollTo(0, 0))
</script>

<template>
  <div class="page">
    <RouterLink class="brand" :to="{ name: 'home' }">miCartita</RouterLink>

    <main class="sheet" :style="paper">
      <span class="tape" :style="{ backgroundImage: `url(&quot;${tapeUrl}&quot;)` }" />

      <h1>Aviso de privacidad</h1>
      <p class="date">
        Última actualización: {{ UPDATED }}
      </p>

      <p v-if="!contact" class="missing" role="note">
        Esta copia de miCartita es de prueba y no tiene los datos de contacto. El aviso que vale
        está en <a href="https://micartita.vercel.app/privacidad">micartita.vercel.app/privacidad</a>.
      </p>

      <div class="short">
        <p>
          {{ name }}, con domicilio en {{ address }}, opera miCartita y es responsable de tus datos.
        </p>
        <ul>
          <li>Guardamos tu nombre, tu correo, tu contraseña y las cartas y fotos que hagas.</li>
          <li>Solo los usamos para darte tu cuenta, mostrar tus cartas y cuidar el sitio de abusos.</li>
          <li>No hay publicidad ni rastreadores, y no vendemos tus datos.</li>
          <li>Para verlos, corregirlos, borrarlos o limitar su uso, escribe a <ContactEmail />.</li>
        </ul>
        <p>Eso es lo importante. Abajo está el aviso completo.</p>
      </div>

      <section>
        <h2>Quién responde por tus datos</h2>
        <p>
          {{ name }}, persona física que opera miCartita, con domicilio para oír y recibir
          notificaciones en {{ address }}. También atiende las solicitudes sobre tus datos, en
          <ContactEmail />.
        </p>
        <p>
          Este aviso sigue la Ley Federal de Protección de Datos Personales en Posesión de los
          Particulares.
        </p>
      </section>

      <section>
        <h2>Qué datos guardamos</h2>
        <ul>
          <li><strong>De tu cuenta:</strong> tu nombre, tu correo, la fecha en que la creaste y la de tu última entrada.</li>
          <li>
            <strong>Tu contraseña:</strong> pasa por un cifrado de un solo sentido antes de
            guardarse, así que nadie puede leerla. Con la clave de una carta hacemos lo mismo.
          </li>
          <li>
            <strong>Tus cartas:</strong> los textos, el papel, los adornos, la pista de la clave si
            la escribes, y las fechas en que las creaste, editaste y publicaste.
          </li>
          <li>
            <strong>Tus fotos:</strong> tu navegador hace una copia más chica y solo sube esa. La
            copia no lleva el lugar ni la hora en que tomaste la foto.
          </li>
          <li>
            <strong>Intentos de entrar o de crear una cuenta:</strong> los contamos para frenar
            abusos. No guardamos el correo ni la dirección IP de cada intento, sino un código que
            sale de ellos y que no permite leerlos.
          </li>
        </ul>
        <p>
          No te pedimos datos sensibles, como los de salud, religión, opiniones políticas o
          preferencia sexual. Una carta es texto libre: si escribes algo así en ella, solo lo
          guardamos para mostrar tu carta. Si pones datos o fotos de otra persona, cuida tener su
          permiso.
        </p>
        <p>
          Si tienes menos de 18 años, crea tu cuenta con permiso de tu mamá, tu papá o la persona
          que te cuida.
        </p>
      </section>

      <section>
        <h2>Para qué los usamos</h2>
        <ul>
          <li>Crear tu cuenta y dejarte entrar a ella.</li>
          <li>Guardar tus cartas y fotos, y mostrarlas a quien tenga su enlace o su QR.</li>
          <li>Proteger las cuentas y las cartas de quien intente adivinar una contraseña o una clave.</li>
          <li>Contestarte cuando nos escribes.</li>
          <li>Cumplir con la ley o con lo que pida una autoridad competente.</li>
        </ul>
        <p>
          Todos estos usos son necesarios para darte el servicio. No hay usos opcionales que
          necesiten otro permiso: no mandamos publicidad, no hacemos perfiles y no medimos lo que
          haces en el sitio. Si un día quisiéramos usar tus datos para algo más, primero te
          pediríamos permiso.
        </p>
      </section>

      <section>
        <h2>Quién puede ver tus cartas</h2>
        <ul>
          <li>Un borrador solo se abre desde tu cuenta.</li>
          <li>
            Una carta publicada la puede abrir cualquiera que tenga su enlace o su QR. Si le pones
            clave, también hay que saberla. La pista se ve antes de escribir la clave.
          </li>
          <li>Pedimos a los buscadores que no muestren las cartas.</li>
          <li>
            Las cartas no van cifradas de extremo a extremo. Quien opera miCartita podría leerlas en
            la base de datos, y solo lo hará si tú lo pides, para arreglar una falla o si la ley lo
            obliga.
          </li>
        </ul>
      </section>

      <section>
        <h2>Si te mandaron una carta</h2>
        <p>
          Puedes abrirla sin crear una cuenta, y no guardamos quién la abrió. Si tiene clave,
          contamos los intentos fallidos de esa carta, sin anotar de quién son.
        </p>
        <p>
          Si una carta tiene datos o fotos tuyas y no quieres que estén ahí, escribe a
          <ContactEmail /> con el enlace de la carta y lo revisamos.
        </p>
      </section>

      <section>
        <h2>Con quién los compartimos</h2>
        <p>
          No vendemos ni rentamos tus datos. miCartita funciona con proveedores que los guardan por
          encargo nuestro, en Estados Unidos:
        </p>
        <ul>
          <li>
            <strong>Vercel</strong> publica el sitio y guarda las fotos. Como todo servicio que
            publica páginas, recibe la dirección IP y el tipo de navegador de cada visita.
          </li>
          <li><strong>Neon</strong> guarda la base de datos, con las cuentas y las cartas.</li>
          <li><strong>El proveedor de nuestro correo</strong> recibe los mensajes que nos escribes.</li>
        </ul>
        <p>
          Fuera de ellos, solo entregamos datos sin tu permiso cuando la ley lo permite, por ejemplo
          si los pide una autoridad competente.
        </p>
      </section>

      <section>
        <h2>Qué se guarda en tu navegador</h2>
        <ul>
          <li>
            <strong>Cookies necesarias:</strong> una mantiene tu sesión hasta dos semanas, otra
            protege los formularios hasta un año, y otra recuerda durante 30 minutos que ya
            escribiste la clave de una carta.
          </li>
          <li>
            <strong>Lo que aún no llega a tu cuenta:</strong> los cambios y las fotos que falta
            guardar, y tu correo para saber de quién son. Los cambios y las fotos se borran al
            guardarse, y tu correo, al salir de tu cuenta. Si sales con algo sin guardar, se queda
            en ese navegador, junto con tu correo, hasta que entres y abras otra vez esa carta. En
            un aparato prestado, espera a que diga «Guardada» antes de salir.
          </li>
        </ul>
        <p>
          No usamos cookies de publicidad ni de otras empresas. Puedes borrar todo desde los ajustes
          de tu navegador; sin las cookies no podrás entrar a tu cuenta, y se perderá lo que falte
          guardar. Probar miCartita sin cuenta no guarda nada.
        </p>
      </section>

      <section>
        <h2>Cuánto tiempo los guardamos</h2>
        <ul>
          <li>Tu cuenta, tus cartas y tus fotos, hasta que nos pidas borrarlas.</li>
          <li>Los conteos de intentos dejan de servir en una hora o menos, y después se borran.</li>
          <li>Lo que se borra puede seguir unas seis horas en las copias que recuperan la base de datos.</li>
        </ul>
        <p>
          Si la ley nos obliga a conservar algo más tiempo, queda bloqueado y no se usa para nada
          más.
        </p>
        <p>
          El sitio viaja por una conexión cifrada y cada cuenta ve solo sus cartas. Ningún sistema
          es infalible: si una falla de seguridad te afecta de forma importante, te avisaremos de
          inmediato al correo de tu cuenta.
        </p>
      </section>

      <section>
        <h2>Tus derechos</h2>
        <p>
          Puedes pedir ver tus datos (acceso), corregirlos (rectificación), borrarlos (cancelación)
          o que dejemos de usarlos para algo (oposición). Son los derechos ARCO. También puedes
          retirar el permiso que nos diste. Escribe a <ContactEmail /> con:
        </p>
        <ul>
          <li>Tu nombre y a dónde te respondemos.</li>
          <li>
            Algo que muestre que eres tú. Si escribes desde el correo de tu cuenta, casi siempre
            basta con eso. Si escribes por otra persona, el documento que lo permite.
          </li>
          <li>Qué datos son y qué quieres que hagamos. Si es una corrección, cómo deben quedar.</li>
        </ul>
        <p>
          Te respondemos por correo en 20 días hábiles o menos. Si procede, lo hacemos en los 15
          días hábiles siguientes. La ley permite alargar cada plazo una sola vez, por el mismo
          tiempo, si el caso lo justifica. Es gratis, y si pides ver tus datos te los mandamos en un
          archivo.
        </p>
        <p>
          Si no quedas conforme, puedes acudir a la Secretaría Anticorrupción y Buen Gobierno en los
          15 días hábiles siguientes a nuestra respuesta.
        </p>
      </section>

      <section>
        <h2>Cómo limitar el uso de tus datos</h2>
        <ul>
          <li>Regresa una carta a borrador y su enlace deja de abrir.</li>
          <li>Ponle clave a una carta para que no la abra cualquiera que tenga el enlace.</li>
          <li>Quita una foto de tu carta y deja de verse. Para borrarla por completo, escríbenos.</li>
          <li>Para cualquier otro límite, escribe a <ContactEmail />.</li>
        </ul>
      </section>

      <section>
        <h2>Cambios a este aviso</h2>
        <p>
          El aviso vigente siempre está en esta página, con su fecha arriba. Si cambia algo
          importante, como para qué usamos tus datos o quién los recibe, te escribiremos al correo de
          tu cuenta antes de que aplique.
        </p>
      </section>

      <img class="seal" :src="stickerUrls['sello-cera']" alt="" />
    </main>
  </div>
</template>

<style scoped>
.page {
  min-height: 100svh;
  padding: 1rem 0.75rem 5rem;
  overflow-x: clip;
  background: radial-gradient(110% 48rem at 30% 5rem, #f4eee4, transparent) no-repeat;
}

.brand {
  display: inline-block;
  padding: 0 0.5rem;
  font: 500 2rem / 1.25 Caveat, cursive;
  text-decoration: none;
}

.sheet {
  position: relative;
  max-width: 44rem;
  margin: 2rem auto 0;
  padding: 3rem 1.375rem 6rem;
  box-shadow: 0 1px 3px 1px rgb(0 0 0 / 10%), 0 10px 32px 2px rgb(60 40 20 / 18%);
}

.tape {
  position: absolute;
  top: -1rem;
  left: calc(50% - 5rem);
  width: 10rem;
  height: 2.125rem;
  background-size: auto 100%;
  rotate: 2deg;
}

h1 {
  margin: 0;
  font: 500 clamp(2.5rem, 11vw, 3.5rem) / 1 Caveat, cursive;
}

h2 {
  margin: 0 0 0.5rem;
  font: 500 2rem / 1.1 Caveat, cursive;
}

p,
ul {
  margin: 0;
  text-wrap: pretty;
}

p + p,
ul + p,
p + ul {
  margin-top: 0.75rem;
}

ul {
  display: grid;
  gap: 0.5rem;
  padding-left: 1.125rem;
}

li::marker {
  color: #b5543f;
}

.date {
  margin-top: 0.5rem;
  font-size: 0.9375rem;
}

.short,
.missing {
  margin-top: 1.5rem;
  padding: 1.125rem 1.25rem;
  background: rgb(255 255 255 / 55%);
}

.missing {
  color: #9a3b28;
}

section {
  margin-top: 2.5rem;
}

.seal {
  position: absolute;
  right: 1rem;
  bottom: -2rem;
  width: 6.5rem;
  rotate: 9deg;
}

@media (min-width: 40rem) {
  .page {
    padding-inline: 1.25rem;
  }

  .sheet {
    margin-top: 1rem;
    padding: 4.5rem 4.5rem 7rem;
  }

  .seal {
    right: -1.75rem;
    width: 8.5rem;
  }
}
</style>
