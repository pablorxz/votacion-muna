# Server-side API - Nuestro MuNa

Esta capa usa Cloudflare Pages Functions. No contiene UI; expone endpoints HTTP para que el frontend pueda integrarse sin tocar claves secretas.

## Variables

En Cloudflare Pages configurar:

```text
PUBLIC_SUPABASE_URL=https://fbbsesfbyaiqwzhfemgi.supabase.co
PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
SUPABASE_SECRET_KEY=...
VOTE_HASH_SALT=...
ALLOWED_ORIGINS=https://nuestromuna.com
PUBLIC_TURNSTILE_SITE_KEY=...
TURNSTILE_SECRET_KEY=...
TURNSTILE_REQUIRED=true
```

Notas:

- `SUPABASE_SECRET_KEY` o `SUPABASE_SERVICE_ROLE_KEY` solo se usa en servidor.
- `VOTE_HASH_SALT` se usa para hashear IP, user agent y fingerprint opcional.
- `ALLOWED_ORIGINS` es opcional si el frontend consume la API desde el mismo dominio.
- `PUBLIC_TURNSTILE_SITE_KEY` es publico y lo usa el frontend para renderizar el widget.
- `TURNSTILE_SECRET_KEY` es privado y solo lo usa `/api/vote` para validar tokens contra Cloudflare.
- `TURNSTILE_REQUIRED=true` debe usarse en produccion. En local o smoke tests se puede dejar en `false`.

## Endpoints

### `GET /api/proposals`

Devuelve configuracion de campana, total de votos y las 20 propuestas activas con imagenes/carrusel.

### `GET /api/results`

Devuelve el preview bloqueado del top 3:

- `unlocked: false`
- `top3` con posicion y conteo, sin nombres ni imagenes claras.

Si la votacion esta cerrada, devuelve resultados completos.

### `GET /api/recent-votes?limit=10`

Devuelve ultimos votos anonimizados:

- `firstNamePublic`
- `createdAt`
- `message`

No expone apellido, correo ni datos de contacto.

### `POST /api/vote`

Body:

```json
{
  "name": "Ana Maria",
  "email": "ana@example.com",
  "proposalIds": ["campo-baeza-maoda", "sanaa-a0-cpa-jhs"],
  "consent": true,
  "turnstileToken": "token-generado-por-cloudflare",
  "clientFingerprint": "opcional"
}
```

Validaciones:

- nombre obligatorio.
- correo valido.
- exactamente dos propuestas distintas.
- consentimiento obligatorio.
- Turnstile obligatorio si `TURNSTILE_REQUIRED=true`.
- correo duplicado devuelve `409` con `email_already_used`.

Respuesta exitosa:

- `ok: true`
- `firstNamePublic`
- `totalVotes`
- `results` desbloqueados
- `selectedPositions`

### `POST /api/check-vote`

Body:

```json
{
  "email": "ana@example.com"
}
```

Si existe voto para ese correo, devuelve ranking desbloqueado. Si no existe, devuelve:

```json
{
  "hasVoted": false,
  "message": "No encontramos un voto con este correo. Elige tus dos favoritos para desbloquear el ranking."
}
```

## Pruebas

```bash
npm test
npm run test:api:live
```

`npm test` usa mocks y cubre el flujo de voto sin escribir en Supabase.

`npm run test:api:live` valida lecturas reales y errores seguros contra Supabase. No registra votos reales.
