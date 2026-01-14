# Diagnóstico Estructural - Backend NutriTrack

**Fecha:** 2024  
**Alcance:** Análisis estructural del backend actual

---

## 1. Árbol de Carpetas

```
backend/
├── prisma/
│   └── schema.prisma
├── src/
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   └── error.middleware.ts
│   ├── routes/
│   │   ├── auth.routes.ts
│   │   ├── index.ts
│   │   ├── nutritionists.routes.ts
│   │   ├── patients.routes.ts
│   │   └── users.routes.ts
│   ├── utils/
│   │   ├── jwt.ts
│   │   ├── nutritionist-code.ts
│   │   ├── prisma.ts
│   │   └── validators.ts
│   └── server.ts
├── package.json
├── tsconfig.json
└── README.md
```

**Estructura detectada:**
- Separación por responsabilidades (middleware, routes, utils)
- No existe carpeta `controllers` o `services` separada
- Handlers de endpoints están directamente en archivos de rutas
- Utilidades agrupadas en carpeta `utils`

---

## 2. Endpoints Detectados

### Base Path: `/api/v1`

#### Autenticación (`/auth`)
- `POST /api/v1/auth/google` - Autenticación con Google OAuth
- `GET /api/v1/auth/me` - Obtener usuario autenticado
- `POST /api/v1/auth/logout` - Cerrar sesión

#### Usuarios (`/users`)
- `PATCH /api/v1/users/me/role` - Asignar rol al usuario

#### Pacientes (`/patients`)
- `POST /api/v1/patients` - Crear perfil de paciente
- `POST /api/v1/patients/me/link-nutritionist` - Vincular paciente a nutricionista
- `GET /api/v1/patients/me/dashboard` - Dashboard del paciente
- `POST /api/v1/patients/me/weight-records` - Registrar peso
- `POST /api/v1/patients/me/physical-activities` - Registrar actividad física
- `POST /api/v1/patients/me/meal-photos` - Subir fotos de comida (multipart/form-data)
- `GET /api/v1/patients/me/recommendations` - Obtener recomendaciones del paciente
- `PATCH /api/v1/patients/me/recommendations/:recommendationId/read` - Marcar recomendación como leída
- `PUT /api/v1/patients/:patientId/calorie-entries` - Crear/actualizar entrada de calorías (Nutritionist)
- `GET /api/v1/patients/:patientId` - Detalle completo de paciente (Nutritionist)
- `POST /api/v1/patients/:patientId/recommendations` - Crear recomendación (Nutritionist)

#### Nutricionistas (`/nutritionists`)
- `GET /api/v1/nutritionists/me/patients` - Lista de pacientes del nutricionista

#### Health Check
- `GET /health` - Health check endpoint

**Total:** 16 endpoints funcionales + 1 health check

---

## 3. Handlers / Controllers

**Patrón detectado:** Handlers inline en archivos de rutas (no hay controladores separados)

### `src/routes/auth.routes.ts`
- Handler: `POST /google` - Lógica de autenticación Google inline
- Handler: `GET /me` - Lógica de obtención de usuario inline
- Handler: `POST /logout` - Lógica de logout inline

### `src/routes/users.routes.ts`
- Handler: `PATCH /me/role` - Lógica de asignación de rol inline

### `src/routes/patients.routes.ts`
- Handler: `POST /` - Crear paciente
- Handler: `POST /me/link-nutritionist` - Vincular nutricionista
- Handler: `GET /me/dashboard` - Dashboard paciente
- Handler: `POST /me/weight-records` - Registrar peso
- Handler: `POST /me/physical-activities` - Registrar actividad física
- Handler: `POST /me/meal-photos` - Subir fotos (usa multer)
- Handler: `GET /me/recommendations` - Obtener recomendaciones
- Handler: `PATCH /me/recommendations/:recommendationId/read` - Marcar como leída
- Handler: `PUT /:patientId/calorie-entries` - Calorías (Nutritionist)
- Handler: `GET /:patientId` - Detalle paciente (Nutritionist)
- Handler: `POST /:patientId/recommendations` - Crear recomendación (Nutritionist)

