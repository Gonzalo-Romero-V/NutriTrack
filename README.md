# NutriTrack

Aplicación web para seguimiento nutricional y de salud que integra datos de wearables a través de Google Fit y proporciona recomendaciones personalizadas generadas por IA.

## 🎯 Características Principales

- **Autenticación con Google OAuth 2.0** - Login unificado que autoriza acceso a Google Fit
- **Sincronización con Google Fit** - Obtención automática de métricas de salud (pasos, calorías, peso, frecuencia cardíaca)
- **Recomendaciones con IA** - Sugerencias personalizadas generadas por OpenAI basadas en métricas del usuario
- **Visualización de Métricas** - Dashboards interactivos con gráficos y tendencias usando Recharts
- **Roles y Permisos** - Sistema de pacientes y nutricionistas con gestión de relaciones

## 🏗️ Arquitectura

```
Wearables → Google Fit → Backend API → Frontend Web
```

**Flujo de datos:**
1. Usuario se autentica con Google OAuth (autoriza acceso a Google Fit)
2. Backend sincroniza métricas desde Google Fit API
3. Backend procesa datos y genera indicadores
4. Backend genera recomendaciones personalizadas con OpenAI
5. Frontend visualiza métricas y recomendaciones en dashboards

## 📁 Estructura del Proyecto

```
NutriTrack/
├── frontend/          # Next.js App Router + React + TypeScript
├── backend/           # Express + TypeScript + Prisma
├── docs/              # Documentación técnica completa
└── README.md          # Este archivo
```

Para detalles de arquitectura, consulta la [documentación completa](docs/readme.md).

## 🚀 Inicio Rápido

### Prerrequisitos

- Node.js 18+ y npm
- PostgreSQL 14+
- Cuenta de Google Cloud (para OAuth y Google Fit API)
- Cuenta de OpenAI (para recomendaciones IA)

### Opción 1: Ejecutar Todo Junto (Recomendado)

**⚠️ Importante: Todos los comandos siguientes se ejecutan desde la raíz del proyecto (`NutriTrack/`).**

La forma más rápida de iniciar el proyecto completo con hot reload automático:

```bash
# 1. Instalar dependencias en todos los proyectos (raíz, backend y frontend)
npm run install:all

# 2. Configurar variables de entorno
cd backend && cp .env.example .env && cd ../frontend && cp .env.example .env
# Editar los archivos .env con tus credenciales

# 3. Configurar base de datos (solo primera vez)
cd backend
npx prisma generate
npx prisma db push
cd ..

# 4. Ejecutar backend y frontend simultáneamente (desde la raíz)
npm run dev
```

**Nota:** El comando `npm run dev` debe ejecutarse desde la raíz para que funcione correctamente con `concurrently`.

Esto iniciará ambos servicios con hot reload automático:
- **Backend:** `http://localhost:3001` (con nodemon para recarga automática)
- **Frontend:** `http://localhost:3000` (con Next.js hot reload)

### Opción 2: Ejecutar por Separado

Si prefieres ejecutar los servicios individualmente:

**Frontend:**
```bash
cd frontend
npm install
cp .env.example .env
# Editar .env con tus credenciales
npm run dev
```

El frontend estará disponible en `http://localhost:3000`

**Backend:**
```bash
cd backend
npm install
cp .env.example .env
# Editar .env con tus credenciales (DATABASE_URL, etc.)

# Configurar base de datos
npx prisma generate
npx prisma db push

# Iniciar servidor
npm run dev
```

El backend estará disponible en `http://localhost:3001`

## 🎨 Sistema de Diseño

**Color principal:** `#57b1a5` (teal/verde azulado)

El sistema de diseño incluye paleta de colores completa, tipografía (Inter), componentes UI y guías de espaciado. Consulta [docs/frontend/design-system.md](docs/frontend/design-system.md) para detalles completos.

## 🛠️ Stack Tecnológico

