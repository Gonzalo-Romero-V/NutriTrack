# Frontend - Estado Actual

## Visión General

Frontend construido con Next.js 16 (App Router), React 19 y TypeScript. Aplicación SPA con autenticación basada en tokens JWT almacenados en localStorage. Implementa dashboards diferenciados para pacientes y nutricionistas, con cálculos de métricas nutricionales realizados en cliente.

## Stack Tecnológico

- **Next.js 16** - Framework React con App Router
- **React 19** - Biblioteca de UI
- **TypeScript 5** - Tipado estático
- **Tailwind CSS v4** - Framework de utilidades CSS
- **shadcn/ui** - Componentes reutilizables basados en Radix UI
- **Lucide React** - Iconos
- **date-fns** - Manipulación de fechas
- **@react-oauth/google** - Integración con Google OAuth

## Estructura de Carpetas

```
frontend/
├── app/                    # App Router (Next.js 16)
│   ├── auth/              # Autenticación
│   ├── onboarding/        # Flujo de onboarding
│   ├── dashboard/         # Dashboards y páginas principales
│   └── layout.tsx         # Layout raíz con providers
├── components/
│   ├── ui/                # Componentes base (shadcn/ui)
│   ├── layout/            # Header, Footer, DashboardLayout
│   ├── dashboard/         # Componentes específicos de dashboard
│   └── forms/             # Formularios reutilizables
├── lib/
│   ├── api-client.ts      # Cliente HTTP con autenticación
│   ├── calculations.ts    # Cálculos nutricionales
│   └── constants.ts       # Constantes de la app
└── hooks/
    └── use-mock-data.ts   # Hooks para datos (mock/API)
```

## Páginas Implementadas

### Página Principal
- `/` - Landing page con Hero section, Header y Footer (pública)

### Autenticación
- `/auth/signin` - Login con Google OAuth
- `/auth/callback/google` - Callback de OAuth (procesa código de Google)

### Onboarding
- `/onboarding/seleccion-rol` - Selección de rol (PATIENT/NUTRITIONIST)
- `/onboarding/paciente` - Creación de perfil paciente
- `/onboarding/nutricionista` - Vista de código único nutricionista

### Dashboard Paciente
- `/dashboard` - Dashboard principal con métricas y gráficos
- `/dashboard/perfil` - Perfil del paciente (solo lectura, muestra datos del usuario obtenidos mediante `GET /api/v1/auth/me`, accediendo a `user.patientData`)
- `/dashboard/registrar-medidas` - Registro de peso/talla (upsert por fecha)
- `/dashboard/registrar-alimentacion` - Subida de fotos de comida Y registro de actividad física (ambas funcionalidades en una página)
- `/dashboard/recomendaciones` - Lista de recomendaciones con filtros por tipo

### Dashboard Nutricionista
- `/dashboard` - Lista de pacientes vinculados con métricas agregadas (BMI, balance calórico) - Las métricas vienen pre-calculadas del backend en `GET /api/v1/nutritionists/me/patients` (currentWeight, currentBMI, todayCalorieBalance, lastActivityDate)
- `/dashboard/paciente/[id]` - Detalle completo de paciente con pestañas:
  - Resumen: datos personales, métricas actuales, gráficos de peso y balance calórico
  - Fotos de comidas: visualización por fecha, asignación de calorías a fotos
  - Actividad física: visualización por fecha, corrección de calorías estimadas
  - Recomendaciones: lista de recomendaciones existentes y formulario para crear nuevas

## Funcionalidades Implementadas

### Autenticación
- Login con Google OAuth (frontend inicia flujo, backend procesa callback)
- Token JWT almacenado en localStorage y cookie
- Middleware de autenticación en Next.js
- Redirección automática si no autenticado

### Cálculos en Frontend

**BMI (Body Mass Index)**
- Cálculo: `weight / (height/100)²`
- Función: `calculateBMI(weight, height)`
- Validación de valores plausibles (10-90)
- Detección automática de intercambio peso/talla

**Balance Calórico**
- Cálculo: `caloriesConsumed - caloriesBurned`
- Fuente de calorías: `CalorieEntry` (incluye calorías de meal photos)
- Fuente de gasto: `PhysicalActivity.estimatedCalories`
- Cálculo diario y semanal (últimos 7 días)

**Estimación de Calorías de Actividad**
- Función: `estimateCaloriesBurned(description)`
- Basado en palabras clave y tiempo mencionado
- Mock determinístico para MVP

### Cliente API

**Ubicación:** `lib/api-client.ts`

**Funciones principales:**
- `apiRequest<T>(endpoint, options)` - Request autenticado genérico
- `apiMultipartRequest<T>(endpoint, formData)` - Upload de archivos
- `getAuthToken()` - Obtener token de localStorage
- `setAuthToken(token)` - Guardar token
- `removeAuthToken()` - Eliminar token
- `getAuthHeaders()` - Headers con Authorization

