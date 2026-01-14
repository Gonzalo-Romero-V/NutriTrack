# Análisis de Conectividad Endpoints Backend ↔ Frontend

**Fecha:** 2024  
**Objetivo:** Identificar qué endpoints están conectados desde la UI y cuáles faltan

---

## 1. Endpoints Completamente Cubiertos por la UI

### Autenticación (3/3) ✅

- ✅ `POST /api/v1/auth/google`
  - **Pantalla:** `/auth/signin`
  - **Estado:** Usa mock (`signInWithGoogle`), necesita conexión real

- ✅ `GET /api/v1/auth/me`
  - **Pantalla:** Todas las protegidas (usado para obtener usuario actual)
  - **Estado:** Usa mock (`getCurrentUser`), necesita conexión real

- ✅ `POST /api/v1/auth/logout`
  - **Pantalla:** Header/Sidebar (botón logout)
  - **Estado:** Usa mock (`signOut`), necesita conexión real

### Onboarding (3/3) ✅

- ✅ `PATCH /api/v1/users/me/role`
  - **Pantalla:** `/onboarding/seleccion-rol`
  - **Estado:** Usa mock (`setUserRole`), necesita conexión real

- ✅ `POST /api/v1/patients`
  - **Pantalla:** `/onboarding/paciente?step=1`
  - **Estado:** Usa mock (actualiza `user.patientData`), necesita conexión real

- ✅ `POST /api/v1/patients/me/link-nutritionist`
  - **Pantalla:** `/onboarding/paciente?step=2`
  - **Estado:** Usa mock (`getNutritionistByCode`), necesita conexión real

### Dashboard Paciente (1/1) ✅

- ✅ `GET /api/v1/patients/me/dashboard`
  - **Pantalla:** `/dashboard` (vista paciente)
  - **Estado:** Usa mock (`useWeightRecords`, `useCalorieEntries`, etc.), necesita conexión real

### Registro de Datos (2/2) ✅

- ✅ `POST /api/v1/patients/me/weight-records` (Upsert)
  - **Pantalla:** `/dashboard/registrar-datos`
  - **Estado:** Usa mock (`addRecord`), necesita conexión real
  - **Comportamiento:** Crea un nuevo registro o actualiza el existente para la misma fecha (upsert)
  - **Regla de negocio:** Solo un registro de peso por día por paciente
  - **Código de respuesta:** 200 (tanto para creación como actualización)

- ✅ `POST /api/v1/patients/me/physical-activities`
  - **Pantalla:** `/dashboard/registrar-alimentacion`
  - **Estado:** Usa mock (`addActivity`), necesita conexión real

### Fotos (1/1) ✅

- ✅ `POST /api/v1/patients/me/meal-photos`
  - **Pantalla:** `/dashboard/registrar-alimentacion`
  - **Estado:** Usa mock (`addPhotos` con `URL.createObjectURL`), necesita conexión real

### Recomendaciones Paciente (2/2) ✅

- ✅ `GET /api/v1/patients/me/recommendations`
  - **Pantalla:** `/dashboard/recomendaciones`
  - **Estado:** Usa mock (`useRecommendations`), necesita conexión real

- ✅ `PATCH /api/v1/patients/me/recommendations/:recommendationId/read`
  - **Pantalla:** `/dashboard/recomendaciones`
  - **Estado:** Usa mock (`markAsRead`), necesita conexión real

### Dashboard Nutricionista (3/3) ✅

- ✅ `GET /api/v1/nutritionists/me/patients`
  - **Pantalla:** `/dashboard` (vista nutricionista)
  - **Estado:** Usa mock (`usePatientsForNutritionist`), necesita conexión real

- ✅ `GET /api/v1/patients/:patientId`
  - **Pantalla:** `/dashboard/paciente/[id]`
  - **Estado:** Usa mock (`getUserById`, `useWeightRecords`, etc.), necesita conexión real

- ✅ `PUT /api/v1/patients/:patientId/calorie-entries`
  - **Pantalla:** `/dashboard/paciente/[id]` (tab "Fotos de comidas")
  - **Estado:** Usa mock (`addCalorieEntry`), necesita conexión real

- ✅ `POST /api/v1/patients/:patientId/recommendations`
  - **Pantalla:** `/dashboard/paciente/[id]` (tab "Recomendaciones")
  - **Estado:** Usa mock (`addRecommendation`), necesita conexión real

