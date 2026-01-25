# Backend - Estado Actual

## Visión General

Backend REST API construido con Node.js, Express y TypeScript. Utiliza Prisma como ORM para PostgreSQL. Implementa autenticación JWT, validación con Zod, y manejo de archivos con Multer. Arquitectura modular con separación de rutas, middleware y utilidades.

## Stack Tecnológico

- **Node.js 18+** - Runtime
- **Express** - Framework web
- **TypeScript** - Tipado estático
- **Prisma** - ORM para PostgreSQL
- **PostgreSQL** - Base de datos
- **Zod** - Validación de esquemas
- **jsonwebtoken** - JWT tokens
- **multer** - Manejo de uploads de archivos
- **cors** - CORS middleware

## Estructura de Carpetas

```
backend/
├── src/
│   ├── routes/              # Rutas de API
│   │   ├── auth.routes.ts
│   │   ├── users.routes.ts
│   │   ├── patients.routes.ts
│   │   ├── nutritionists.routes.ts
│   │   └── index.ts
│   ├── middleware/
│   │   ├── auth.middleware.ts    # Autenticación JWT
│   │   └── error.middleware.ts   # Manejo de errores
│   ├── utils/
│   │   ├── prisma.ts            # Cliente Prisma
│   │   ├── jwt.ts               # Generación/verificación JWT
│   │   ├── validators.ts        # Schemas Zod
│   │   ├── date-helpers.ts      # Helpers de fechas
│   │   └── nutritionist-code.ts # Generación de códigos
│   ├── services/
│   │   └── openai.service.ts    # Servicio OpenAI (Whisper + GPT-4o)
│   └── server.ts                # Entry point Express
├── prisma/
│   ├── schema.prisma           # Schema de BD
│   └── migrations/             # Migraciones
└── uploads/
    └── comidas/                # Fotos de comida
```

## Endpoints Implementados

### Autenticación (4 endpoints)

**POST `/api/v1/auth/google`**
- Login/registro con email y nombre
- Crea usuario si no existe
- Retorna token JWT y datos de usuario

**POST `/api/v1/auth/google/callback`**
- Callback de OAuth de Google
- Intercambia código por token
- Obtiene información de usuario de Google API
- Crea/actualiza usuario y retorna token

**GET `/api/v1/auth/me`**
- Obtiene usuario autenticado actual
- Incluye `patientData` o `nutritionistData` según rol

**POST `/api/v1/auth/logout`**
- Cierre de sesión (principalmente client-side)
- Retorna mensaje de confirmación
- En MVP no invalida token en backend (futuro: blacklist de tokens)

### Onboarding (3 endpoints)

**PATCH `/api/v1/users/me/role`**
- Asigna rol PATIENT o NUTRITIONIST
- Si NUTRITIONIST: crea entidad con código único

**POST `/api/v1/patients`**
- Crea perfil de paciente
- Valida: edad (1-120), altura (50-250), peso (20-300)

**POST `/api/v1/patients/me/link-nutritionist`**
- Vincula paciente a nutricionista por código
- Código formato: `NTR-XXXXXX` (6 caracteres alfanuméricos)

### Dashboard Paciente (1 endpoint)

**GET `/api/v1/patients/me/dashboard`**
- Retorna todos los datos del paciente:
  - Perfil del paciente
  - WeightRecords (ordenados por fecha ASC)
  - CalorieEntries
  - PhysicalActivities
  - Recommendations (ordenadas por fecha DESC, NUTRITIONIST antes que AI)

### Registro de Datos (3 endpoints)

**POST `/api/v1/patients/me/weight-records`**
- Upsert: crea o actualiza registro de peso por fecha
- Un registro por día por paciente (constraint único)
- Valida fecha no futura

**POST `/api/v1/patients/me/physical-activities`**
- Crea actividad física con descripción y calorías estimadas
- Valida fecha dentro de última semana y no futura

**POST `/api/v1/patients/me/meal-photos`**
- Sube múltiples fotos de comida (multipart/form-data)
- Guarda archivos en `uploads/comidas/`
- Valida: tipo de archivo (imágenes), tamaño (5MB), fecha
- Permite descripciones opcionales por foto
- **Nota:** Límite práctico recomendado: máximo 10 fotos por request para evitar timeouts

### Calorías (3 endpoints)