**Manejo de errores:**
- 401 → Limpia token y redirige a `/auth/signin`
- Errores HTTP → Extrae mensaje de respuesta JSON
- Manejo de respuestas vacías (204)

**Base URL:** `process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3001/api/v1"`

### Componentes Principales

**Layout**
- `DashboardLayout` - Layout con navegación lateral para pacientes
- `DashboardHeader` - Header con título y subtítulo
- `NutritionistHeader` - Header específico para nutricionistas

**Dashboard**
- `MetricCard` - Tarjeta de métrica con icono y badge opcional
- `WeightChart` - Gráfico de evolución de peso
- `CalorieBalanceChart` - Gráfico de balance calórico (7 días)
- `RecommendationCard` - Tarjeta de recomendación
- `PatientCard` - Tarjeta de paciente (vista nutricionista)

**Forms**
- Formularios para registro de peso, actividad física, fotos de comida
- Validación en cliente con feedback visual
- Manejo de estados de carga y error

## Correspondencia GUI ↔ Endpoints ↔ Datos

### Mapeo de Páginas a Endpoints

**Autenticación**
- `/auth/signin` → `POST /api/v1/auth/google` o `POST /api/v1/auth/google/callback`
- Cualquier página protegida → `GET /api/v1/auth/me` (verificación de sesión)

**Onboarding**
- `/onboarding/seleccion-rol` → `PATCH /api/v1/users/me/role`
- `/onboarding/paciente` → `POST /api/v1/patients` → `POST /api/v1/patients/me/link-nutritionist`
- `/onboarding/nutricionista` → Solo lectura (código ya generado en paso anterior)

**Dashboard Paciente**
- `/dashboard` → `GET /api/v1/patients/me/dashboard`
- `/dashboard/perfil` → `GET /api/v1/auth/me` (datos del usuario)
- `/dashboard/registrar-medidas` → `POST /api/v1/patients/me/weight-records` (upsert)
- `/dashboard/registrar-alimentacion` → 
  - `POST /api/v1/patients/me/meal-photos` (subir fotos)
  - `POST /api/v1/patients/me/physical-activities` (registrar actividad)
- `/dashboard/recomendaciones` → 
  - `GET /api/v1/patients/me/recommendations` (con query param `type`)
  - `PATCH /api/v1/patients/me/recommendations/:id/read` (marcar como leída)

**Dashboard Nutricionista**
- `/dashboard` → `GET /api/v1/nutritionists/me/patients`
- `/dashboard/paciente/[id]` → 
  - `GET /api/v1/patients/:patientId` (datos completos)
  - `PATCH /api/v1/patients/:patientId/meal-photos/:photoId/calories` (asignar calorías)
  - `PATCH /api/v1/patients/:patientId/physical-activities/:activityId/calories` (corregir calorías)
  - `POST /api/v1/patients/:patientId/recommendations` (crear recomendación)

### Mapeo de Endpoints a Entidades de Datos

- `POST /api/v1/patients` → Crea `Patient`
- `POST /api/v1/patients/me/weight-records` → Crea/actualiza `WeightRecord`
- `POST /api/v1/patients/me/meal-photos` → Crea `MealPhoto`
- `POST /api/v1/patients/me/physical-activities` → Crea `PhysicalActivity`
- `PUT /api/v1/patients/:patientId/calorie-entries` → Crea `CalorieEntry`
- `PATCH /api/v1/patients/:patientId/meal-photos/:photoId/calories` → Crea/actualiza `CalorieEntry` vinculado a `MealPhoto`
- `PATCH /api/v1/patients/:patientId/physical-activities/:activityId/calories` → Actualiza `PhysicalActivity.estimatedCalories`
- `POST /api/v1/patients/:patientId/recommendations` → Crea `Recommendation`

## Flujos Principales

### Flujo de Autenticación

```mermaid
flowchart LR
    A[Usuario] -->|Click Login| B[Google OAuth]
    B -->|Callback| C[Backend /auth/google]
    C -->|Token JWT| D[Frontend]
    D -->|Guardar token| E[localStorage + Cookie]
    E -->|Redirigir| F[Dashboard]
```

### Flujo de Onboarding

```mermaid
flowchart LR
    A[Usuario nuevo] -->|Seleccionar rol| B[PATIENT/NUTRITIONIST]
    B -->|PATIENT| C[Crear perfil]
    C -->|Vincular nutricionista| D[Dashboard]
    B -->|NUTRITIONIST| E[Ver código único]
    E --> D
```

### Flujo de Registro de Datos

```mermaid
flowchart LR
    A[Paciente] -->|Registrar| B[Peso/Actividad/Foto]
    B -->|POST API| C[Backend]
    C -->|Respuesta| D[Actualizar UI]
    D -->|Recalcular| E[Métricas Dashboard]
```

### Flujo Nutricionista Asignando Calorías

```mermaid
flowchart LR
    A[Nutricionista] -->|Ver foto| B[GET /patients/:id]
    B -->|Asignar calorías| C[PATCH /meal-photos/:photoId/calories]
    C -->|Crea CalorieEntry| D[Actualiza balance calórico]
```