---

## 2. Endpoints Existentes pero NO Conectados desde la UI

**Total:** 0 endpoints desconectados

**Análisis:** Todos los 16 endpoints del backend tienen correspondencia con pantallas/componentes en el frontend. El frontend actualmente usa datos mock pero la estructura UI está preparada para conectarse a todos los endpoints.

---

## 3. Detalle de Endpoints por Pantalla

### Pantalla: `/auth/signin`
- ✅ `POST /api/v1/auth/google` - **Crítico MVP** - Login inicial

### Pantalla: `/onboarding/seleccion-rol`
- ✅ `PATCH /api/v1/users/me/role` - **Crítico MVP** - Selección de rol

### Pantalla: `/onboarding/paciente?step=1`
- ✅ `POST /api/v1/patients` - **Crítico MVP** - Crear perfil paciente

### Pantalla: `/onboarding/paciente?step=2`
- ✅ `POST /api/v1/patients/me/link-nutritionist` - **Crítico MVP** - Vincular nutricionista

### Pantalla: `/onboarding/nutricionista`
- ✅ `GET /api/v1/auth/me` - **Crítico MVP** - Obtener código nutricionista (ya está en `nutritionistData.code`)

### Pantalla: `/dashboard` (Paciente)
- ✅ `GET /api/v1/patients/me/dashboard` - **Crítico MVP** - Datos del dashboard
- ✅ `GET /api/v1/auth/me` - **Crítico MVP** - Datos del usuario (usado implícitamente)

### Pantalla: `/dashboard` (Nutricionista)
- ✅ `GET /api/v1/nutritionists/me/patients` - **Crítico MVP** - Lista de pacientes
- ✅ `GET /api/v1/auth/me` - **Crítico MVP** - Datos del usuario (usado implícitamente)

### Pantalla: `/dashboard/perfil`
- ✅ `GET /api/v1/auth/me` - **Crítico MVP** - Datos del perfil (incluye `nutritionistCode` en `patientData`)

### Pantalla: `/dashboard/registrar-datos`
- ✅ `POST /api/v1/patients/me/weight-records` - **Crítico MVP** - Registrar/Actualizar peso (upsert: crea si no existe, actualiza si existe para la misma fecha)

### Pantalla: `/dashboard/registrar-alimentacion`
- ✅ `POST /api/v1/patients/me/meal-photos` - **Crítico MVP** - Subir fotos
- ✅ `POST /api/v1/patients/me/physical-activities` - **Crítico MVP** - Registrar actividad física

### Pantalla: `/dashboard/recomendaciones`
- ✅ `GET /api/v1/patients/me/recommendations` - **Crítico MVP** - Listar recomendaciones
- ✅ `PATCH /api/v1/patients/me/recommendations/:recommendationId/read` - **Crítico MVP** - Marcar como leída

### Pantalla: `/dashboard/paciente/[id]` (Nutricionista)
- ✅ `GET /api/v1/patients/:patientId` - **Crítico MVP** - Detalle completo del paciente
- ✅ `PUT /api/v1/patients/:patientId/calorie-entries` - **Crítico MVP** - Ingresar/actualizar calorías
- ✅ `POST /api/v1/patients/:patientId/recommendations` - **Crítico MVP** - Crear recomendación

### Componentes Globales
- ✅ `GET /api/v1/auth/me` - **Crítico MVP** - Usado en múltiples pantallas para obtener usuario actual
- ✅ `POST /api/v1/auth/logout` - **Crítico MVP** - Botón logout en header/sidebar

---

## 4. Resumen Ejecutivo

### Estado de Conectividad

**Endpoints Backend:** 16  
**Endpoints con UI correspondiente:** 16 (100%)  
**Endpoints conectados (real API):** 0 (0%)  
**Endpoints usando mock:** 16 (100%)

### Conclusión

**Todos los endpoints del backend tienen pantallas/componentes correspondientes en el frontend.**

El frontend está completamente estructurado para usar todos los endpoints, pero actualmente usa datos mock (`mock-data.ts`, `auth-mock.ts`). 

**No hay endpoints huérfanos.**  
**No hay endpoints post-MVP.**  
**Todos los endpoints son críticos para el MVP.**

### Próximo Paso

Reemplazar las llamadas a `mockDataAPI` y funciones mock por llamadas HTTP reales a los endpoints del backend.

---

**Fin del análisis**

