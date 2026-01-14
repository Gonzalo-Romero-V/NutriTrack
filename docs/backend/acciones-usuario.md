# Acciones de Usuario - NutriTrack MVP

**Contrato conceptual de acciones basado exclusivamente en la GUI implementada**

---

## Convenciones

- **Entidad afectada**: Qué tabla/entidad se modifica o consulta
- **Datos de entrada**: Parámetros requeridos para la acción
- **Datos de salida**: Qué devuelve a la UI
- **Tipo**: `READ` (consulta), `WRITE` (escritura), `UPDATE` (actualización)
- **Estado**: `SYNC` (síncrona, respuesta inmediata) o `ASYNC` (requiere loading state)

---

## 1. Autenticación

### 1.1 Iniciar Sesión con Google
**Pantalla:** `/auth/signin`

**Tipo:** `WRITE`

**Entidad afectada:** `User`

**Datos de entrada:**
- `email` (string) - Email de Google
- `name` (string, opcional) - Nombre de Google

**Datos de salida:**
- `user` (objeto):
  - `id` (string)
  - `email` (string)
  - `role` (PATIENT | NUTRITIONIST | null) - null si es usuario nuevo
  - `name` (string, opcional)

**Estado:** `ASYNC` - Requiere loading durante autenticación con Google

**Lógica:**
- Si usuario existe → devolver usuario existente
- Si usuario no existe → crear nuevo User con email y name, role = null

---

### 1.2 Obtener Usuario Actual
**Pantalla:** Todas las pantallas protegidas

**Tipo:** `READ`

**Entidad afectada:** `User` (+ `Patient` o `Nutritionist` relacionados)

**Datos de entrada:**
- `userId` (string) - ID del usuario autenticado (de sesión)

**Datos de salida:**
- `user` (objeto):
  - `id` (string)
  - `email` (string)
  - `role` (PATIENT | NUTRITIONIST)
  - `name` (string, opcional)
  - `patientData` (objeto, si role = PATIENT):
    - `name`, `age`, `gender`, `height`, `initialWeight`, `nutritionistId`
  - `nutritionistData` (objeto, si role = NUTRITIONIST):
    - `code` (string)

**Estado:** `SYNC` - Consulta directa

---

### 1.3 Cerrar Sesión
**Pantalla:** Sidebar (Paciente) y Header (Nutricionista)

**Tipo:** `WRITE`

**Entidad afectada:** Sesión (no BD)

**Datos de entrada:** Ninguno

**Datos de salida:** Ninguno (redirección a `/auth/signin`)

**Estado:** `SYNC`

---

## 2. Onboarding

### 2.1 Seleccionar Rol
**Pantalla:** `/onboarding/seleccion-rol`

**Tipo:** `UPDATE`

**Entidad afectada:** `User`

**Datos de entrada:**
- `userId` (string)
- `role` (PATIENT | NUTRITIONIST)

**Datos de salida:**
- `user` (objeto actualizado con role)

**Estado:** `SYNC`

**Lógica:**
- Si role = NUTRITIONIST → generar código único automáticamente

---

### 2.2 Completar Onboarding Paciente - Paso 1 (Datos Personales)
**Pantalla:** `/onboarding/paciente?step=1`

**Tipo:** `WRITE`

**Entidad afectada:** `Patient`

**Datos de entrada:**
- `userId` (string)
- `name` (string)
- `age` (number)
- `gender` (MALE | FEMALE | OTHER)
- `height` (number) - cm
- `initialWeight` (number) - kg

**Datos de salida:**
- `patient` (objeto):
  - `id` (string)
  - `userId` (string)
  - `name`, `age`, `gender`, `height`, `initialWeight`

**Estado:** `SYNC`

**Lógica:**
- Crear registro Patient vinculado al User

---

### 2.3 Completar Onboarding Paciente - Paso 2 (Vincular Nutricionista)
**Pantalla:** `/onboarding/paciente?step=2`