## Convenciones

### Manejo de Fechas
- Uso de UTC para evitar problemas de timezone
- Formato ISO: `YYYY-MM-DD` para fechas, `YYYY-MM-DDTHH:mm:ssZ` para datetime
- `date-fns` para formateo y manipulación

### Estado de Autenticación
- Token en localStorage: `nutritrack_token`
- Cookie con mismo nombre para SSR
- Hook `useCurrentUser()` para obtener usuario actual

### Cálculos
- Todos los cálculos nutricionales en `lib/calculations.ts`
- Funciones puras y testeables
- Validación de valores plausibles antes de calcular

### Estilos
- Tailwind CSS con variables CSS personalizadas
- Fuente: Poppins (Google Fonts)
- Colores: Sistema de colores primario (#57b1a5) y semánticos

## Correspondencia con Backend y Datos

### Endpoints Utilizados por Cada Página

**Página Principal (`/`)**
- Ningún endpoint (página pública estática)

**Autenticación (`/auth/signin`, `/auth/callback/google`)**
- `POST /api/v1/auth/google` o `POST /api/v1/auth/google/callback`
- `GET /api/v1/auth/me` (verificación post-login)

**Onboarding**
- `/onboarding/seleccion-rol` → `PATCH /api/v1/users/me/role`
- `/onboarding/paciente` → `POST /api/v1/patients` → `POST /api/v1/patients/me/link-nutritionist`
- `/onboarding/nutricionista` → Solo lectura (código generado automáticamente)

**Dashboard Paciente**
- `/dashboard` → `GET /api/v1/patients/me/dashboard` (obtiene todos los datos)
- `/dashboard/perfil` → `GET /api/v1/auth/me` (datos del usuario, accede a `user.patientData`)
- `/dashboard/registrar-medidas` → `POST /api/v1/patients/me/weight-records` (upsert)
- `/dashboard/registrar-alimentacion` → 
  - `POST /api/v1/patients/me/meal-photos` (multipart/form-data)
  - `POST /api/v1/patients/me/physical-activities`
- `/dashboard/recomendaciones` → 
  - `GET /api/v1/patients/me/recommendations?type=ALL|NUTRITIONIST|AI`
  - `PATCH /api/v1/patients/me/recommendations/:id/read`

**Dashboard Nutricionista**
- `/dashboard` → `GET /api/v1/nutritionists/me/patients` (lista con métricas)
- `/dashboard/paciente/[id]` → 
  - `GET /api/v1/patients/:patientId` (datos completos)
  - `PATCH /api/v1/patients/:patientId/meal-photos/:photoId/calories`
  - `PATCH /api/v1/patients/:patientId/physical-activities/:activityId/calories`
  - `POST /api/v1/patients/:patientId/recommendations`

### Transformaciones de Datos en Frontend

**Cálculos Realizados:**
- BMI: `calculateBMI(weight, height)` - usando `getLatestWeightAndHeight()`
- Balance calórico diario: suma de `CalorieEntry` (incluye tanto entradas independientes como las vinculadas a `MealPhoto`) - suma de `PhysicalActivity.estimatedCalories`
- Balance calórico semanal: agregación de últimos 7 días
- Estimación de calorías actividad: `estimateCaloriesBurned(description)` - mock determinístico
- **Nota:** `CalorieEntry` es la fuente única de calorías consumidas; no hay distinción entre calorías de entradas independientes y de fotos, todas provienen de `CalorieEntry`

**Ordenamiento y Filtrado:**
- WeightRecords: ordenados por fecha ASC (para gráficos)
- Recommendations: ordenadas por fecha DESC, luego createdAt DESC, luego tipo
- MealPhotos: agrupadas por fecha, ordenadas DESC
- PhysicalActivities: agrupadas por fecha

## Estado Actual

### Funcionalidades Completas
- ✅ Autenticación con Google OAuth
- ✅ Onboarding completo (paciente y nutricionista)
- ✅ Dashboard paciente con métricas y gráficos
- ✅ Dashboard nutricionista con lista de pacientes y detalle de paciente
- ✅ Registro de peso/talla (upsert por fecha)
- ✅ Registro de actividad física (integrado en página de alimentación)
- ✅ Subida de fotos de comida (múltiples por día con descripciones opcionales)
- ✅ Visualización de recomendaciones con filtros
- ✅ Cálculos de BMI y balance calórico
- ✅ Asignación de calorías a fotos (nutricionista)
- ✅ Corrección de calorías de actividades (nutricionista)

### Limitaciones Conocidas
- Cálculos realizados en cliente (no persistidos)
- Mock de estimación de calorías (no IA real)
- Sin sincronización en tiempo real
- Sin notificaciones push

### Próximas Extensiones
- Integración con Google Fit para datos automáticos
- Generación de recomendaciones con IA
- Notificaciones y recordatorios
- Exportación de datos

