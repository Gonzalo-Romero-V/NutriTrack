# Stack Tecnológico - NutriTrack

## Versiones y Dependencias

### Frontend

#### Framework Principal
- **Next.js**: Framework React con App Router
- **React**: Biblioteca de UI
- **TypeScript**: Tipado estático (muy recomendado)

#### UI y Componentes
- **shadcn/ui**: Componentes UI reutilizables
- **Radix UI**: Primitivos accesibles base de shadcn/ui
- **Tailwind CSS**: Framework de utilidades CSS

#### Visualización de Datos
- **Recharts**: Librería para gráficos y visualizaciones

#### HTTP Client
- **Axios** o **fetch nativo**: Para llamadas a la API

#### Justificación Frontend
- **Next.js**: Rápido para dashboards, buen SSR si se necesita después, ecosistema maduro
- **shadcn/ui**: UI limpia y profesional sin reinventar componentes
- **Recharts**: Fácil integración con React, buena documentación
- **TypeScript**: Reduce errores, mejora mantenibilidad

### Backend

#### Runtime y Framework
- **Node.js**: Runtime de JavaScript
- **Express**: Framework web minimalista
- **TypeScript**: Tipado estático (muy recomendado)

#### Arquitectura
- **REST API**: Estilo arquitectónico (no GraphQL en MVP)

#### Separación por Módulos
El backend se organiza en módulos claros:
- `auth`: Autenticación y autorización
- `google-fit`: Integración con Google Fit API
- `metrics`: Cálculo y gestión de métricas
- `recommendations`: Generación de recomendaciones
- `users`: Gestión de usuarios y roles

#### Justificación Backend
- **Node.js + Express**: Stack conocido, rápido desarrollo, ecosistema grande
- **TypeScript**: Type safety, mejor autocompletado, menos bugs
- **REST API**: Simple, fácil de entender, suficiente para MVP

### Autenticación

#### Estrategia Principal
- **Google OAuth 2.0**: Autenticación y autorización

#### Opciones de Implementación
- **NextAuth.js**: Si la autenticación vive en el frontend
- **Passport.js (Google Strategy)**: Si la autenticación vive en el backend

#### Recomendación Arquitectónica
- OAuth con Google
- Almacenar en BD:
  - `google_id`: Identificador único de Google
  - `email`: Email del usuario
  - `role`: Rol del usuario (paciente/nutricionista)
  - `access_token`: Token para Google Fit API
  - `refresh_token`: Token para renovar acceso

#### Justificación
- **Un solo login**: El mismo login sirve para autenticación y acceso a Google Fit
- **Seguridad**: Tokens gestionados en backend, nunca expuestos al frontend
- **Simplicidad**: No requiere sistema de autenticación propio

### IA / Recomendaciones

#### Servicio
- **OpenAI API**: Generación de recomendaciones personalizadas

#### Arquitectura
- **Backend-only**: Nunca se consume desde el frontend
- **Prompt controlado**: Reglas de negocio controlan los prompts
- **Flujo**: Datos → Backend → Prompt → OpenAI → Recomendación → DB → Frontend

#### Justificación
- **Seguridad**: API keys nunca expuestas al cliente
- **Control**: Backend puede validar y sanitizar inputs
- **Costo**: Mejor control de uso y costos

### Base de Datos

#### Motor de Base de Datos
- **PostgreSQL**: Base de datos relacional

#### ORM
- **Prisma**: ORM moderno con TypeScript

#### Justificación
- **PostgreSQL**: Robusto, escalable, soporte JSON si se necesita
- **Prisma**: Type-safe, migraciones automáticas, buen DX

### Entidades Base (Alto Nivel)

- `users`: Usuarios del sistema
- `patients`: Pacientes (relación con users)
- `nutritionists`: Nutricionistas (relación con users)
- `health_metrics`: Métricas de salud sincronizadas de Google Fit
- `recommendations`: Recomendaciones generadas por IA
- `patient_nutritionist`: Tabla de relación muchos a muchos

## Dependencias Principales por Capa

### Frontend
```json
{
  "next": "^14.x",
  "react": "^18.x",
  "typescript": "^5.x",
  "@radix-ui/*": "latest",
  "recharts": "^2.x",
  "tailwindcss": "^3.x",
  "axios": "^1.x"
}
```

### Backend
```json
{
  "express": "^4.x",
  "typescript": "^5.x",
  "@prisma/client": "latest",
  "passport": "^0.x",
  "passport-google-oauth20": "^2.x",
  "openai": "^4.x",
  "googleapis": "^latest"
}
```

### Base de Datos
- PostgreSQL 14+ (o superior)
- Prisma como ORM

## Consideraciones de Versiones

- Usar versiones LTS cuando sea posible
- Mantener dependencias actualizadas pero probadas
- Documentar breaking changes en actualizaciones mayores
- Usar versiones específicas en producción (no `latest`)

## Herramientas de Desarrollo

### Gestión de Código
- **Git**: Control de versiones
- **GitHub/GitLab**: Repositorio remoto

### Desarrollo
- **VS Code**: Editor recomendado (soporte Mermaid nativo)
- **ESLint**: Linting de código
- **Prettier**: Formateo de código

### Testing (Futuro)
- **Jest**: Framework de testing
- **React Testing Library**: Testing de componentes React
- **Supertest**: Testing de APIs

## Notas sobre el Stack

- Todas las tecnologías elegidas son maduras y bien documentadas
- El stack permite desarrollo rápido sin sacrificar calidad
- La arquitectura es escalable y permite agregar features sin rehacer cimientos
- TypeScript en ambas capas mejora la mantenibilidad y reduce errores

