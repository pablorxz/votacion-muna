# AGENTS.md

## Proyecto

- Campana publica: **Nuestro MuNa**.
- Dominio previsto: `nuestromuna.com`.
- Hashtag base: `#NuestroMuNa`.
- Repositorio de trabajo: `votacion-muna`.

## Estado actual

- El proyecto esta en fase de definicion de producto.
- La votacion usara los **20 equipos seleccionados** por la fuente oficial, no una lista incompleta de 17 anteproyectos finales.
- El dataset local vive como fuente semilla/auditoria; el frontend debe leer propuestas desde Supabase en runtime para poder editar nombres, descripciones e imagenes sin redeploy.
- Se puede avanzar backend, Supabase Storage y endpoints server-side antes de tener lista la UI final.
- No escribir codigo de frontend final hasta que el prototipo visual este integrado o el usuario lo pida explicitamente.
- El prototipo estatico anterior fue eliminado por decision del usuario.
- Mantener el contexto principal concentrado en pocos archivos.

## Mapa de documentos

- `AGENTS.md`: instrucciones operativas para agentes y decisiones estables del proyecto.
- `contexto.md`: investigacion, antecedentes, fuentes y datos conocidos sobre el concurso del MuNa.
- `estrategia.md`: estrategia de viralidad, tesis de campana, loop viral y principios de producto.
- `video.md`: hook, estructura y guion base del video de lanzamiento.
- `frontend.md`: experiencia de usuario, pantallas, jerarquia visual y copy de interfaz.
- `frontend-alt.md`: exploracion alternativa tipo Tinder; no reemplaza a `frontend.md` salvo decision explicita del usuario.
- `backend.md`: modelo de datos, privacidad, validaciones, Supabase, Storage y Realtime.
- `.agents/skills/supabase`: skill local instalado para tareas de Supabase.
- `.agents/skills/supabase-postgres-best-practices`: skill local instalado para diseno y revision de Postgres.

Antes de proponer cambios de producto, revisar `estrategia.md`. Antes de hablar de datos, propuestas o fuentes, revisar `contexto.md`. Antes de tocar el guion del lanzamiento, revisar `video.md`. Antes de definir pantallas, copy de interfaz o flujo de usuario, revisar `frontend.md`; si se esta explorando el flujo tipo Tinder, revisar tambien `frontend-alt.md`. Antes de definir tablas, almacenamiento, validaciones de voto, privacidad o Supabase, revisar `backend.md`.

## Herramientas de agente

- Supabase MCP configurado para el proyecto `fbbsesfbyaiqwzhfemgi`.
- Para tareas de Supabase, usar el MCP antes que CLI salvo que el usuario pida explicitamente otra cosa.
- Para cualquier tarea de Supabase, leer y aplicar `.agents/skills/supabase/SKILL.md`.
- Para disenar o revisar SQL, esquema, indices, RLS o consultas Postgres, leer y aplicar `.agents/skills/supabase-postgres-best-practices/SKILL.md`.
- Los skills fueron instalados con `npx skills add supabase/agent-skills`; reiniciar Codex si no aparecen cargados automaticamente.

## Objetivo

Crear una aplicacion web mobile-first para una votacion ciudadana no oficial sobre las propuestas del nuevo Museo Nacional del Ecuador.

La pregunta central de la campana es:

> Si el MuNa es nuestro, cual habrias elegido tu?

## Principios de producto

- El ingreso desde redes debe ser inmediato.
- La votacion debe tomar menos de un minuto.
- El flujo debe funcionar muy bien en celular.
- La persona debe escoger sus dos propuestas favoritas, sin ranking.
- Las opciones de votacion son los 20 equipos seleccionados por la fuente oficial.
- Despues de votar, el producto principal es una imagen compartible con sus dos favoritos.
- Mostrar prueba social: numero total de votos y ultimos votos en tiempo real.
- Antes de votar, mostrar el top 3 blurreado con medallas y cantidad de votos.
- Desbloquear resultados despues de votar.
- Si alguien ya voto y vuelve, puede usar "Ya votaste? Mira el ranking" e ingresar su correo para desbloquear el ranking actualizado.
- Mostrar las opciones en orden aleatorio para cada usuario.
- La interfaz debe ser informativa pero ligera: render, nombre, equipo, descripcion corta y detalle expandible.
- Dejar claro que es una votacion ciudadana no oficial.
- La votacion debe durar 7 dias desde el 8 de julio de 2026.
- El cierre configurado es el 15 de julio de 2026 a las 23:59 UTC-5.

## Datos del votante

Propuesta actual:

- Nombre.
- Correo electronico.

Reglas:

- Un voto por correo electronico.
- No pedir telefono salvo que el usuario lo confirme en el futuro.
- No publicar ni compartir datos personales.
- Si se muestran ultimos votos, mostrar solo el primer nombre y nunca mostrar apellido, inicial de apellido ni correo.

Microcopy aprobado:

> Tu correo nos ayuda a evitar votos repetidos. No lo vamos a publicar ni compartir.

## Reglas pendientes

- La direccion actual es elegir dos favoritos, no top 3 ni top 5.
- Confirmar backend, hosting y estrategia anti-abuso.

## Notas de implementacion futura

- Priorizar carga rapida y mobile-first.
- Evitar login.
- Usar una base real para votos antes de publicar resultados agregados.
- Considerar Supabase, Turso, Neon o una base serverless equivalente.
- Guardar timestamps y senales anti-abuso sin exponer datos personales.
- Incluir consentimiento claro para el uso de nombre y correo.
