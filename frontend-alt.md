# Frontend alternativo - Nuestro MuNa

## Concepto

Explorar una experiencia tipo Tinder para elegir los dos favoritos.

La persona entra, ve la pantalla de inicio con el mensaje principal y toca un CTA para empezar. Luego pasa a una experiencia de tarjetas una por una, con gestos de swipe y botones de decision.

Esta es una alternativa a `frontend.md`, no reemplaza la direccion principal todavia.

## Principio base

Mobile-first, pensado para usuarios que llegan desde TikTok, Reels, historias, X o WhatsApp.

La interaccion debe sentirse rapida, tactil y entretenida.

## Pantalla de inicio

Mantener la jerarquia inicial ya definida:

### Texto pequeno superior

> Y si hubieramos votado todos?

### Texto principal grande

> Votacion no oficial para elegir el nuevo Museo Nacional del Ecuador

Direccion visual:

- La palabra "no" puede verse un poco chueca, desplazada o con un tratamiento mas informal.
- La palabra "oficial" puede resaltarse visualmente.
- El chiste debe ser sutil: tiene que sentirse humano, no desordenado.

### CTA principal

> Escoge tus favoritos

Opcion de CTA mas directa:

> Empezar

## Flujo tipo Tinder

Despues del CTA, la persona entra a una pantalla dedicada de tarjetas.

Reglas:

- Mostrar una propuesta a la vez.
- El orden de propuestas debe salir al azar para cada usuario.
- No usar orden oficial, alfabetico ni por resultado.
- La persona elige maximo dos favoritos.
- No hay ranking entre los dos favoritos.
- La experiencia termina cuando la persona ya eligio dos favoritos o cuando reviso todas las propuestas.

## Tarjeta de proyecto

Cada tarjeta debe ocupar la mayor parte de la pantalla vertical.

Contenido:

- Imagen/render principal grande.
- Nombre de la propuesta.
- Equipo o autores.
- Indicador de cantidad de imagenes.
- Estado de avance dentro del deck: por ejemplo, "4 de 20".

Interacciones:

- Swipe a la derecha: favorito.
- Swipe a la izquierda: descartar.
- Boton de corazon: favorito.
- Boton de X: descartar.
- Boton de super like o destacado: opcion experimental para marcar interes fuerte.
- Tap o gesto sobre la imagen: ver mas fotos del proyecto.

## Galeria dentro de la tarjeta

Cada propuesta puede tener varias piezas:

- 4 o 5 imagenes/renders.
- Ultima tarjeta interna con informacion escrita del proyecto.

Comportamiento:

- Tap en laterales o swipe horizontal para cambiar imagen.
- Indicadores inferiores tipo stories o Instagram.
- La ultima pieza puede incluir un resumen mas largo.

## Botones inferiores

Ubicacion:

- Fijos en la parte inferior de la pantalla de tarjetas.

Botones:

- X / descartar.
- Corazon / favorito.
- Super like / destacado.

Nota:

El super like es experimental. Puede servir como gesto divertido, pero hay que decidir si afecta el voto o si solo es visual. Para mantener reglas simples, la recomendacion inicial es que no afecte resultados.

## Estado de seleccion

La pantalla debe mostrar siempre cuantas opciones favoritas lleva la persona:

- "0 de 2 favoritos".
- "1 de 2 favoritos".
- "2 de 2 favoritos".

Cuando llega a dos favoritos:

- Bloquear nuevos likes.
- Mostrar resumen de seleccion.
- CTA: "Registrar mi voto".

## Popup de registro

Campos:

- Nombre.
- Correo electronico.

CTA:

> Votar

Microcopy aprobado:

> Tu correo nos ayuda a evitar votos repetidos. No lo vamos a publicar ni compartir.

## Resultados antes de votar

La pantalla inicial puede mantener el top 3 blurreado y el countdown como incentivo:

- "Asi va la votacion".
- Top 3 blurreado.
- Countdown.
- "Vota para desbloquear los resultados".

## Resultados despues de votar

Despues de votar:

- Animacion breve de celebracion.
- Ranking desbloqueado.
- Dos favoritos marcados.
- Mensaje con posiciones.
- CTA para compartir.

Mensaje base:

> Tus favoritos van en 2.º y 5.º lugar.

CTA:

> Comparte para que mas gente vote

## Riesgos de esta alternativa

- Puede ser mas divertida, pero tambien mas lenta si hay 20 propuestas.
- Swipe izquierda/derecha puede hacer que la gente descarte muy rapido sin leer.
- El super like puede confundir si no tiene efecto real.
- Requiere resolver que pasa si alguien descarta accidentalmente una propuesta.
- Puede esconder demasiado la comparacion entre opciones.

## Preguntas abiertas

- El super like tiene algun efecto o es solo visual?
- La persona puede volver atras si descarta por error?
- Se permite saltar una propuesta?
- La experiencia termina al elegir dos favoritos o obliga a revisar las 20?
- El deck deberia mostrar top 3 blurreado antes o despues de iniciar?
