# Datos - Estado Actual

## Visión General

Modelo de datos implementado con Prisma ORM sobre PostgreSQL. Arquitectura relacional con separación clara entre usuarios, pacientes y nutricionistas. Relación 1:N entre nutricionista y pacientes. Soporte para registros históricos de peso, actividades físicas, fotos de comida, entradas de calorías y recomendaciones.

## Stack Tecnológico

- **PostgreSQL** - Base de datos relacional
- **Prisma** - ORM y migraciones
- **UUID** - Identificadores únicos (v4)

## Modelo de Datos

### Diagrama de Relaciones

```mermaid
erDiagram
    User ||--o| Patient : "has"
    User ||--o| Nutritionist : "has"
    Patient }o--|| Nutritionist : "assigned_to"
    Patient ||--o{ WeightRecord : "has"
    Patient ||--o{ MealPhoto : "has"
    Patient ||--o{ PhysicalActivity : "has"
    Patient ||--o{ CalorieEntry : "has"
    Patient ||--o{ Recommendation : "receives"
    MealPhoto ||--o| CalorieEntry : "linked_to"
```

## Entidades Principales

### User

Tabla central de usuarios del sistema.

**Campos:**
- `id` (UUID, PK) - Identificador único
- `email` (String, UNIQUE, NOT NULL) - Email del usuario
- `name` (String, NULLABLE) - Nombre completo
- `role` (UserRole, NULLABLE) - Rol: PATIENT | NUTRITIONIST | null
- `createdAt` (DateTime) - Timestamp de creación
- `updatedAt` (DateTime) - Timestamp de actualización

**Relaciones:**
- `patient` (1:1 opcional) - Perfil de paciente
- `nutritionist` (1:1 opcional) - Perfil de nutricionista

**Índices:**
- `email` (único)
- `role`

**Notas:**
- Un usuario puede ser paciente O nutricionista, no ambos
- `role` puede ser null durante onboarding

### Patient

Información específica de pacientes.

**Campos:**
- `id` (UUID, PK) - Identificador único
- `userId` (UUID, FK → User.id, UNIQUE) - Referencia al usuario
- `name` (String, NOT NULL) - Nombre completo
- `age` (Int, NOT NULL) - Edad (1-120)
- `gender` (Gender, NOT NULL) - MALE | FEMALE | OTHER
- `height` (Decimal(5,2), NOT NULL) - Altura en cm (50-250)
- `initialWeight` (Decimal(5,2), NOT NULL) - Peso inicial en kg (20-300)
- `nutritionistId` (UUID, FK → Nutritionist.id, NULLABLE) - Nutricionista asignado
- `createdAt` (DateTime) - Timestamp de creación
- `updatedAt` (DateTime) - Timestamp de actualización

**Relaciones:**
- `user` (1:1) - Usuario asociado
- `nutritionist` (N:1 opcional) - Nutricionista asignado
- `weightRecords` (1:N) - Registros de peso
- `mealPhotos` (1:N) - Fotos de comida
- `physicalActivities` (1:N) - Actividades físicas
- `calorieEntries` (1:N) - Entradas de calorías
- `recommendations` (1:N) - Recomendaciones recibidas

**Índices:**
- `userId` (único)
- `nutritionistId`

**Notas:**
- Relación 1:N con Nutritionist (un paciente, un nutricionista)
- Vinculación permanente en MVP

### Nutritionist

Información específica de nutricionistas.

**Campos:**
- `id` (UUID, PK) - Identificador único
- `userId` (UUID, FK → User.id, UNIQUE) - Referencia al usuario
- `code` (String, UNIQUE, NOT NULL) - Código único formato `NTR-XXXXXX`
- `createdAt` (DateTime) - Timestamp de creación
- `updatedAt` (DateTime) - Timestamp de actualización

**Relaciones:**
- `user` (1:1) - Usuario asociado
- `patients` (1:N) - Pacientes vinculados

**Índices:**
- `userId` (único)
- `code` (único)

**Notas:**
- Código generado automáticamente al crear nutricionista
- Formato: `NTR-` + 6 caracteres alfanuméricos

### WeightRecord

