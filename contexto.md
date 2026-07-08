# votacion-muna

## Contexto inicial

Proyecto solicitado por Pablo via WhatsApp el 2026-07-07 23:01 America/Guayaquil.

Nombre de trabajo: `votacion-muna`.

Objetivo inicial: crear una plataforma de votacion relacionada con MUNA, con salida rapida para manana. La plataforma debe permitir que la gente vote y que pueda compartir directamente en redes sociales una imagen con su top 5, para aumentar viralidad y atraer mas votantes.

## Transcripcion base recibida

> Es mi agente. Oye, Arturito, veras, quiero que entres, veras, te voy a mandar un audio. Entonces, la idea es que quiero que revises este audio, investigues un poco en internet sobre lo que estoy hablando en el, y porque vamos a crear una plataforma en la que la gente pueda votar. Vamos a tratar de sacarlo para manana porque tengo pendientes para esta semana y tengo que hacer otras cosas, pero me gusta procrastinar haciendo otras cosas. Entonces, nada, vamos a tratar de sacar esta plataforma hoy y quiero que escuches el audio que te voy a mandar, recopiles informacion, busques en internet, todo lo que puedas al respecto. Hay bastantes publicaciones de noticias, periodicos, entonces, si, yo te sugiero que lo hagas. Entonces que recopiles toda esta informacion para ya luego poder definir detalles tecnicos sobre por ejemplo donde vamos a guardar los datos, el hosting creo que ya tengo pensado, lo que me faltaria pensar es un nombre del proyecto que sea llamativo y quiero integrar tambien una funcion en donde podamos exportar donde la gente pueda compartir directamente en sus redes sociales una imagen de su top 5. Entonces, creo que esto le puede dar ese toque de viralidad para que la gente pueda compartir y que puedan ir a votar. Entonces, podriamos hacer esto. Y que mas podemos hacer? Este proyecto, crealo dentro de la carpeta Agent. Se va a llamar votacion-muna. M-U-N-A, todo con minusculas. Y eso, entonces empieza creando, bueno, con este audio y lo proximo que te voy a mandar, algunos archivos de contexto. Trata de no separar la informacion en tantos archivos. Eso, empecemos por ahi.

## Transcripcion de contexto creativo

Fecha local: 2026-07-07 23:15 America/Guayaquil.

> Hola, oigan, en vista de todo el disparate y... Hola, oigan, en vista de todo el disparate... Oigan, en vista de todo... Oigan, en vista de todo el revuelo que ha causado el ganador del Museo Nacional del Ecuador, decidi hacer algo al respecto. Oigan, en vista de todo el revuelo que causo la seleccion, oigan, en vista de todo el revuelo que causo el ganador, oigan, en vista del revuelo que causo el proyecto ganador del Museo Nacional del Ecuador, oigan, en vista del revuelo que causo este... Oigan en vista del revuelo que causo el proyecto ganador del Museo Nacional del Ecuador decidi hacer algo al respecto. Partiendo de la premisa de, que hubiese pasado si nosotros, los ecuatorianos, hubiesemos escogido que proyecto se iba a construir ahi? Porque a la final es algo para la gente, es algo para el pueblo, y creo que no deberia ser decidido por un grupo de personas selectas. Y por eso es que se me ocurrio hacer una pagina para que podamos votar cual es la opcion que nos hubiese gustado a cada uno de nosotros. Entonces, si tu hubieses sido el jurado, que opcion hubieses escogido? Quiza esta o esta o mas bien esta o cualquiera de las otras decenas de opciones que la gente presento y que eran muy buenas. Entonces el proceso es muy simple. Entras a la pagina, escoges tus top 3 proyectos favoritos y luego los puedes compartir en tus redes sociales para que mas personas puedan votar. Si crees que esto es algo que nos debieron haber dado la oportunidad de al menos aportar con nuestra opinion, yo te recomiendo que entres aqui y hagamos que nuestras voces se escuchen. Y si no, bueno, al menos lo intente, hice algo al respecto, aporte con mi granito de arena y puedo dormir tranquilo. Y nada, creo que ya solo estoy con sueno, pero voy a tratar de acabar esto hoy para dejarlo listo para manana. Son las 11 de la noche practicamente. Ya les aviso a que hora acabo. Quiza les dejo otro video con como hice la pagina o lo que sea, si les interesa. Y nada, vayan a votar. Nos vemos.

## Requisitos iniciales

- Plataforma de votacion publica.
- Flujo rapido para lanzar una primera version.
- Funcion para compartir una imagen de top 3 en redes sociales. La primera nota decia top 5; el audio de contexto creativo corrige a top 3. Mantenerlo configurable.
- Mantener la informacion del proyecto concentrada en pocos archivos.
- Investigar noticias, periodicos y publicaciones relacionadas cuando llegue el contexto completo.

