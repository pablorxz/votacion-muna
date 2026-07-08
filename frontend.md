# Frontend - Nuestro MuNa

## Principio base

La interfaz debe ser mobile-first. La mayoria de usuarios llegara desde TikTok, Reels, historias, X o WhatsApp, asi que la experiencia debe sentirse natural en pantalla vertical de celular.

Prioridades:

- Lectura inmediata.
- Botones grandes y faciles de tocar.
- Scroll vertical claro.
- Imagenes protagonistas.
- Una accion principal por momento.
- Votar en menos de un minuto.

## Mapa de estados principales

El prototipo visual debe contemplar estos estados:

- Inicio antes de votar.
- Top 3 blurreado y countdown.
- Seleccion de proyectos.
- Popup de registro.
- Ranking desbloqueado despues de votar.
- Acceso de "Ya votaste? Mira el ranking".
- Votacion cerrada.

## Jerarquia de texto inicial

### Texto pequeno superior

> Y si hubieramos votado todos?

Este texto funciona como gancho. Debe verse como una pregunta breve y mas pequena que el texto principal.

### Texto principal grande

Opcion base:

> Votacion no oficial para elegir el nuevo Museo Nacional del Ecuador

Debe ser mas grande que el gancho inicial y ocupar maximo dos lineas en celular.

Direccion visual:

- La palabra "no" puede verse un poco chueca, desplazada o con un tratamiento mas informal.
- La palabra "oficial" puede resaltarse visualmente.
- El chiste debe ser sutil: tiene que sentirse humano, no desordenado.
- La lectura debe seguir siendo inmediata.

### CTA principal

> Elige tus dos favoritos

## Resultados antes de votar

Antes de votar, la aplicacion puede mostrar un avance del top 3 de resultados agregados, pero sin revelar los proyectos.

Importante: este top 3 no es el voto individual de la persona. La persona elige dos favoritos sin ranking. El top 3 corresponde a las propuestas que van mejor en la votacion general.

Formato:

- Titulo: "Asi va la votacion".
- Countdown visible con el tiempo restante para votar.
- Tres tarjetas pequenas para los puestos 1, 2 y 3.
- Imagen de fondo blurreada en cada tarjeta.
- Medalla o etiqueta: "#1", "#2", "#3".
- Cantidad total de votos o selecciones de cada puesto.
- Texto de apoyo: "Vota para desbloquear los resultados".

No mostrar nombres ni imagenes claras antes de que la persona vote.

El countdown debe estar en la parte superior de la experiencia, como uno de los primeros elementos que ve el usuario.

### Acceso para personas que ya votaron

Incluir un CTA secundario para quienes vuelven a la pagina:

> Ya votaste? Mira el ranking

Al tocarlo, abrir un popup simple con correo electronico.

Flujo:

- Si el correo ya tiene un voto registrado, desbloquear el ranking.
- Si el correo no tiene voto registrado, mostrar: "No encontramos un voto con este correo. Elige tus dos favoritos para desbloquear el ranking."
- Si el correo no tiene voto registrado, conservar ese correo en el navegador y precargarlo en el popup de registro cuando la persona vaya a votar.
- Si el navegador ya reconoce que la persona voto antes, mostrar el ranking directamente sin pedir correo otra vez.

Este acceso permite que la gente vuelva a revisar si sus favoritos subieron o bajaron.
Si una persona curiosa intenta ver el ranking antes de votar, no debe tener que escribir el correo dos veces.

## Tarjetas de proyectos

Debajo del avance blurreado, mostrar las opciones para votar.

Reglas:

- Mostrar los 20 equipos/propuestas en un scroll vertical.
- El orden de las tarjetas debe salir al azar para cada usuario.
- No usar orden oficial, alfabetico ni por resultado.
- La persona puede seleccionar o deseleccionar una tarjeta.
- Maximo dos seleccionados.
- No hay ranking entre los dos favoritos.

### Contenido de cada tarjeta

Cada tarjeta debe ser simple y facil de escanear.

Contenido visible:

- Render o imagen grande.
- Nombre de la propuesta.
- Equipo o autores.
- Descripcion corta.
- Un unico CTA interno para seleccionar la propuesta.

CTA interno sugerido:

> Votar por este

Evitar un link pequeno de "Ver mas" en la tarjeta principal para no fragmentar la accion.

### Carrusel interno de imagenes

Cada propuesta puede tener un carrusel interno con 4 o 5 piezas:

- Primeras imagenes: renders o imagenes principales del proyecto.
- Ultima pieza: resumen mas largo o informacion adicional del proyecto/equipo.

Comportamiento:

- El carrusel debe poder deslizarse horizontalmente.
- Puede funcionar en loop, volviendo de la ultima pieza a la primera.
- Incluir indicadores visuales de carrusel: puntos inferiores tipo Instagram y/o flechas laterales sutiles.
- La tarjeta completa puede sentirse clicable, pero la accion principal debe seguir siendo seleccionar la propuesta.