**Tipo:** `UPDATE`

**Entidad afectada:** `Patient`

**Datos de entrada:**
- `patientId` (string)
- `nutritionistCode` (string) - Formato: NTR-XXXXXX

**Datos de salida:**
- `patient` (objeto actualizado):
  - `nutritionistId` (string)

**Estado:** `SYNC`

**Lógica:**
- Validar que el código existe
- Buscar Nutritionist por código
- Vincular Patient con Nutritionist

---

### 2.4 Completar Onboarding Nutricionista
**Pantalla:** `/onboarding/nutricionista`

**Tipo:** `READ` (solo visualización)

**Entidad afectada:** `Nutritionist`

**Datos de entrada:**
- `userId` (string)

**Datos de salida:**
- `nutritionist` (objeto):
  - `id` (string)
  - `code` (string) - Código único NTR-XXXXXX

**Estado:** `SYNC`

**Nota:** El código ya fue generado al seleccionar rol NUTRITIONIST

---

## 3. Acciones del Paciente

### 3.1 Ver Dashboard
**Pantalla:** `/dashboard` (rol PATIENT)

**Tipo:** `READ`

**Entidades afectadas:** `CalorieEntry`, `PhysicalActivity`, `WeightRecord`, `Recommendation`

**Datos de entrada:**
- `patientId` (string)

**Datos de salida:**
- `metrics` (objeto):
  - `caloriesConsumed` (number) - Calorías del día actual
  - `caloriesBurned` (number) - Calorías gastadas del día actual
  - `caloricBalance` (number) - Balance calculado
  - `bmi` (number) - IMC actual
  - `bmiStatus` (objeto): `{ label: string, color: string }`
- `weightChartData` (array):
  - `date` (string)
  - `weight` (number)
- `calorieBalanceChartData` (array, últimos 7 días):
  - `date` (string)
  - `balance` (number)
- `recentRecommendations` (array, últimas 3):
  - `id`, `title`, `content`, `type`, `date`, `read`

**Estado:** `SYNC`

---

### 3.2 Registrar Peso y Talla
**Pantalla:** `/dashboard/registrar-datos`

**Tipo:** `WRITE`

**Entidad afectada:** `WeightRecord`

**Datos de entrada:**
- `patientId` (string)
- `weight` (number) - kg
- `height` (number, opcional) - cm
- `date` (date) - Fecha del registro

**Datos de salida:**
- `weightRecord` (objeto):
  - `id` (string)
  - `patientId` (string)
  - `date` (date)
  - `weight` (number)
  - `height` (number, opcional)

**Estado:** `SYNC`

---

### 3.3 Subir Fotos de Comidas
**Pantalla:** `/dashboard/registrar-alimentacion`

**Tipo:** `WRITE`

**Entidad afectada:** `MealPhoto`

**Datos de entrada:**
- `patientId` (string)
- `photos` (array de archivos):
  - `file` (File object)
  - `date` (date) - Fecha de las fotos (default: hoy)

**Datos de salida:**
- `photos` (array):
  - `id` (string)
  - `patientId` (string)
  - `date` (date)
  - `url` (string) - Ruta de la imagen guardada
  - `filename` (string)

**Estado:** `ASYNC` - Requiere loading durante subida de archivos

**Lógica:**
- Guardar archivos físicamente en `/public/uploads/comidas`
- Crear registros MealPhoto en BD

---

### 3.4 Registrar Actividad Física
**Pantalla:** `/dashboard/registrar-alimentacion`

**Tipo:** `WRITE`

**Entidad afectada:** `PhysicalActivity`

**Datos de entrada:**
- `patientId` (string)
- `description` (string) - Texto libre
- `date` (date) - Fecha de la actividad (default: hoy)

**Datos de salida:**
- `activity` (objeto):
  - `id` (string)
  - `patientId` (string)
  - `date` (date)
  - `description` (string)
  - `estimatedCalories` (number) - Calculado automáticamente