**PUT `/api/v1/patients/:patientId/calorie-entries`**
- Crea entrada de calorías (nutricionista solo)
- Permite múltiples entradas por día
- Valida que paciente pertenezca al nutricionista
- Valida fecha dentro de última semana y no futura

**PATCH `/api/v1/patients/:patientId/meal-photos/:photoId/calories`**
- Asocia calorías a foto de comida existente
- Crea/actualiza CalorieEntry vinculado a MealPhoto
- Valida que foto pertenezca al paciente
- Valida que paciente pertenezca al nutricionista

**PATCH `/api/v1/patients/:patientId/physical-activities/:activityId/calories`**
- Actualiza calorías estimadas de actividad física
- Valida que actividad pertenezca al paciente
- Valida que paciente pertenezca al nutricionista

### Recomendaciones (2 endpoints)

**GET `/api/v1/patients/me/recommendations`**
- Lista recomendaciones del paciente
- Query param `type`: ALL | NUTRITIONIST | AI
- Ordenadas por fecha DESC, luego createdAt DESC, luego tipo

**PATCH `/api/v1/patients/me/recommendations/:recommendationId/read`**
- Marca recomendación como leída

### Dashboard Nutricionista (3 endpoints)

**GET `/api/v1/nutritionists/me/patients`**
- Lista pacientes vinculados con métricas agregadas:
  - `currentWeight`: último registro o initialWeight
  - `currentBMI`: calculado en backend
  - `todayCalorieBalance`: balance del día actual
  - `lastActivityDate`: fecha de última actividad

**GET `/api/v1/patients/:patientId`**
- Detalle completo de paciente (nutricionista solo)
- Incluye todos los datos históricos:
  - Perfil del paciente
  - WeightRecords (ordenados por fecha ASC)
  - CalorieEntries
  - PhysicalActivities
  - MealPhotos (ordenadas por fecha DESC, incluye campo `calories` directamente cuando existe CalorieEntry asociado)
  - Recommendations (ordenadas por fecha DESC, NUTRITIONIST antes que AI)
- Valida pertenencia al nutricionista
- **Nota:** En `MealPhotos`, el campo `calories` viene directamente en el objeto cuando existe un `CalorieEntry` asociado (`mealPhoto.calorieEntry?.calories ?? undefined`)

**POST `/api/v1/patients/:patientId/recommendations`**
- Crea recomendación para paciente
- Tipo: NUTRITIONIST (automático)
- Fecha: se establece automáticamente como `getTodayUTC()` (fecha actual en UTC midnight)
- **Nota:** No se acepta fecha en el body del request; la fecha siempre es la actual

### Voz a Texto (3 endpoints)

**POST `/api/v1/patients/me/transcribe-audio`**
- Transcribe audio usando OpenAI Whisper API
- Recibe archivo de audio (multipart/form-data)
- Valida formato (webm, mp3, wav, ogg, m4a) y tamaño (máx 10MB)
- Retorna transcripción en texto

**POST `/api/v1/patients/me/synthesize-description`**
- Sintetiza transcripción usando GPT-4o con personalidad de nutricionista
- Preserva TODOS los detalles sin resumir
- Conocimiento de gastronomía ecuatoriana tradicional
- Body: `{ transcription: string, context: 'meal' | 'activity' }`
- Retorna: `{ description: string, questions?: string[] }`

**POST `/api/v1/patients/me/edit-description`**
- Edita descripción usando comandos naturales tipo chatbot
- Comandos soportados: "resume", "mejora", "omite [parte]", "agrega [detalle]", etc.
- Body: `{ description: string, command: string, context: 'meal' | 'activity' }`
- Retorna: `{ description: string }`

### Tabla Nutricional (1 endpoint)

**GET `/api/v1/patients/:patientId/meal-photos/:photoId/nutrition-table`**
- Genera tabla nutricional desglosando platos en ingredientes
- Solo para nutricionistas (valida pertenencia del paciente)
- Requiere que la foto tenga descripción
- Usa GPT-4o con conocimiento de gastronomía ecuatoriana
- Retorna tabla con: elemento, porción aproximada, macro, calorías
- Ejemplo: "tigrillo" se desglosa en plátano verde, huevos, queso con cantidades y calorías

**Total: 23 endpoints implementados**