### Frontend
- **Next.js 14+** (App Router) - Framework React con SSR
- **React 18+** - Biblioteca de UI
- **TypeScript** - Tipado estático
- **Tailwind CSS** - Framework de utilidades CSS
- **shadcn/ui** - Componentes UI reutilizables
- **Recharts** - Visualización de datos
- **React Query** - Gestión de estado del servidor
- **Axios** - Cliente HTTP

### Backend
- **Node.js** - Runtime de JavaScript
- **Express** - Framework web
- **TypeScript** - Tipado estático
- **Prisma ORM** - Acceso a base de datos
- **PostgreSQL 14+** - Base de datos relacional

### Servicios Externos
- **Google OAuth 2.0** - Autenticación y autorización
- **Google Fit API** - Datos de salud desde wearables
- **OpenAI API** - Generación de recomendaciones con IA

## 📝 Scripts Disponibles

### Comandos Conjuntos (desde la raíz del proyecto)

**⚠️ Estos comandos deben ejecutarse desde la raíz (`NutriTrack/`):**

Ejecutan backend y frontend simultáneamente con hot reload automático:

- `npm run dev` - Ejecuta backend y frontend simultáneamente (recomendado para desarrollo)
- `npm run install:all` - Instala dependencias en todos los proyectos (raíz, backend y frontend)
- `npm run build` - Build de producción de ambos proyectos
- `npm run build:backend` - Build solo del backend
- `npm run build:frontend` - Build solo del frontend
- `npm run dev:backend` - Ejecuta solo el backend (desde la raíz)
- `npm run dev:frontend` - Ejecuta solo el frontend (desde la raíz)

### Comandos Individuales - Backend

Ejecutar desde `backend/`:

- `npm run dev` - Servidor de desarrollo con nodemon (hot reload mejorado)
- `npm run dev:tsx` - Alternativa con tsx watch (si prefieres esta opción)
- `npm run build` - Compilar TypeScript a JavaScript
- `npm run start` - Servidor de producción (requiere build previo)
- `npm run prisma:generate` - Generar Prisma Client
- `npm run prisma:migrate` - Ejecutar migraciones de base de datos
- `npm run prisma:studio` - Abrir Prisma Studio (interfaz visual de BD)

### Comandos Individuales - Frontend

Ejecutar desde `frontend/`:

- `npm run dev` - Servidor de desarrollo con hot reload mejorado
- `npm run build` - Build de producción
- `npm run start` - Servidor de producción (requiere build previo)
- `npm run lint` - Ejecutar linter ESLint

### Notas sobre Hot Reload

- **Backend:** Usa `nodemon` para detectar cambios en archivos `.ts` y `.json` automáticamente
- **Frontend:** Next.js tiene hot reload nativo mejorado con polling para mejor detección en Windows
- **Ambos juntos:** El comando `npm run dev` desde la raíz ejecuta ambos con logs diferenciados por color

## 🔐 Variables de Entorno

Ver archivos `.env.example` en `frontend/` y `backend/` para la lista completa de variables requeridas.

## 📚 Documentación

Toda la documentación técnica está organizada en `docs/`:

### Navegación Rápida
- **[Índice General](docs/readme.md)** - Guía de navegación completa
- **[Arquitectura](docs/architecture/overview.md)** - Diagramas y flujos de datos
- **[Stack Tecnológico](docs/architecture/technologies.md)** - Tecnologías y versiones

### Por Capa
- **Backend**: [Overview](docs/backend/overview.md) | [API](docs/backend/api.md) | [Autenticación](docs/backend/authentication.md) | [Servicios](docs/backend/services.md)
- **Frontend**: [Overview](docs/frontend/overview.md) | [Sistema de Diseño](docs/frontend/design-system.md) | [Librerías](docs/frontend/libraries.md)
- **Base de Datos**: [Schema](docs/database/schema.md) | [Migraciones](docs/database/migrations.md)

## 📄 Licencia

ISC