## Pendientes de definicion

- Tema exacto de la votacion.
- Lista de opciones/candidatos a votar.
- Reglas: un voto por persona, top 5 ordenado, ranking abierto o cerrado.
- Datos a almacenar: votos, timestamp, IP/hash, user agent, nombre opcional, email opcional.
- Medidas anti-abuso.
- Hosting definitivo.
- Nombre publico llamativo del proyecto.
- Estilo visual de la imagen compartible.

## Notas tecnicas iniciales

- Para una version rapida, conviene evitar login si no es imprescindible.
- El top 5 compartible puede generarse en cliente con canvas/HTML-to-image o en servidor como PNG.
- Si se necesita persistencia simple y rapida: SQLite/Postgres ligero, Supabase, Turso, Neon o una tabla gestionada.
- El mayor riesgo no es tecnico, sino definir bien reglas de voto y evitar manipulacion obvia.

## Investigacion web inicial

Fuentes consultadas el 2026-07-08:

- Sitio oficial de la convocatoria: https://construccion.museonacional.gob.ec/
- Resultados Etapa 1, sitio oficial: https://construccion.museonacional.gob.ec/resultados-etapa-1/
- Etapa 2, sitio oficial: https://construccion.museonacional.gob.ec/etapa-2/
- Primicias, ganador y finalistas: https://www.primicias.ec/entretenimiento/cultura/nuevo-museo-nacional-ecuador-muna-quito-diseno-ganadores-concurso-127249/
- Primicias, reacciones y otros finalistas: https://www.primicias.ec/entretenimiento/cultura/diseno-museo-nacional-ecuador-opciones-opinion-redes-sociales-127344/
- Expreso: https://www.expreso.ec/quito/asi-diseno-ganador-construira-nuevo-museo-nacional-ecuador-288220.html
- Teleamazonas: https://www.teleamazonas.com/actualidad/noticias/ecuador/nuevo-museo-nacional-ecuador-muna-quito-diseno-121970/
- El Universo: https://www.eluniverso.com/entretenimiento/cultura/quito-ecuador-gobierno-nacional-museo-nacional-del-ecuador-daniel-noboa-quien-gano-el-concurso-del-museo-nacional-del-ecuador-donde-se-construira-el-nuevo-museo-nacional-del-ecuador-nota/

### Hechos base

- El nuevo Museo Nacional del Ecuador, MuNa, tendra edificio propio por primera vez.
- El terreno esta en Quito, en Eloy Alfaro y De la Republica, diagonal al parque La Carolina.
- La convocatoria fue internacional.
- Segun medios y sitio oficial, la etapa inicial recibio postulaciones de mas de 20 paises; las notas periodisticas hablan de 148 propuestas.
- El sitio oficial publico 20 equipos seleccionados para la Etapa 2; las notas periodisticas indican que 17 propuestas llegaron a la etapa final.
- Decision de producto actual: la votacion ciudadana usara los 20 equipos seleccionados, porque no se encontro una lista oficial publica completa de los 17 anteproyectos finales.
- El proyecto ganador fue anunciado el 6 de julio de 2026.
- El ganador es "Ecos del Sol", del Estudio Arquitectura Campo Baeza + MAODA.
- La construccion esta prevista para iniciar en 2027.
- Medios reportan una inversion alrededor de USD 95 a 100 millones.
- El nuevo edificio rondaria los 36.000 m2 y permitiria exhibir/conservar mucho mas patrimonio que la sede actual.
- Teleamazonas reporta que el Museo Nacional resguarda cerca de 1,4 millones de bienes y que alrededor del 99% no se exhibe por limitaciones de espacio y conservacion.

### Motivo social del proyecto

El concurso genero reacciones en redes sociales despues del anuncio del ganador. Primicias recogio comentarios criticos como "Otra plataforma financiera", "chat GPT se esforzaba mas" y "recalificacion urgente, por favor". La idea de la plataforma es canalizar ese revuelo en una votacion ciudadana no oficial: "si tu hubieses sido el jurado, que proyecto hubieses escogido?"

### Resultados conocidos

1. Primer lugar: Estudio Arquitectura Campo Baeza + MAODA, proyecto "Ecos del Sol".
2. Segundo lugar: MCMA-MP-EA, equipo ecuatoriano-espanol-brasilero.
3. Tercer lugar: SANAA + A0-CPA-JHS, equipo japones/ecuatoriano segun fuentes.

Menciones o propuestas destacadas en medios:

- Najas Arquitectos - Arata Isozaki.
- NietoSobejano RFS + Intemperie Studio + EMPTY + ARUP.
- Consorcio Norte del Sur, mencionado por El Universo como mencion de honor.
- B720 Arquitectura & LERA, mencionado por El Universo como mencion de honor.

### Lista oficial de equipos seleccionados en Etapa 1