Registros históricos de peso y talla.

**Campos:**
- `id` (UUID, PK) - Identificador único
- `patientId` (UUID, FK → Patient.id, NOT NULL) - Paciente
- `date` (Date, NOT NULL) - Fecha del registro
- `weight` (Decimal(5,2), NOT NULL) - Peso en kg
- `height` (Decimal(5,2), NULLABLE) - Altura en cm (opcional)
- `createdAt` (DateTime) - Timestamp de creación

**Relaciones:**
- `patient` (N:1) - Paciente asociado

**Constraints:**
- `@@unique([patientId, date])` - Un registro por día por paciente

**Índices:**
- `patientId`
- `date`
- Compuesto: `(patientId, date)` único

**Notas:**
- Solo un registro por día por paciente (upsert en backend)
- `height` opcional (puede actualizarse en registros posteriores)

### MealPhoto

Fotos de comida subidas por pacientes.

**Campos:**
- `id` (UUID, PK) - Identificador único
- `patientId` (UUID, FK → Patient.id, NOT NULL) - Paciente
- `date` (Date, NOT NULL) - Fecha de la foto
- `url` (String, NOT NULL) - Ruta del archivo (`/uploads/comidas/...`)
- `filename` (String, NOT NULL) - Nombre original del archivo
- `description` (String, NULLABLE) - Descripción opcional (max 500 caracteres)
- `createdAt` (DateTime) - Timestamp de creación

**Relaciones:**
- `patient` (N:1) - Paciente asociado
- `calorieEntry` (1:1 opcional) - Entrada de calorías asociada

**Índices:**
- `patientId`
- `date`

**Notas:**
- Múltiples fotos por día permitidas
- Archivos guardados físicamente en `uploads/comidas/`
- Puede tener `CalorieEntry` asociado (nutricionista asigna calorías)

### PhysicalActivity

Actividades físicas registradas por pacientes.

**Campos:**
- `id` (UUID, PK) - Identificador único
- `patientId` (UUID, FK → Patient.id, NOT NULL) - Paciente
- `date` (Date, NOT NULL) - Fecha de la actividad
- `description` (String, NOT NULL) - Descripción de la actividad
- `estimatedCalories` (Int, NOT NULL) - Calorías estimadas
- `createdAt` (DateTime) - Timestamp de creación

**Relaciones:**
- `patient` (N:1) - Paciente asociado

**Índices:**
- `patientId`
- `date`

**Notas:**
- Múltiples actividades por día permitidas
- `estimatedCalories` calculado en frontend (mock) o actualizado por nutricionista

### CalorieEntry

Entradas de calorías consumidas (principalmente asignadas por nutricionista).

**Campos:**
- `id` (UUID, PK) - Identificador único
- `patientId` (UUID, FK → Patient.id, NOT NULL) - Paciente
- `date` (Date, NOT NULL) - Fecha de la entrada
- `calories` (Int, NOT NULL) - Calorías consumidas
- `source` (CalorieEntrySource, NOT NULL) - NUTRITIONIST
- `mealPhotoId` (UUID, FK → MealPhoto.id, NULLABLE, UNIQUE) - Foto asociada (opcional, constraint único a nivel de campo: permite NULL pero solo un valor no-null único)
- `createdAt` (DateTime) - Timestamp de creación
- `updatedAt` (DateTime) - Timestamp de actualización

**Relaciones:**
- `patient` (N:1) - Paciente asociado
- `mealPhoto` (1:1 opcional) - Foto de comida asociada

**Índices:**
- `patientId`
- `date`
- `mealPhotoId` (constraint único a nivel de campo: permite múltiples NULL pero solo un valor no-null único)

**Notas:**
- Múltiples entradas por día permitidas
- Fuente única actual: NUTRITIONIST
- Puede estar vinculado a `MealPhoto` (nutricionista asigna calorías a foto)
- Usado para calcular balance calórico

### Recommendation

Recomendaciones para pacientes (de nutricionista o IA).

