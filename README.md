# Tennis SaaS

Plataforma SaaS multi-tenant para academias de tenis: planificación de entrenamientos en cancha y seguimiento del progreso de los alumnos.

## Requisitos
- Node.js 20.19+ (recomendado 22)
- Un proyecto de Supabase

## Puesta en marcha
```bash
npm install
cp .env.example .env.local   # completa VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY
npm run dev
```

## Scripts
- `npm run dev` — servidor de desarrollo
- `npm run build` — verificación de tipos y build de producción
- `npm run lint` — lint con oxlint
- `npm run preview` — sirve el build localmente

Las reglas de desarrollo están en [CLAUDE.md](./CLAUDE.md).
