# Proyectos MuNa para FrontEnd

Fecha de recoleccion: 2026-07-08.

Esta carpeta contiene un dataset inicial para alimentar las tarjetas del FrontEnd de Nuestro MuNa. La informacion prioriza fuentes oficiales y medios con publicacion directa sobre el concurso.

Decision de producto: la votacion usara los 20 equipos seleccionados por la fuente oficial. El JSON queda como dataset semilla/auditoria; la aplicacion publicada debe leer propuestas desde Supabase para poder corregir nombres, descripciones e imagenes sin redeploy.

Estado Supabase:

- Metadata de 20 propuestas cargada en `public.proposals`.
- Todas las propuestas quedaron activas para el prototipo.
- `image_path` apunta a la primera imagen normalizada en 11 propuestas.
- 9 propuestas siguen sin imagen local disponible.
- Las imagenes normalizadas deben subirse al bucket `proposal-renders` antes de publicarlas desde Supabase Storage.

## Archivos

- `proyectos.json`: dataset consumible por FrontEnd.
- `imagenes/`: subcarpetas normalizadas por proyecto. Solo hay imagenes cuando se encontro una imagen local y el proyecto pudo identificarse con confianza.

## Convencion de imagenes

Las imagenes normalizadas viven en:

```text
imagenes/<numero>-<slug>/<orden>.<extension>
```

Ejemplos:

- `imagenes/01-campo-baeza-maoda/01.jpg`.
- `imagenes/01-campo-baeza-maoda/02.jpg`.
- `imagenes/07-nieto-sobejano-intemperie-empty-arup/01.png`.

Reglas:

- `imagenes/` es la ubicacion canonica de imagenes para el dataset local.
- El orden de visualizacion se define por el numero del archivo: `01`, `02`, `03`, etc.
- `01` funciona como portada por defecto.
- Para cambiar la portada o el orden del carrusel, renombrar los numeros dentro de la carpeta del proyecto.
- Si una propuesta no tiene imagen, su arreglo `imagenes` queda vacio en `proyectos.json`.
- Las carpetas normalizadas sin imagen usan `.gitkeep` para conservarse en Git.

## Datos de Instagram

Cada entrada de `proyectos.json` incluye un objeto `instagram` migrado desde el `instagram.md` original.

Campos:

- `archivo_original`: ruta historica del markdown desde donde se migro la informacion.
- `numero`: numero editorial del proyecto.
- `estudio`: estudio/equipo segun la ficha.
- `proyecto`: nombre de proyecto segun la ficha.
- `enlace_raw`: valor literal escrito en el markdown original.
- `url`: URL extraida si existe.
- `enlace_estado`: `disponible`, `pendiente` o `no_disponible`.
- `texto_original`: texto completo copiado desde la seccion "Texto original de Instagram".
- `texto_estado`: `copiado`, `pendiente` o `no_disponible`.

## Checklist Instagram

La informacion de `checklist-instagram.md` tambien fue migrada a `proyectos.json`.

En `metadata.instagram_checklist` quedan la fecha de revision, la leyenda y el conteo original: 14 con Instagram completo, 2 revisados sin Instagram, 4 pendientes y 20 proyectos en total.

Tambien queda una validacion en `metadata.instagram_checklist.validacion_json`. El checklist se conserva como fuente historica, pero para saber si el texto fue realmente copiado hay que usar `instagram.texto_estado`. Al migrar, 7 registros marcados como `instagram_completo` tienen texto copiado y 7 tienen enlace pero texto `no_disponible`.

Cada proyecto incluye `checklist_instagram` con:

- `completado`: booleano para saber si la revision esta cerrada.
- `estado`: `instagram_completo`, `revisado_sin_instagram` o `pendiente`.
- `etiqueta`: texto resumido del estado.
- `nota`: nota limpia para uso interno.
- `linea_original`: linea exacta migrada desde el checklist.

Los `instagram.md`, `checklist-instagram.md` y las carpetas antiguas de proyecto fueron reemplazados por `proyectos.json` y `imagenes/`.

## Estado del dataset