## Barra superior de seleccion

La direccion preferida es usar una barra superior sticky para guiar la seleccion, en vez de un boton flotante pegado abajo.

Razon:

- Contamina menos las tarjetas.
- Mantiene visible el estado sin tapar imagenes.
- Se siente mas limpio para una pagina de scroll vertical.

Estados:

- 0 seleccionados: "Selecciona dos opciones".
- 1 seleccionado: "Seleccionado 1 de 2".
- 2 seleccionados: "Votar".

La accion "Votar" solo debe activarse cuando ya hay dos opciones seleccionadas.

Ubicacion:

- Barra superior o header sticky.
- Estado de seleccion a la derecha.
- Debe seguir visible mientras la persona baja por las tarjetas.

## Popup de registro

Al tocar "Votar", abrir un popup para registrar el voto.

Campos:

- Nombre.
- Correo electronico.
- Verificacion Turnstile.

Comportamiento:

- Si la persona antes intento ver el ranking con un correo que no tenia voto, precargar ese correo en este popup.
- El correo precargado puede editarse antes de votar.
- No enviar ni guardar ese correo como voto hasta que la persona complete el registro y toque "Votar".
- Renderizar Turnstile en este popup o justo cuando la persona intenta votar, no en la carga inicial de la pagina.
- Enviar el token de Turnstile como `turnstileToken` junto con el voto.
- Si el token expira o falla, resetear Turnstile y pedir que intente de nuevo.

Validaciones:

- Nombre obligatorio.
- Correo electronico obligatorio.
- Normalizar correo antes de guardar: quitar espacios al inicio/final y convertir a minusculas.
- No permitir mas de un voto con el mismo correo normalizado.
- La validacion de correo repetido debe existir en backend/base de datos, no solo en la interfaz.
- La verificacion anti-abuso debe validarse en backend; el widget visual por si solo no protege el voto.
- Si el correo ya fue usado, mostrar un mensaje claro: "Este correo ya fue usado para votar".

CTA:

> Votar

Microcopy aprobado:

> Tu correo nos ayuda a evitar votos repetidos. No lo vamos a publicar ni compartir.

## Resultados despues de votar

Despues de votar, el ranking se desbloquea como recompensa principal.

Al desbloquear la pantalla, puede aparecer una animacion breve de celebracion, como serpentinas o confetti. Debe ser rapida y no bloquear la accion principal.

Mostrar:

- Top 3 claro, sin blur.
- Ranking completo o lista de propuestas con sus posiciones.
- Los dos favoritos de la persona marcados visualmente.
- Mensaje personalizado con las posiciones de sus favoritos.
- Entrada clara a la pieza compartible.

Mensaje base:

> Tus favoritos van en 2.º y 5.º lugar.

CTA principal:

> Comparte para que mas gente vote

Compartir:

- Priorizar el menu nativo de compartir de iOS/Android cuando este disponible.
- Si no esta disponible, mostrar alternativas: descargar imagen, WhatsApp, Instagram y copiar enlace/texto.
- TikTok puede considerarse como opcion si hay un flujo viable para compartir o descargar el asset.

La idea es que la persona pueda volver despues y ver si sus favoritos cambiaron de posicion.

## Votacion cerrada

Cuando termine el countdown:

- Ya no se muestran todas las opciones para votar.
- Ya no se permite registrar votos.
- Se muestran los resultados finales.
- Mostrar top 5 final.
- Mantener una pieza o CTA para compartir los resultados finales.

## Ultimos votos anonimizados

La prueba social puede mostrar ultimos votos en tiempo real, pero sin exponer datos personales.

Reglas:

- Mostrar solo el primer nombre.
- Si la persona escribe nombre y apellido, cortar en la primera palabra.
- No mostrar apellido, inicial de apellido, correo ni ningun dato de contacto.
- Si el nombre contiene espacios dobles o espacios al inicio/final, normalizar antes de mostrar.

Ejemplos:

- "Maria Fernanda Cevallos" se muestra como "Maria acaba de votar".
- "Juan" se muestra como "Juan acaba de votar".
- "  Ana  Paula  " se muestra como "Ana acaba de votar".

## Pendientes para prototipo visual

- Definir si la primera pantalla usa render ganador, captura de noticia, collage de propuestas o fondo grafico.
- Definir estilo visual general: editorial, ciudadano, playful, institucional intervenido o mezcla.
- Definir como se ven las medallas del top 3 blurreado.
- Definir si las tarjetas de proyectos son carrusel horizontal, lista vertical o una combinacion.
- Definir como se marca una tarjeta seleccionada.
- Definir como se muestra la seleccion actual de dos favoritos.
- Definir pieza compartible.