**Estado:** `SYNC`

**Lógica:**
- Calcular `estimatedCalories` basándose en palabras clave de la descripción

---

### 3.5 Ver Recomendaciones
**Pantalla:** `/dashboard/recomendaciones`

**Tipo:** `READ`

**Entidad afectada:** `Recommendation`

**Datos de entrada:**
- `patientId` (string)
- `filter` (opcional: ALL | NUTRITIONIST | AI)

**Datos de salida:**
- `recommendations` (array, ordenadas por fecha descendente):
  - `id` (string)
  - `title` (string)
  - `content` (string)
  - `type` (NUTRITIONIST | AI)
  - `date` (datetime)
  - `read` (boolean)

**Estado:** `SYNC`

---

### 3.6 Marcar Recomendación como Leída
**Pantalla:** `/dashboard/recomendaciones`, `/dashboard` (card de recomendación)

**Tipo:** `UPDATE`

**Entidad afectada:** `Recommendation`

**Datos de entrada:**
- `patientId` (string)
- `recommendationId` (string)

**Datos de salida:**
- `recommendation` (objeto actualizado):
  - `read` (boolean) - true

**Estado:** `SYNC`

---

### 3.7 Ver Perfil
**Pantalla:** `/dashboard/perfil`

**Tipo:** `READ`

**Entidades afectadas:** `Patient`, `User`

**Datos de entrada:**
- `patientId` (string)

**Datos de salida:**
- `patient` (objeto):
  - `name`, `age`, `gender`, `height`, `initialWeight`, `nutritionistId`
- `user` (objeto):
  - `email`

**Estado:** `SYNC`

---

## 4. Acciones del Nutricionista

### 4.1 Ver Lista de Pacientes
**Pantalla:** `/dashboard` (rol NUTRITIONIST)

**Tipo:** `READ`

**Entidades afectadas:** `Patient`, `WeightRecord`, `CalorieEntry`, `PhysicalActivity`

**Datos de entrada:**
- `nutritionistId` (string)

**Datos de salida:**
- `patients` (array):
  - `id` (string)
  - `name` (string)
  - `age` (number)
  - `gender` (MALE | FEMALE | OTHER)
  - `height` (number)
  - `currentWeight` (number) - Último registro de peso
  - `currentBMI` (number) - Calculado
  - `todayCalorieBalance` (number) - Balance del día actual
  - `lastActivityDate` (date, opcional) - Fecha de última actividad

**Estado:** `SYNC`

**Lógica:**
- Buscar todos los Patient donde `nutritionistId` = nutritionistId
- Para cada paciente, obtener último WeightRecord, CalorieEntry del día, última PhysicalActivity

---

### 4.2 Ver Detalle de Paciente - Resumen
**Pantalla:** `/dashboard/paciente/[id]` - Tab "Resumen"

**Tipo:** `READ`

**Entidades afectadas:** `Patient`, `WeightRecord`, `CalorieEntry`, `PhysicalActivity`

**Datos de entrada:**
- `patientId` (string)

**Datos de salida:**
- `patient` (objeto):
  - `name`, `age`, `gender`, `height`, `initialWeight`
- `currentMetrics` (objeto):
  - `bmi` (number)
  - `currentWeight` (number)
  - `todayCalorieBalance` (number)
- `weightChartData` (array, histórico completo):
  - `date` (string)
  - `weight` (number)
- `calorieBalanceChartData` (array, últimos 14 días):
  - `date` (string)
  - `balance` (number)

**Estado:** `SYNC`

---

### 4.3 Ver Fotos de Comidas por Fecha
**Pantalla:** `/dashboard/paciente/[id]` - Tab "Fotos de comidas"

**Tipo:** `READ`

**Entidades afectadas:** `MealPhoto`, `CalorieEntry`