Esta lista es la base canonica de opciones para votar. Marcar estado como "seleccionado etapa 1" y no como "finalista" salvo confirmacion especifica:

1. Diego Patricio Oleas Serrano.
2. Estudio Arquitectura Campo Baeza + MAODA.
3. Brasil Arquitetura.
4. Aires Mateus III, LDA.
5. Undurraga Deves Arquitectos.
6. Arquitetos Associados.
7. MCMA-MP-EA.
8. Mario Cucinella Architects SURL.
9. Consorcio Norte del Sur.
10. PRODUCTORA.
11. Bermudez + Endara Arquitectos.
12. B720 Arquitectura & LERA.
13. OMA + AFRA.
14. Nieto Sobejano Arquitectos.
15. Rafael Vinoly Architects.
16. MoneoMoneo BrockMarvel.
17. Najas Arquitectos - Arata Isozaki.
18. Skidmore, Owings & Merrill, SOM.
19. BIG + EFE + DLPS.
20. SANAA + A0-CPA-JHS.

## Idea de producto

### Nombre publico posible

- Tu MuNa.
- Vota tu MuNa.
- El MuNa que elegiamos.
- El MuNa de la gente.
- Mi MuNa.
- MuNa Popular.
- Si yo fuera jurado.
- Jurado Ciudadano MuNa.

Recomendacion inicial: `Vota tu MuNa`, por claridad y llamada directa a accion.

### Frase de entrada

En vista del revuelo que causo el proyecto ganador del nuevo Museo Nacional del Ecuador, hagamos la pregunta simple: si tu hubieses sido jurado, que propuesta habrias escogido?

### Flujo MVP

1. Landing con contexto breve y CTA: "Vota tu top 3".
2. Galeria de proyectos con imagen, nombre, equipo y descripcion corta.
3. Usuario selecciona y ordena su top 3.
4. Confirma voto.
5. Se genera una imagen compartible con su top 3 y un enlace para invitar a otros a votar.
6. Opcional: mostrar resultados agregados despues de votar.

### Reglas iniciales de votacion

- Top 3 ordenado.
- Puntaje sugerido: 1er lugar = 5 puntos, 2do = 3 puntos, 3ro = 1 punto.
- Sin login en MVP.
- Bloqueo suave por navegador/localStorage.
- Si hay backend, guardar hash de IP + user agent + timestamp para reducir abuso sin almacenar datos personales directos.
- Si no hay backend a tiempo, construir demo funcional con dataset local y persistencia pendiente.

### Datos minimos de cada proyecto

- `id`
- `nombre`
- `equipo`
- `posicion_oficial` si aplica
- `estado`: ganador, segundo, tercero, finalista, seleccionado_etapa_1
- `descripcion`
- `imagen_url` o `imagen_local`
- `fuente_url`

### Dataset semilla recomendado

Para lanzar rapido, empezar con 6 tarjetas:

1. Ecos del Sol - Campo Baeza + MAODA.
2. MCMA-MP-EA.
3. SANAA + A0-CPA-JHS.
4. Najas Arquitectos - Arata Isozaki.
5. NietoSobejano RFS + Intemperie Studio + EMPTY + ARUP.
6. Consorcio Norte del Sur o B720 Arquitectura & LERA, segun disponibilidad visual.

La aplicacion debe mantener los 20 equipos como opciones de votacion, incluso si despues se consigue mas evidencia sobre cuales fueron los 17 anteproyectos finales.

## MVP anterior eliminado

Fecha: 2026-07-08.

El prototipo estatico inicial fue eliminado por decision del usuario. Sus archivos ya no son la base de trabajo:

- `index.html`: estructura de la pagina.
- `styles.css`: interfaz responsive.
- `app.js`: dataset semilla, seleccion de top 3, voto local y exportacion de imagen.

Funcionamiento actual:

- Votacion top 3 en navegador.
- Reordenamiento del top 3.
- Persistencia local con `localStorage`.
- Resultados demo calculados solo con el voto guardado en ese navegador.
- Generacion de imagen PNG con el top 3 usando `canvas`.
- Boton de compartir con Web Share API cuando el navegador lo soporta.
- Fuentes visibles dentro de la pagina.

Limites de ese prototipo anterior:

- No hay backend todavia; no existen resultados agregados reales.
- El bloqueo de voto es local y suave.
- Varias opciones usan imagenes periodisticas externas solo como referencia visual.
- El dataset actual pasa a 20 equipos seleccionados, con Supabase como fuente runtime prevista.

Siguiente decision tecnica recomendada:

- Para publicar rapido: hosting estatico en Cloudflare Pages o Vercel.
- Para votos reales: Supabase o Turso con tabla `votes`.
- Guardar cada voto con dos favoritos, correo normalizado, timestamp y senales anti-abuso no publicas.
- Mostrar resultados agregados solo despues de votar.