**Funciones helper en archivo:**
- `getPatientFromUser()` - Obtener paciente desde usuario autenticado
- `getNutritionistFromUser()` - Obtener nutricionista desde usuario autenticado
- `verifyPatientBelongsToNutritionist()` - Verificar pertenencia paciente-nutricionista

### `src/routes/nutritionists.routes.ts`
- Handler: `GET /me/patients` - Lista de pacientes con métricas calculadas

**Funciones helper en archivo:**
- `getNutritionistFromUser()` - Obtener nutricionista desde usuario autenticado

---

## 4. Servicios / Helpers

### `src/utils/prisma.ts`
- **Tipo:** Singleton de Prisma Client
- **Función:** Instancia única de Prisma Client con manejo de hot-reload en desarrollo
- **Export:** `prisma` (default export)

### `src/utils/jwt.ts`
- **Funciones:**
  - `generateToken(payload: JWTPayload): string` - Generar token JWT
  - `verifyToken(token: string): JWTPayload` - Verificar y decodificar token
- **Interfaz:** `JWTPayload` con `userId` y `email`

### `src/utils/nutritionist-code.ts`
- **Funciones:**
  - `generateUniqueNutritionistCode(): Promise<string>` - Generar código único formato NTR-XXXXXX
  - `validateNutritionistCodeFormat(code: string): boolean` - Validar formato de código
- **Función interna:** `generateRandomCode()` - Generar código aleatorio

### `src/utils/validators.ts`
- **Tipo:** Schemas Zod para validación
- **Schemas exportados:**
  - `emailSchema` - Validación de email
  - `googleAuthRequestSchema` - Request de autenticación Google
  - `roleUpdateSchema` - Actualización de rol
  - `createPatientSchema` - Creación de paciente
  - `linkNutritionistSchema` - Vinculación con nutricionista
  - `createWeightRecordSchema` - Registro de peso
  - `createPhysicalActivitySchema` - Actividad física
  - `createCalorieEntrySchema` - Entrada de calorías
  - `createRecommendationSchema` - Creación de recomendación
  - `recommendationsQuerySchema` - Query params de recomendaciones

**No existen servicios separados:** La lógica de negocio está directamente en los handlers de rutas.

---

## 5. Modelos / Schemas

### `prisma/schema.prisma`

**ORM:** Prisma  
**Base de datos:** PostgreSQL

#### Enums definidos:
- `UserRole`: PATIENT, NUTRITIONIST
- `Gender`: MALE, FEMALE, OTHER
- `RecommendationType`: NUTRITIONIST, AI
- `CalorieEntrySource`: NUTRITIONIST

#### Modelos (8 entidades):

1. **User**
   - Campos: id, email (unique), name (optional), role (optional), createdAt, updatedAt
   - Relaciones: Patient (1:1), Nutritionist (1:1)
   - Índices: email, role

2. **Patient**
   - Campos: id, userId (unique), name, age, gender, height (Decimal), initialWeight (Decimal), nutritionistId (optional), createdAt, updatedAt
   - Relaciones: User (N:1), Nutritionist (N:1), WeightRecord (1:N), MealPhoto (1:N), PhysicalActivity (1:N), CalorieEntry (1:N), Recommendation (1:N)
   - Índices: userId, nutritionistId

3. **Nutritionist**
   - Campos: id, userId (unique), code (unique), createdAt, updatedAt
   - Relaciones: User (N:1), Patient (1:N)
   - Índices: userId, code

4. **WeightRecord**
   - Campos: id, patientId, date (Date), weight (Decimal), height (Decimal, optional), createdAt
   - Relaciones: Patient (N:1)
   - Constraints: unique(patientId, date)
   - Índices: patientId, date