**Datos de entrada:**
- `patientId` (string)

**Datos de salida:**
- `photosByDate` (objeto agrupado por fecha):
  - `[date]` (array de MealPhoto):
    - `id`, `date`, `url`, `filename`
  - `calorieEntries` (objeto):
    - `[date]` (CalorieEntry):
      - `calories` (number) - Si existe entrada para esa fecha

**Estado:** `SYNC`

**Lógica:**
- Agrupar MealPhoto por fecha (más recientes primero)
- Para cada fecha, verificar si existe CalorieEntry

---

### 4.4 Ingresar Calorías Estimadas para una Fecha
**Pantalla:** `/dashboard/paciente/[id]` - Tab "Fotos de comidas"

**Tipo:** `WRITE` o `UPDATE`

**Entidad afectada:** `CalorieEntry`

**Datos de entrada:**
- `patientId` (string)
- `date` (date) - Fecha específica
- `calories` (number) - Calorías estimadas en kcal

**Datos de salida:**
- `calorieEntry` (objeto):
  - `id` (string)
  - `patientId` (string)
  - `date` (date)
  - `calories` (number)
  - `source` (NUTRITIONIST)

**Estado:** `SYNC`

**Lógica:**
- Si ya existe CalorieEntry para esa fecha → actualizar
- Si no existe → crear nuevo con source = NUTRITIONIST

---

### 4.5 Ver Recomendaciones del Paciente
**Pantalla:** `/dashboard/paciente/[id]` - Tab "Recomendaciones"

**Tipo:** `READ`

**Entidad afectada:** `Recommendation`

**Datos de entrada:**
- `patientId` (string)

**Datos de salida:**
- `recommendations` (array, ordenadas por fecha descendente):
  - `id`, `title`, `content`, `type`, `date`, `read`

**Estado:** `SYNC`

---

### 4.6 Crear Recomendación para Paciente
**Pantalla:** `/dashboard/paciente/[id]` - Tab "Recomendaciones"

**Tipo:** `WRITE`

**Entidad afectada:** `Recommendation`

**Datos de entrada:**
- `patientId` (string)
- `title` (string)
- `content` (string)

**Datos de salida:**
- `recommendation` (objeto):
  - `id` (string)
  - `patientId` (string)
  - `title` (string)
  - `content` (string)
  - `type` (NUTRITIONIST) - Siempre NUTRITIONIST cuando la crea el nutricionista
  - `date` (datetime) - Fecha actual
  - `read` (boolean) - false

**Estado:** `SYNC`

---

### 4.7 Ver Código Único del Nutricionista
**Pantalla:** Header en todas las pantallas del nutricionista

**Tipo:** `READ`

**Entidad afectada:** `Nutritionist`

**Datos de entrada:**
- `nutritionistId` (string)

**Datos de salida:**
- `code` (string) - Código único NTR-XXXXXX

**Estado:** `SYNC`

---

## 5. Acciones de Consulta (Usadas por Múltiples Pantallas)

### 5.1 Obtener Registros de Peso
**Pantalla:** Dashboard paciente, Detalle paciente (nutricionista)

**Tipo:** `READ`

**Entidad afectada:** `WeightRecord`

**Datos de entrada:**
- `patientId` (string)

**Datos de salida:**
- `weightRecords` (array, ordenados por fecha ascendente):
  - `id`, `date`, `weight`, `height` (opcional)

**Estado:** `SYNC`

---

### 5.2 Obtener Entradas de Calorías
**Pantalla:** Dashboard paciente, Detalle paciente (nutricionista)

**Tipo:** `READ`

**Entidad afectada:** `CalorieEntry`

**Datos de entrada:**
- `patientId` (string)
- `startDate` (date, opcional) - Para filtrar por rango
- `endDate` (date, opcional)

**Datos de salida:**
- `calorieEntries` (array):
  - `id`, `date`, `calories`, `source`

