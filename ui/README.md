# UI - Nuestro MuNa

App Svelte + Vite migrada desde el prototipo de Claude Design.

## Desarrollo

```bash
npm run dev
```

Vite levanta el frontend y proxifica `/api` a `http://localhost:8788`.

## Build

```bash
npm run build
```

Salida: `ui/dist/`.

## Pruebas E2E

```bash
npm run test:e2e
```

La prueba E2E levanta `scripts/e2e-server.mjs`, sirve `ui/dist/` y responde `/api/*` con un servidor controlado en memoria para no registrar votos reales en Supabase.

Notas de integracion:

- La API server-side ya vive en `functions/api/`.
- El frontend debe consumir `/api/proposals`, `/api/results`, `/api/recent-votes`, `/api/vote` y `/api/check-vote`.
- El widget de Turnstile debe ir en el popup de voto y enviar `turnstileToken` a `/api/vote`.