5. **MealPhoto**
   - Campos: id, patientId, date (Date), url, filename, createdAt
   - Relaciones: Patient (N:1)
   - Índices: patientId, date

6. **PhysicalActivity**
   - Campos: id, patientId, date (Date), description, estimatedCalories (Int), createdAt
   - Relaciones: Patient (N:1)
   - Índices: patientId, date

7. **CalorieEntry**
   - Campos: id, patientId, date (Date), calories (Int), source (enum, default NUTRITIONIST), createdAt, updatedAt
   - Relaciones: Patient (N:1)
   - Constraints: unique(patientId, date)
   - Índices: patientId, date

8. **Recommendation**
   - Campos: id, patientId, date (DateTime), title, content, type (enum), read (Boolean, default false), createdAt
   - Relaciones: Patient (N:1)
   - Índices: patientId, date, type

**No hay modelos adicionales:** Solo los definidos en Prisma schema.

---

## 6. Autenticación

### Implementación detectada:

**Tipo:** JWT (JSON Web Tokens)  
**Estado:** Implementación completa (no stub)

#### Componentes:

1. **`src/utils/jwt.ts`**
   - Generación de tokens con `jsonwebtoken`
   - Verificación de tokens
   - Payload: `{ userId: string, email: string }`
   - Expiración configurable vía `JWT_EXPIRES_IN` (default: 7d)
   - Secret configurable vía `JWT_SECRET`

2. **`src/middleware/auth.middleware.ts`**
   - `authenticate()` - Middleware de autenticación
     - Lee header `Authorization: Bearer <token>`
     - Verifica token con `verifyToken()`
     - Inyecta `user` en `req.user` (tipo `AuthRequest`)
     - Retorna 401 si no hay token o es inválido
   
   - `requireRole(role)` - Middleware de autorización por rol
     - Verifica que usuario esté autenticado
     - Consulta rol en base de datos
     - Valida que rol coincida con requerido (PATIENT o NUTRITIONIST)
     - Retorna 403 si rol no coincide

3. **Uso en endpoints:**
   - Endpoints públicos: `POST /api/v1/auth/google` (sin middleware)
   - Endpoints autenticados: Todos los demás usan `authenticate`
   - Endpoints con rol específico: Usan `requireRole('PATIENT')` o `requireRole('NUTRITIONIST')`

4. **Flujo de autenticación:**
   - `POST /auth/google`: Recibe email y name, busca/crea usuario, genera token JWT, retorna token + datos usuario
   - `GET /auth/me`: Requiere token, valida y retorna datos completos del usuario
   - `POST /auth/logout`: Solo retorna mensaje (logout manejado client-side, sin blacklist de tokens)

**Características:**
- ✅ Implementación completa de JWT
- ✅ Middleware de autenticación funcional
- ✅ Middleware de autorización por roles
- ✅ Extensión de tipo `AuthRequest` para TypeScript
- ❌ No hay blacklist de tokens (logout no invalida tokens)
- ❌ No hay refresh tokens implementados

---

## Resumen Ejecutivo

### Arquitectura
- **Patrón:** Express Router con handlers inline
- **ORM:** Prisma
- **Validación:** Zod schemas
- **Autenticación:** JWT completo
- **Estructura:** Modular por dominio (auth, users, patients, nutritionists)

### Estado de Implementación
- ✅ 16 endpoints funcionales implementados
- ✅ Autenticación JWT completa
- ✅ Validación de requests con Zod
- ✅ Modelo de datos completo (8 entidades)
- ✅ Middleware de error handling
- ✅ Helpers y utilidades funcionales

### Características Técnicas
- TypeScript en todo el código
- Prisma como ORM único
- Validación con Zod
- Manejo de archivos con Multer
- CORS habilitado
- Error handling centralizado

---

**Fin del diagnóstico**