**Desglose:**
- Autenticación: 4 endpoints
- Onboarding: 3 endpoints
- Dashboard Paciente: 1 endpoint
- Registro de Datos: 3 endpoints
- Calorías: 3 endpoints
- Recomendaciones: 2 endpoints
- Dashboard Nutricionista: 3 endpoints
- Voz a Texto: 3 endpoints
- Tabla Nutricional: 1 endpoint

## Middleware

### Autenticación (`auth.middleware.ts`)

**`authenticate`**
- Verifica token JWT en header `Authorization: Bearer <token>`
- Extrae payload y lo inyecta en `req.user`
- Retorna 401 si token inválido o ausente

**`requireRole(role)`**
- Middleware factory que valida rol específico
- Consulta BD para verificar rol del usuario
- Retorna 403 si rol no coincide

### Manejo de Errores (`error.middleware.ts`)

**`errorHandler`**
- Captura errores no manejados
- Formatea respuestas de error consistentes
- Logging de errores (futuro)

## Validaciones

### Schemas Zod (`utils/validators.ts`)

- `createPatientSchema` - Validación de creación de paciente
- `linkNutritionistSchema` - Validación de código nutricionista
- `createWeightRecordSchema` - Validación de registro de peso
- `createPhysicalActivitySchema` - Validación de actividad física
- `createCalorieEntrySchema` - Validación de entrada de calorías
- `createRecommendationSchema` - Validación de recomendación
- `googleAuthRequestSchema` - Validación de login Google
- `googleCallbackSchema` - Validación de callback OAuth
- `updateMealPhotoCaloriesSchema` - Validación de actualización de calorías en foto de comida
- `updatePhysicalActivityCaloriesSchema` - Validación de actualización de calorías estimadas en actividad física
- `recommendationsQuerySchema` - Validación de query params para filtrado de recomendaciones

### Validaciones de Negocio

**Fechas**
- No permitidas fechas futuras
- Actividades y fotos: máximo 1 semana atrás
- Helpers en `utils/date-helpers.ts`: `parseLocalDate`, `isValidDateRange`, `getTodayUTC`

**Código Nutricionista**
- Formato: `NTR-XXXXXX` (6 caracteres alfanuméricos)
- Generación única en `utils/nutritionist-code.ts`

**Archivos**
- Tipos permitidos: jpeg, jpg, png, gif, webp
- Tamaño máximo: 5MB por archivo
- Guardados en `uploads/comidas/` con nombre único

## Reglas de Negocio

### Registro de Peso
- **Upsert por fecha**: Un registro por día, actualiza si existe
- Constraint único: `@@unique([patientId, date])` en Prisma
- Validación de rango: peso 20-300 kg, altura 50-250 cm

### Vinculación Paciente-Nutricionista
- Relación 1:N (un paciente, un nutricionista)
- Vinculación permanente en MVP (no se puede cambiar)
- Validación de código antes de vincular

### Calorías
- Fuente única: `CalorieEntry` (incluye calorías de meal photos)
- Múltiples entradas por día permitidas
- Solo nutricionista puede crear/modificar

### Recomendaciones
- Ordenamiento: fecha DESC → createdAt DESC → tipo (NUTRITIONIST antes AI)
- Tipos: NUTRITIONIST (creado por nutricionista) o AI (futuro)

## Utilidades

### JWT (`utils/jwt.ts`)
- `generateToken(payload)` - Genera token con expiración (7 días)
- `verifyToken(token)` - Verifica y decodifica token

### Date Helpers (`utils/date-helpers.ts`)
- `parseLocalDate(dateString)` - Parsea fecha a UTC midnight
- `isValidDateRange(date)` - Valida rango de fecha (última semana, no futura)
- `getTodayUTC()` - Obtiene fecha actual en UTC midnight

### Prisma Client (`utils/prisma.ts`)
- Instancia singleton del cliente Prisma
- Configurado para PostgreSQL

## Manejo de Archivos

### Multer Configuration
- Storage: `diskStorage` en `uploads/comidas/`
- Filename: `{timestamp}-{random}.{ext}`
- Limits: 5MB por archivo
- FileFilter: solo imágenes (jpeg, jpg, png, gif, webp)

### Servicio de Archivos Estáticos
- Express static middleware en `/uploads/comidas`
- Archivos accesibles públicamente por URL

## Flujos Principales

### Flujo de Request