- La fuente oficial lista 20 equipos seleccionados en Etapa 1.
- La Etapa 2 confirma que esos 20 equipos recibieron las bases tecnicas.
- Medios reportan que 17 propuestas llegaron a la fase final, pero no se encontro una lista oficial publica completa de esos 17 anteproyectos.
- La votacion ciudadana usara los 20 equipos para evitar depender de una lista final incompleta.
- Hay informacion visual y conceptual verificable para:
  - Estudio Arquitectura Campo Baeza + MAODA, ganador, proyecto "Ecos del Sol".
  - MCMA-MP-EA, segundo lugar.
  - SANAA + A0-CPA-JHS, tercer lugar.
  - Consorcio Norte del Sur, mencion de honor, proyecto "Estratos de la Memoria".
  - Najas Arquitectos - Arata Isozaki, finalista destacado por Primicias y documentado por el equipo.
  - NietoSobejano RFS + Intemperie Studio + EMPTY + ARUP, finalista destacado por Primicias.
  - Arquitetos Associados, propuesta Etapa 2 documentada por el equipo.
- Hay nombre de proyecto y mencion verificable, pero sin render descargable:
  - B720 Arquitectura & LERA, mencion de honor, proyecto "Tipografia de Memoria".
- Para los demas equipos, la ficha incluye datos oficiales de equipo, director y pais, pero el concepto/render queda marcado como pendiente.

## Resumen corto para tarjetas

| Equipo | Proyecto / concepto | Estado para FrontEnd |
| --- | --- | --- |
| Campo Baeza + MAODA | "Ecos del Sol": caja de luz y sombra para custodiar el patrimonio. | Usable con 4 imagenes |
| MCMA-MP-EA | Barras paralelas, patios de luz/sombra y piel de ladrillo. | Usable con 1 imagen |
| SANAA + A0-CPA-JHS | Capas superpuestas que conectan historia, cultura y paisaje. | Usable con 1 imagen |
| B720 Arquitectura & LERA | "Tipografia de Memoria"; mencion de honor. | Usable sin render |
| Consorcio Norte del Sur | "Estratos de la Memoria"; mencion de honor y render exterior publicado. | Usable con 1 imagen |
| Najas Arquitectos - Arata Isozaki | Esfera central, piel ceramica 3D y museografia por ejes curatoriales. | Usable con 3 imagenes |
| NietoSobejano RFS + Intemperie Studio + EMPTY + ARUP | Finalista con render publicado; memoria conceptual pendiente. | Usable con 1 imagen |
| Diego Patricio Oleas Serrano | Seleccionado Etapa 1; falta confirmar si entrego anteproyecto final. | Pendiente |
| Brasil Arquitetura | Seleccionado Etapa 1; falta confirmar si entrego anteproyecto final. | Pendiente |
| Aires Mateus III, LDA | Seleccionado Etapa 1; falta confirmar si entrego anteproyecto final. | Pendiente |
| Undurraga Deves Arquitectos | Seleccionado Etapa 1; falta confirmar si entrego anteproyecto final. | Pendiente |
| Arquitetos Associados | "Museu Nacional do Equador": luz ecuatorial, paisaje volcanico, cobre y basalto. | Usable con 10 imagenes |
| Mario Cucinella Architects SURL | Seleccionado Etapa 1; falta confirmar si entrego anteproyecto final. | Pendiente |
| PRODUCTORA | Seleccionado Etapa 1; falta confirmar si entrego anteproyecto final. | Pendiente |
| Bermudez + Endara Arquitectos | Seleccionado Etapa 1; falta confirmar si entrego anteproyecto final. | Pendiente |
| OMA + AFRA | Seleccionado Etapa 1; falta confirmar si entrego anteproyecto final. | Pendiente |
| Rafael Vinoly Architects | Seleccionado Etapa 1; falta confirmar si entrego anteproyecto final. | Pendiente |
| MoneoMoneo BrockMarvel | Seleccionado Etapa 1; falta confirmar si entrego anteproyecto final. | Pendiente |
| Skidmore, Owings & Merrill (SOM) | Seleccionado Etapa 1; falta confirmar si entrego anteproyecto final. | Pendiente |
| BIG + EFE + DLPS | Seleccionado Etapa 1; falta confirmar si entrego anteproyecto final. | Pendiente |

## Uso recomendado en FrontEnd

- Usar `frontend_status = "usable"` para tarjetas con informacion visual/conceptual suficiente.
- Usar `frontend_status = "usable_sin_render"` solo si se acepta mostrar una tarjeta sin render.
- No presentar como "finalista" a los equipos con `estado_concurso = "seleccionado_etapa_1"` hasta confirmar que estuvieron entre los 17 anteproyectos finales.
- Leer propuestas desde Supabase en runtime; usar `proyectos.json` para recargar o auditar datos, no como fuente directa de produccion.
- Mantener orden aleatorio en la UI, como indica `frontend.md`; el orden del JSON es solo editorial/investigativo.

## Sincronizacion con Supabase