**Campos:**
- `id` (UUID, PK) - Identificador único
- `patientId` (UUID, FK → Patient.id, NOT NULL) - Paciente
- `date` (DateTime, NOT NULL) - Fecha/hora de la recomendación
- `title` (String, NOT NULL) - Título
- `content` (String, NOT NULL) - Contenido
- `type` (RecommendationType, NOT NULL) - NUTRITIONIST | AI
- `read` (Boolean, DEFAULT false) - Si fue leída
- `createdAt` (DateTime) - Timestamp de creación

**Relaciones:**
- `patient` (N:1) - Paciente asociado

**Índices:**
- `patientId`
- `date`
- `type`

**Notas:**
- Ordenamiento: fecha DESC → createdAt DESC → tipo (NUTRITIONIST antes AI)
- Campo `read` para tracking de lectura

## Tipos ENUM

### UserRole
- `PATIENT` - Usuario paciente
- `NUTRITIONIST` - Usuario nutricionista
- `null` - Sin rol asignado (durante onboarding)

### Gender
- `MALE` - Masculino
- `FEMALE` - Femenino
- `OTHER` - Otro

### RecommendationType
- `NUTRITIONIST` - Recomendación creada manualmente por nutricionista
- `AI` - Recomendación generada automáticamente por IA (no implementado en MVP)

### CalorieEntrySource
- `NUTRITIONIST` - Asignada por nutricionista

## Constraints y Validaciones

### Constraints de Base de Datos

**Unicidad:**
- `User.email` - Email único
- `User.patient` - Un usuario puede tener máximo un Patient
- `User.nutritionist` - Un usuario puede tener máximo un Nutritionist
- `Nutritionist.code` - Código único
- `WeightRecord(patientId, date)` - Un registro de peso por día
- `CalorieEntry.mealPhotoId` - Una entrada de calorías por foto

**Foreign Keys:**
- `Patient.userId` → `User.id` (CASCADE DELETE)
- `Patient.nutritionistId` → `Nutritionist.id`
- `Nutritionist.userId` → `User.id` (CASCADE DELETE)
- Todas las relaciones con `Patient` tienen CASCADE DELETE

### Validaciones de Aplicación

**Rangos:**
- Edad: 1-120 años
- Altura: 50-250 cm
- Peso: 20-300 kg
- Descripción de foto: máximo 500 caracteres

**Fechas:**
- No permitidas fechas futuras
- Actividades y fotos: máximo 1 semana atrás
- Todas las fechas normalizadas a UTC midnight

**Formato:**
- Código nutricionista: `NTR-XXXXXX` (6 caracteres alfanuméricos)

## Índices

### Índices Simples
- `User.email` (único)
- `User.role`
- `Patient.userId` (único)
- `Patient.nutritionistId`
- `Nutritionist.userId` (único)
- `Nutritionist.code` (único)
- `WeightRecord.patientId`
- `WeightRecord.date`
- `MealPhoto.patientId`
- `MealPhoto.date`
- `PhysicalActivity.patientId`
- `PhysicalActivity.date`
- `CalorieEntry.patientId`
- `CalorieEntry.date`
- `Recommendation.patientId`
- `Recommendation.date`
- `Recommendation.type`

### Índices Compuestos
- `WeightRecord(patientId, date)` - Único, para constraint de un registro por día

## Migraciones Realizadas

1. **20260113194512_init** - Schema inicial
2. **20260114010532_add_description_to_meal_photo** - Agregado campo `description` a MealPhoto
3. **20260114011733_remove_unique_constraint_from_calorie_entry** - Removido constraint único de fecha en CalorieEntry
4. **20260114030826_add_calories_to_meal_photo** - Agregado campo `calories` a MealPhoto (posteriormente migrado)
5. **20260115000000_migrate_calories_to_calorie_entry** - Migración de calorías de MealPhoto a CalorieEntry

## Reglas de Integridad

### CASCADE DELETE
- Eliminar `User` → elimina `Patient` o `Nutritionist` asociado
- Eliminar `Patient` → elimina todos sus registros relacionados:
  - WeightRecords
  - MealPhotos
  - PhysicalActivities
  - CalorieEntries
  - Recommendations

### SET NULL
- Eliminar `MealPhoto` → `CalorieEntry.mealPhotoId` se pone en NULL (si existe)