```mermaid
flowchart LR
    A[Request] -->|CORS| B[Express]
    B -->|JSON Parser| C[Routes]
    C -->|Auth Middleware| D[Verificar Token]
    D -->|Role Check| E[Route Handler]
    E -->|Validar| F[Zod Schema]
    F -->|Business Logic| G[Prisma]
    G -->|Response| H[JSON]
    H -->|Error Handler| I[Error Response]
```

### Flujo de Autenticación

```mermaid
flowchart LR
    A[POST /auth/google] -->|Validar email| B[Find/Create User]
    B -->|Generar JWT| C[Token]
    C -->|Incluir datos| D[Patient/Nutritionist]
    D -->|Response| E[Frontend]
```

## Convenciones

### Códigos HTTP
- `200` - OK (GET, PUT, PATCH exitosos)
- `201` - Created (POST exitoso)
- `400` - Bad Request (validación fallida)
- `401` - Unauthorized (no autenticado)
- `403` - Forbidden (sin permisos)
- `404` - Not Found (recurso no existe)
- `500` - Internal Server Error

### Formato de Respuestas
- Éxito: objeto JSON con datos
- Error: `{ error: string }` o `{ error: { code, message, details } }`

### Manejo de Fechas
- Todas las fechas en UTC
- Fechas sin hora: UTC midnight (`00:00:00Z`)
- Formato ISO 8601 en responses

## Correspondencia con Frontend y Datos

### Endpoints Utilizados por Frontend

**Autenticación y Onboarding:**
- `POST /api/v1/auth/google` - Login inicial
- `POST /api/v1/auth/google/callback` - Callback OAuth
- `GET /api/v1/auth/me` - Verificación de sesión
- `POST /api/v1/auth/logout` - Cierre de sesión
- `PATCH /api/v1/users/me/role` - Selección de rol
- `POST /api/v1/patients` - Crear perfil paciente
- `POST /api/v1/patients/me/link-nutritionist` - Vincular nutricionista

**Dashboard y Datos:**
- `GET /api/v1/patients/me/dashboard` - Dashboard paciente (todos los datos)
- `GET /api/v1/nutritionists/me/patients` - Lista pacientes nutricionista
- `GET /api/v1/patients/:patientId` - Detalle paciente (nutricionista)
- `POST /api/v1/patients/me/weight-records` - Registrar peso
- `POST /api/v1/patients/me/physical-activities` - Registrar actividad
- `POST /api/v1/patients/me/meal-photos` - Subir fotos
- `PUT /api/v1/patients/:patientId/calorie-entries` - Crear entrada calorías
- `PATCH /api/v1/patients/:patientId/meal-photos/:photoId/calories` - Asignar calorías a foto
- `PATCH /api/v1/patients/:patientId/physical-activities/:activityId/calories` - Corregir calorías actividad
- `GET /api/v1/patients/me/recommendations` - Listar recomendaciones
- `PATCH /api/v1/patients/me/recommendations/:id/read` - Marcar como leída
- `POST /api/v1/patients/:patientId/recommendations` - Crear recomendación

### Entidades de Datos Afectadas

Cada endpoint afecta las siguientes entidades:
- **User**: Autenticación, onboarding
- **Patient**: Creación, vinculación
- **WeightRecord**: Creación/actualización (upsert)
- **MealPhoto**: Creación (múltiples por día)
- **PhysicalActivity**: Creación, actualización de calorías
- **CalorieEntry**: Creación, actualización (vinculado a MealPhoto opcional)
- **Recommendation**: Creación, actualización de estado `read`

## Estado Actual

### Funcionalidades Completas
- ✅ Autenticación JWT completa
- ✅ Onboarding paciente y nutricionista
- ✅ CRUD de datos del paciente
- ✅ Dashboard con datos agregados
- ✅ Upload de archivos (meal photos)
- ✅ Validaciones con Zod
- ✅ Manejo de errores centralizado
- ✅ Cálculo de métricas en backend (BMI para nutricionista)

### Limitaciones Conocidas
- Sin integración con Google Fit (futuro)
- Sin generación de recomendaciones con IA (futuro)
- Sin rate limiting implementado
- Sin logging estructurado
- Sin tests automatizados

### Próximas Extensiones
- Integración con Google Fit API
- Servicio de OpenAI para recomendaciones
- Rate limiting y throttling
- Logging estructurado (Winston/Pino)
- Tests unitarios y de integración