El script [scripts/sync-supabase-content.mjs](../scripts/sync-supabase-content.mjs) sincroniza este dataset con Supabase:

```bash
node scripts/sync-supabase-content.mjs --dry-run --skip-upload
node scripts/sync-supabase-content.mjs
```

Usa `proyectos.json` como fuente, hace upsert de `public.proposals`, hace upsert de `public.proposal_images` y sube los archivos de `imagenes/` al bucket `proposal-renders`.

## Enlaces para descarga manual

Estos enlaces ayudan a buscar o pedir assets cuando no hay imagen directa descargable. No son prueba suficiente de que el equipo entrego una de las 17 propuestas finales.

| Equipo | Enlaces utiles |
| --- | --- |
| B720 Arquitectura & LERA | https://www.instagram.com/b720arquitectos/ / https://b720.com/ |
| Diego Patricio Oleas Serrano | https://www.instagram.com/diegooleasserrano/ |
| Brasil Arquitetura | https://www.instagram.com/brasilarquitetura/ / https://www.brasilarquitetura.com/ |
| Aires Mateus III, LDA | https://www.instagram.com/_airesmateus/ / https://www.airesmateus.com/ |
| Undurraga Deves Arquitectos | https://www.instagram.com/undurraga.deves/ / http://www.undurragadeves.cl/ |
| Arquitetos Associados | https://www.instagram.com/arquitetosassociados/ / https://arquitetosassociados.arq.br/ |
| Mario Cucinella Architects SURL | https://www.instagram.com/mario_cucinella_architects/ / https://www.mcarchitects.it/ |
| PRODUCTORA | https://productora-df.com.mx/en/news/concurso-museo-nacional-del-ecuador/ / https://www.instagram.com/productora_df/ |
| Bermudez + Endara Arquitectos | https://www.instagram.com/endara.arquitectos/ / https://www.instagram.com/p/DagfmIkoNgR/ |
| OMA + AFRA | https://www.instagram.com/oma.eu/ / https://afra.ec/ |
| Rafael Vinoly Architects | https://www.instagram.com/p/DHg5yCwM01m/ / https://vinoly.com/ |
| MoneoMoneo BrockMarvel | https://www.moneobrock.com/ / https://www.linkedin.com/company/marveldesigns/ |
| Skidmore, Owings & Merrill (SOM) | https://www.instagram.com/skidmoreowingsmerrill/ / https://www.som.com/ |
| BIG + EFE + DLPS | https://big.dk/ / https://www.felipeescudero.com/ / https://dlpsarquitectos.com/ |
| NietoSobejano RFS + Intemperie Studio + EMPTY + ARUP | https://www.nietosobejano.com/ / https://www.instagram.com/nietosobejanoarquitectos/ |

## Nota de derechos

Las imagenes descargadas provienen de medios o publicaciones externas. Sirven para prototipo editorial interno y preparacion del FrontEnd. Antes de publicar en `nuestromuna.com`, revisar permisos, atribucion y/o reemplazar por assets oficiales autorizados.

## Fuentes principales

- Sitio oficial, Resultados Etapa 1: https://construccion.museonacional.gob.ec/resultados-etapa-1/
- Sitio oficial, Etapa 2: https://construccion.museonacional.gob.ec/etapa-2/
- Primicias, ganador y top 3: https://www.primicias.ec/entretenimiento/cultura/nuevo-museo-nacional-ecuador-muna-quito-diseno-ganadores-concurso-127249/
- Primicias, finalistas destacados: https://www.primicias.ec/entretenimiento/cultura/diseno-museo-nacional-ecuador-opciones-opinion-redes-sociales-127344/
- La Hora, menciones de honor: https://www.lahora.com.ec/sociedad/museo-nacional-del-ecuador-ya-tiene-diseno-y-costara-100-millones-20260706-0009.html
- Arquitectura en Blanco, renders del ganador: https://arquitecturaenblanco.com/campo-baeza-maoda-museo-nacional-ecuador/
- Najas Arquitectos, propuesta MuNa: https://www.instagram.com/p/DadoDzmmAhg/
- Najas Arquitectos, video de propuesta: https://www.youtube.com/watch?v=1Dx8vwiCLgo
- Diez+Muller, render de Consorcio Norte del Sur: https://www.facebook.com/DiezMullerArquitectos/posts/1492341336030560/
- PRODUCTORA, equipo seleccionado: https://productora-df.com.mx/en/news/concurso-museo-nacional-del-ecuador/
- Arquitetos Associados, propuesta Etapa 2: https://www.instagram.com/p/DagzY5qlHXU/