### Constraints de Negocio
- Un paciente solo puede tener un registro de peso por día
- Un paciente solo puede estar vinculado a un nutricionista
- Un usuario solo puede ser paciente O nutricionista, no ambos

## Correspondencia con Backend y Frontend

### Entidades Utilizadas por Endpoints

**User**
- Creada por: `POST /api/v1/auth/google`, `POST /api/v1/auth/google/callback`
- Leída por: `GET /api/v1/auth/me`
- Actualizada por: `PATCH /api/v1/users/me/role`

**Patient**
- Creada por: `POST /api/v1/patients`
- Actualizada por: `POST /api/v1/patients/me/link-nutritionist`
- Leída por: `GET /api/v1/patients/me/dashboard`, `GET /api/v1/patients/:patientId`, `GET /api/v1/nutritionists/me/patients`

**WeightRecord**
- Creada/actualizada por: `POST /api/v1/patients/me/weight-records` (upsert)
- Leída por: `GET /api/v1/patients/me/dashboard`, `GET /api/v1/patients/:patientId`

**MealPhoto**
- Creada por: `POST /api/v1/patients/me/meal-photos` (múltiples)
- Leída por: `GET /api/v1/patients/me/dashboard`, `GET /api/v1/patients/:patientId`
- Vinculada a CalorieEntry por: `PATCH /api/v1/patients/:patientId/meal-photos/:photoId/calories`

**PhysicalActivity**
- Creada por: `POST /api/v1/patients/me/physical-activities`
- Actualizada por: `PATCH /api/v1/patients/:patientId/physical-activities/:activityId/calories`
- Leída por: `GET /api/v1/patients/me/dashboard`, `GET /api/v1/patients/:patientId`

**CalorieEntry**
- Creada por: `PUT /api/v1/patients/:patientId/calorie-entries`, `PATCH /api/v1/patients/:patientId/meal-photos/:photoId/calories`
- Actualizada por: `PATCH /api/v1/patients/:patientId/meal-photos/:photoId/calories`
- Leída por: `GET /api/v1/patients/me/dashboard`, `GET /api/v1/patients/:patientId`, `GET /api/v1/nutritionists/me/patients` (para balance calórico)

**Recommendation**
- Creada por: `POST /api/v1/patients/:patientId/recommendations`
- Actualizada por: `PATCH /api/v1/patients/me/recommendations/:id/read`
- Leída por: `GET /api/v1/patients/me/recommendations`, `GET /api/v1/patients/me/dashboard`, `GET /api/v1/patients/:patientId`

### Constraints que Afectan la Lógica de Negocio

**Un registro de peso por día:**
- Constraint: `@@unique([patientId, date])` en `WeightRecord`
- Implementación: Upsert en backend (actualiza si existe, crea si no)
- Frontend: Detecta registro existente y muestra modo edición

**Una entrada de calorías por foto:**
- Constraint: `mealPhotoId` UNIQUE en `CalorieEntry`
- Implementación: Upsert en endpoint `PATCH /meal-photos/:photoId/calories`
- Frontend: Muestra badge "Ya estimado" si foto tiene calorías

**Vinculación paciente-nutricionista:**
- Constraint: `nutritionistId` FK en `Patient`
- Implementación: Validación de código antes de vincular
- Frontend: Formulario de código en onboarding paso 2

## Estado Actual

### Modelo Completo
- ✅ Todas las entidades principales implementadas
- ✅ Relaciones correctamente definidas
- ✅ Constraints de integridad referencial
- ✅ Índices para optimización de queries
- ✅ Migraciones versionadas

### Limitaciones Conocidas
- Sin soporte para múltiples nutricionistas por paciente
- Sin historial de cambios (audit trail)
- Sin soft deletes
- Sin particionamiento de tablas grandes (futuro)

### Próximas Extensiones
- Integración con Google Fit (nueva entidad `HealthMetric`)
- Soporte para múltiples nutricionistas por paciente
- Audit trail para cambios importantes
- Soft deletes para datos históricos
- Particionamiento de tablas por fecha (WeightRecord, CalorieEntry)