**Estado:** `SYNC`

---

### 5.3 Obtener Actividades Físicas
**Pantalla:** Dashboard paciente, Detalle paciente (nutricionista)

**Tipo:** `READ`

**Entidad afectada:** `PhysicalActivity`

**Datos de entrada:**
- `patientId` (string)
- `date` (date, opcional) - Para filtrar por fecha específica

**Datos de salida:**
- `activities` (array):
  - `id`, `date`, `description`, `estimatedCalories`

**Estado:** `SYNC`

---

### 5.4 Obtener Fotos de Comidas
**Pantalla:** Detalle paciente (nutricionista)

**Tipo:** `READ`

**Entidad afectada:** `MealPhoto`

**Datos de entrada:**
- `patientId` (string)
- `date` (date, opcional) - Para filtrar por fecha específica

**Datos de salida:**
- `photos` (array):
  - `id`, `date`, `url`, `filename`

**Estado:** `SYNC`

---

### 5.5 Validar Código de Nutricionista
**Pantalla:** `/onboarding/paciente?step=2`

**Tipo:** `READ`

**Entidad afectada:** `Nutritionist`

**Datos de entrada:**
- `code` (string) - Formato: NTR-XXXXXX

**Datos de salida:**
- `valid` (boolean) - Si el código existe
- `nutritionist` (objeto, si existe):
  - `id` (string)

**Estado:** `SYNC`

---

## Resumen de Acciones por Tipo

### Acciones de Escritura (CREATE)
1. Iniciar sesión con Google (crear User si no existe)
2. Completar onboarding paciente - paso 1 (crear Patient)
3. Registrar peso y talla (crear WeightRecord)
4. Subir fotos de comidas (crear MealPhoto)
5. Registrar actividad física (crear PhysicalActivity)
6. Ingresar calorías estimadas (crear CalorieEntry)
7. Crear recomendación (crear Recommendation)

### Acciones de Actualización (UPDATE)
1. Seleccionar rol (actualizar User.role)
2. Vincular nutricionista (actualizar Patient.nutritionistId)
3. Marcar recomendación como leída (actualizar Recommendation.read)
4. Actualizar calorías estimadas (actualizar CalorieEntry si existe)

### Acciones de Lectura (READ)
1. Obtener usuario actual
2. Ver dashboard paciente
3. Ver recomendaciones
4. Ver perfil
5. Ver lista de pacientes (nutricionista)
6. Ver detalle de paciente (nutricionista)
7. Ver código único (nutricionista)
8. Obtener registros de peso
9. Obtener entradas de calorías
10. Obtener actividades físicas
11. Obtener fotos de comidas
12. Validar código de nutricionista

---

## Notas sobre Estados y Sincronización

### Acciones ASYNC (requieren loading state)
- **Iniciar sesión con Google**: Requiere redirección a Google y callback
- **Subir fotos de comidas**: Requiere tiempo de subida de archivos

### Acciones SYNC (respuesta inmediata)
- Todas las demás acciones son síncronas y devuelven datos inmediatamente
- No requieren estados de carga complejos (excepto loading inicial de datos)

---

## Consideraciones de Implementación

1. **Autenticación**: El userId se obtiene de la sesión (no se pasa como parámetro en la mayoría de casos)
2. **Validaciones**: Todas las validaciones de datos deben hacerse en el backend antes de guardar
3. **Cálculos**: IMC, balance calórico, calorías estimadas se calculan en el backend o en el frontend (según implementación)
4. **Agrupaciones**: Agrupar fotos por fecha, filtrar recomendaciones, etc. se puede hacer en backend o frontend
5. **Ordenamiento**: Recomendaciones y registros históricos se ordenan por fecha descendente (más recientes primero)

---

Este documento define el contrato mínimo entre frontend y backend. Cada acción debe ser implementada como endpoint de API o función de servicio que cumpla con estos requisitos.

