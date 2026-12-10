# Reglas de Desarrollo e Ingeniería

## Stack Tecnológico
- **Framework:** React + Vite con TypeScript (SPA). Enrutado con **React Router** (`createBrowserRouter`). No se usa Next.js.
- **Estilos:** Tailwind CSS v4 + componentes limpios (shadcn/ui). Añadir componentes con `npx shadcn@latest add <componente>`.
- **Diseño:** *Mobile-First* con alto contraste y botones grandes (pensado para entrenadores usando teléfonos bajo el sol en cancha). Menú inferior fijo en móvil.
- **Base de Datos, Auth y Storage:** Supabase (PostgreSQL + Row Level Security) a través de `@supabase/supabase-js`.

## Estructura de Carpetas
- `src/app/` — configuración de la app (router).
- `src/pages/` — una página por ruta. Solo composición visual.
- `src/components/ui/` — componentes de shadcn/ui.
- `src/components/layout/` — layout general (encabezado, menú inferior).
- `src/lib/` — utilidades y el cliente único de Supabase (`supabase.ts`).
- `src/services/` — (cuando haga falta) acceso a datos por módulo. Los componentes nunca llaman a Supabase directamente.
- `supabase/migrations/` — scripts SQL de migración.

## Variables de Entorno
- Copiar `.env.example` a `.env.local` y completar `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
- Nunca usar la `service_role` key en el frontend: todo el código corre en el navegador.

## Reglas Estrictas de Código
1. **Seguridad Multi-tenant:** Jamás crear una consulta o tabla sin validar el `academy_id` del usuario autenticado. Implementar políticas RLS (Row Level Security) en todas las migraciones SQL. Como es una SPA, la seguridad depende por completo de RLS: el filtro en el cliente no es una protección.
2. **Desarrollo Iterativo:** Construir estrictamente el módulo solicitado. No generar código adelantado de módulos futuros.
3. **Código Modular:** Separar la lógica de base de datos/servicios de los componentes visuales. Mantener archivos cortos y claros para facilitar auditorías externas de código.
4. **Idioma:** Todo el código (variables, funciones, tablas, comentarios) debe escribirse en **inglés**. Toda la interfaz de usuario (textos, botones, mensajes) debe estar en **español**.

## Flujo de Trabajo Obligatorio
- Antes de escribir código de un nuevo módulo, presentar un breve plan de archivos a crear/modificar y esperar confirmación del usuario.
- Generar siempre los scripts SQL de migración en una carpeta `/supabase/migrations` para poder auditarlos antes de aplicarlos.
- Antes de abrir un PR: `npm run build` y `npm run lint` sin errores.
