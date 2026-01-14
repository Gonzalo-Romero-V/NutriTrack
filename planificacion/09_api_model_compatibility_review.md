# Revisión de Compatibilidad API ↔ Modelo de Datos

**Comparación entre `08_api_contracts.md` y `03_minimal_data_model.md`**

---

## Metodología

Para cada endpoint se verifica:
- ✅ Campos del request existen en el modelo o son calculados/derivados
- ✅ Campos del response existen en el modelo o son calculados/derivados
- ✅ Relaciones necesarias están definidas en el modelo
- ⚠️ Campos faltantes, redundantes o implícitos

---

## Revisión Endpoint por Endpoint

### 1. POST `/api/v1/auth/google`

**Request Body:**
- `email` → ✅ User.email (string, único)
- `name` → ✅ User.name (string, opcional)

**Response Body:**
- `token` → ✅ Implícito (JWT generado, no está en modelo)
- `user.id` → ✅ User.id
- `user.email` → ✅ User.email
- `user.name` → ✅ User.name
- `user.role` → ✅ User.role (puede ser null)
- `user.patientData` → ✅ Relación User → Patient (1:1)
- `user.patientData.nutritionistCode` → ✅ [DERIVADO] Nutritionist.code (si patientData existe y tiene nutritionistId, campo informativo)
- `user.nutritionistData` → ✅ Relación User → Nutritionist (1:1)

**Relaciones necesarias:** ✅ User → Patient, User → Nutritionist, Patient → Nutritionist (N:1)

**Notas:**
- Si `user.patientData` existe y tiene `nutritionistId`, entonces `nutritionistCode` se incluye como campo derivado/informativo
- `nutritionistCode` no está en el modelo Patient, se obtiene de la relación Patient → Nutritionist

**Veredicto:** ✅ OK

---

### 2. GET `/api/v1/auth/me`

**Request Body:** Ninguno

**Response Body:**
- `id` → ✅ User.id
- `email` → ✅ User.email
- `name` → ✅ User.name
- `role` → ✅ User.role
- `patientData.id` → ✅ Patient.id
- `patientData.name` → ✅ Patient.name
- `patientData.age` → ✅ Patient.age
- `patientData.gender` → ✅ Patient.gender
- `patientData.height` → ✅ Patient.height
- `patientData.initialWeight` → ✅ Patient.initialWeight
- `patientData.nutritionistId` → ✅ Patient.nutritionistId
- `patientData.nutritionistCode` → ✅ [DERIVADO] Nutritionist.code (campo informativo, no está en modelo Patient, se obtiene de relación Patient → Nutritionist)
- `nutritionistData.id` → ✅ Nutritionist.id
- `nutritionistData.code` → ✅ Nutritionist.code

**Relaciones necesarias:** ✅ User → Patient (1:1), User → Nutritionist (1:1), Patient → Nutritionist (N:1)

**Notas:**
- `nutritionistCode` es un campo derivado/informativo que se obtiene de la relación Patient → Nutritionist
- No está persistido en el modelo Patient, se calcula en backend al construir la response
- Solo para display en UI (pantalla de perfil), no debe usarse para lógica de negocio

**Veredicto:** ✅ OK

---

### 3. POST `/api/v1/auth/logout`

**Request Body:** Ninguno

**Response Body:**
- `message` → ✅ Implícito (mensaje de confirmación, no está en modelo)

**Relaciones necesarias:** Ninguna

**Veredicto:** ✅ OK

---

### 4. PATCH `/api/v1/users/me/role`

**Request Body:**
- `role` → ✅ User.role (enum: PATIENT, NUTRITIONIST)

**Response Body:**
- `id` → ✅ User.id
- `email` → ✅ User.email
- `role` → ✅ User.role
- `patientData` → ✅ Relación User → Patient (null si NUTRITIONIST)
- `nutritionistData.id` → ✅ Nutritionist.id (si role = NUTRITIONIST)
- `nutritionistData.code` → ✅ Nutritionist.code (si role = NUTRITIONIST)

**Relaciones necesarias:** ✅ User → Nutritionist (1:1) - se crea automáticamente

**Veredicto:** ✅ OK

---

### 5. POST `/api/v1/patients`

**Request Body:**
- `name` → ✅ Patient.name
- `age` → ✅ Patient.age
- `gender` → ✅ Patient.gender
- `height` → ✅ Patient.height
- `initialWeight` → ✅ Patient.initialWeight

**Response Body:**
- `id` → ✅ Patient.id
- `userId` → ✅ Patient.userId
- `name` → ✅ Patient.name
- `age` → ✅ Patient.age
- `gender` → ✅ Patient.gender
- `height` → ✅ Patient.height
- `initialWeight` → ✅ Patient.initialWeight
- `nutritionistId` → ✅ Patient.nutritionistId (null inicialmente)

**Relaciones necesarias:** ✅ User → Patient (1:1) - se crea

**Veredicto:** ✅ OK

---

### 6. POST `/api/v1/patients/me/link-nutritionist`

**Request Body:**
- `code` → ✅ Nutritionist.code (formato NTR-XXXXXX)

**Response Body:**
- Todos los campos de Patient → ✅ Todos existen en modelo

**Relaciones necesarias:** ✅ Patient → Nutritionist (N:1) - se actualiza Patient.nutritionistId

**Veredicto:** ✅ OK

---

### 7. GET `/api/v1/patients/me/dashboard`

**Request Body:** Ninguno

**Response Body:**
- `patient.id` → ✅ Patient.id
- `patient.name` → ✅ Patient.name
- `patient.age` → ✅ Patient.age
- `patient.gender` → ✅ Patient.gender
- `patient.height` → ✅ Patient.height
- `patient.initialWeight` → ✅ Patient.initialWeight
- `weightRecords[]` → ✅ Relación Patient → WeightRecord (1:N)
- `weightRecords[].id` → ✅ WeightRecord.id
- `weightRecords[].date` → ✅ WeightRecord.date
- `weightRecords[].weight` → ✅ WeightRecord.weight
- `weightRecords[].height` → ✅ WeightRecord.height (opcional)
- `calorieEntries[]` → ✅ Relación Patient → CalorieEntry (1:N)
- `calorieEntries[].id` → ✅ CalorieEntry.id
- `calorieEntries[].date` → ✅ CalorieEntry.date
- `calorieEntries[].calories` → ✅ CalorieEntry.calories
- `calorieEntries[].source` → ✅ CalorieEntry.source
- `physicalActivities[]` → ✅ Relación Patient → PhysicalActivity (1:N)
- `physicalActivities[].id` → ✅ PhysicalActivity.id
- `physicalActivities[].date` → ✅ PhysicalActivity.date
- `physicalActivities[].description` → ✅ PhysicalActivity.description
- `physicalActivities[].estimatedCalories` → ✅ PhysicalActivity.estimatedCalories
- `recommendations[]` → ✅ Relación Patient → Recommendation (1:N)
- `recommendations[].id` → ✅ Recommendation.id
- `recommendations[].date` → ✅ Recommendation.date
- `recommendations[].title` → ✅ Recommendation.title
- `recommendations[].content` → ✅ Recommendation.content
- `recommendations[].type` → ✅ Recommendation.type
- `recommendations[].read` → ✅ Recommendation.read

**Relaciones necesarias:** ✅ Todas las relaciones Patient → * están definidas

**Veredicto:** ✅ OK

---

### 8. POST `/api/v1/patients/me/weight-records`

**Request Body:**
- `weight` → ✅ WeightRecord.weight
- `height` → ✅ WeightRecord.height (opcional)
- `date` → ✅ WeightRecord.date

**Response Body:**
- `id` → ✅ WeightRecord.id
- `patientId` → ✅ WeightRecord.patientId
- `date` → ✅ WeightRecord.date
- `weight` → ✅ WeightRecord.weight
- `height` → ✅ WeightRecord.height

**Relaciones necesarias:** ✅ Patient → WeightRecord (1:N)

**Veredicto:** ✅ OK

---

### 9. POST `/api/v1/patients/me/physical-activities`

**Request Body:**
- `description` → ✅ PhysicalActivity.description
- `estimatedCalories` → ✅ PhysicalActivity.estimatedCalories
- `date` → ✅ PhysicalActivity.date

**Response Body:**
- `id` → ✅ PhysicalActivity.id
- `patientId` → ✅ PhysicalActivity.patientId
- `date` → ✅ PhysicalActivity.date
- `description` → ✅ PhysicalActivity.description
- `estimatedCalories` → ✅ PhysicalActivity.estimatedCalories

**Relaciones necesarias:** ✅ Patient → PhysicalActivity (1:N)

**Veredicto:** ✅ OK

---

### 10. POST `/api/v1/patients/me/meal-photos`

**Request Body:**
- `files` → ✅ Implícito (multipart/form-data, no está en modelo como campo directo)
- `date` → ✅ MealPhoto.date

**Response Body:**
- `photos[].id` → ✅ MealPhoto.id
- `photos[].patientId` → ✅ MealPhoto.patientId
- `photos[].date` → ✅ MealPhoto.date
- `photos[].url` → ✅ MealPhoto.url
- `photos[].filename` → ✅ MealPhoto.filename

**Relaciones necesarias:** ✅ Patient → MealPhoto (1:N)

**Veredicto:** ✅ OK

---

### 11. PUT `/api/v1/patients/:patientId/calorie-entries`

**Request Body:**
- `date` → ✅ CalorieEntry.date
- `calories` → ✅ CalorieEntry.calories

**Response Body:**
- `id` → ✅ CalorieEntry.id
- `patientId` → ✅ CalorieEntry.patientId
- `date` → ✅ CalorieEntry.date
- `calories` → ✅ CalorieEntry.calories
- `source` → ✅ CalorieEntry.source (siempre NUTRITIONIST)

**Relaciones necesarias:** ✅ Patient → CalorieEntry (1:N)

**Veredicto:** ✅ OK

---

### 12. GET `/api/v1/patients/me/recommendations`

**Request Body:** Ninguno

**Query Parameters:**
- `type` → ✅ Recommendation.type (filtro, no campo del modelo directamente)

**Response Body:**
- `recommendations[].id` → ✅ Recommendation.id
- `recommendations[].patientId` → ✅ Recommendation.patientId
- `recommendations[].date` → ✅ Recommendation.date
- `recommendations[].title` → ✅ Recommendation.title
- `recommendations[].content` → ✅ Recommendation.content
- `recommendations[].type` → ✅ Recommendation.type
- `recommendations[].read` → ✅ Recommendation.read

**Relaciones necesarias:** ✅ Patient → Recommendation (1:N)

**Veredicto:** ✅ OK

---

### 13. PATCH `/api/v1/patients/me/recommendations/:recommendationId/read`

**Request Body:** Ninguno

**Response Body:**
- Todos los campos de Recommendation → ✅ Todos existen en modelo
- `read` → ✅ Recommendation.read (se actualiza a true)

**Relaciones necesarias:** ✅ Patient → Recommendation (1:N)

**Veredicto:** ✅ OK

---

### 14. GET `/api/v1/nutritionists/me/patients`

**Request Body:** Ninguno

**Response Body:**
- `patients[].id` → ✅ Patient.id
- `patients[].name` → ✅ Patient.name
- `patients[].age` → ✅ Patient.age
- `patients[].gender` → ✅ Patient.gender
- `patients[].height` → ✅ Patient.height
- `patients[].initialWeight` → ✅ Patient.initialWeight
- `patients[].currentWeight` → ⚠️ **CALCULADO** (último WeightRecord.weight o Patient.initialWeight)
- `patients[].currentBMI` → ⚠️ **CALCULADO** (según notas del endpoint: "calculado en backend")
- `patients[].todayCalorieBalance` → ⚠️ **CALCULADO** (CalorieEntry.calories - PhysicalActivity.estimatedCalories del día)
- `patients[].lastActivityDate` → ⚠️ **CALCULADO** (última PhysicalActivity.date)

**Relaciones necesarias:** ✅ Nutritionist → Patient (1:N) vía Patient.nutritionistId

**Nota:** Los campos calculados están documentados correctamente. `currentBMI` se calcula en backend únicamente para este endpoint agregado (decisión técnica confirmada del MVP).

**Veredicto:** ✅ OK - Campos calculados documentados correctamente

---

### 15. GET `/api/v1/patients/:patientId`

**Request Body:** Ninguno

**Response Body:**
- `patient` → ✅ Todos los campos de Patient existen
- `weightRecords[]` → ✅ Todos los campos de WeightRecord existen
- `calorieEntries[]` → ✅ Todos los campos de CalorieEntry existen
- `physicalActivities[]` → ✅ Todos los campos de PhysicalActivity existen
- `mealPhotos[]` → ✅ Todos los campos de MealPhoto existen
- `recommendations[]` → ✅ Todos los campos de Recommendation existen

**Relaciones necesarias:** ✅ Todas las relaciones Patient → * están definidas

**Veredicto:** ✅ OK

---

### 16. POST `/api/v1/patients/:patientId/recommendations`

**Request Body:**
- `title` → ✅ Recommendation.title
- `content` → ✅ Recommendation.content

**Response Body:**
- `id` → ✅ Recommendation.id
- `patientId` → ✅ Recommendation.patientId
- `date` → ✅ Recommendation.date (se establece automáticamente)
- `title` → ✅ Recommendation.title
- `content` → ✅ Recommendation.content
- `type` → ✅ Recommendation.type (siempre NUTRITIONIST)
- `read` → ✅ Recommendation.read (inicialmente false)

**Relaciones necesarias:** ✅ Patient → Recommendation (1:N)

**Veredicto:** ✅ OK

---

## Campos Implícitos o Derivados

### Campos que no están en el modelo pero son necesarios:

1. **JWT Token** (`token` en POST `/api/v1/auth/google`)
   - ✅ OK - Es un campo de sesión/autenticación, no del modelo de datos

2. **Mensajes de respuesta** (`message` en POST `/api/v1/auth/logout`)
   - ✅ OK - Son metadatos de la API, no del modelo

3. **Campos calculados en endpoint 9.1:**
   - `currentWeight` - ✅ OK - Derivado de WeightRecord
   - `currentBMI` - ⚠️ **INCONSISTENCIA** - Documentación dice "calculado en backend" pero notas generales dicen "calculado en frontend"
   - `todayCalorieBalance` - ✅ OK - Derivado de CalorieEntry y PhysicalActivity
   - `lastActivityDate` - ✅ OK - Derivado de PhysicalActivity

### Campos del modelo que no aparecen en responses (pero son técnicos):

- `User.createdAt`, `User.updatedAt` - ✅ OK - Campos técnicos, no se muestran en UI
- `Patient.createdAt`, `Patient.updatedAt` - ✅ OK - Campos técnicos
- `Nutritionist.createdAt`, `Nutritionist.updatedAt` - ✅ OK - Campos técnicos
- `WeightRecord.createdAt` - ✅ OK - Campo técnico
- `MealPhoto.createdAt` - ✅ OK - Campo técnico
- `PhysicalActivity.createdAt` - ✅ OK - Campo técnico
- `CalorieEntry.createdAt`, `CalorieEntry.updatedAt` - ✅ OK - Campos técnicos
- `Recommendation.createdAt` - ✅ OK - Campo técnico

**Nota:** Algunos endpoints mencionan `createdAt` en las notas de ordenamiento (recomendaciones), pero no lo incluyen en el response. Esto es consistente con que son campos técnicos.

---

## Inconsistencias Encontradas

### 1. ✅ Cálculo de BMI - Decisión Técnica Confirmada

**Ubicación:** Endpoint 9.1 (GET `/api/v1/nutritionists/me/patients`)

**Decisión técnica confirmada:**
- `currentBMI` se calcula en backend únicamente para el endpoint `GET /api/v1/nutritionists/me/patients`
- Es un campo derivado que no se persiste en base de datos
- No se expone en otros endpoints
- Frontend sigue calculando BMI para otros casos (dashboard paciente, etc.)

**Estado:** ✅ Resuelto - Documentación actualizada para reflejar decisión técnica del MVP

---

### 2. ✅ Campo `nutritionistCode` - Campo Derivado Informativo

**Ubicación:** Endpoints 1.1 (POST `/api/v1/auth/google`) y 1.2 (GET `/api/v1/auth/me`)

**Decisión técnica confirmada:**
- `nutritionistCode` se incluye en `patientData` como campo derivado/informativo
- No está en el modelo Patient, se obtiene de la relación Patient → Nutritionist
- Campo informativo solo para display en UI (pantalla de perfil)
- No debe usarse para lógica de negocio o validaciones
- Si `nutritionistId` es `null`, entonces `nutritionistCode` también será `null`

**Estado:** ✅ Resuelto - Campo documentado como derivado en revisión de compatibilidad

---

## Campos Faltantes en el Modelo

**Ninguno encontrado.** Todos los campos requeridos por los endpoints existen en el modelo de datos.

---

## Campos Redundantes

**Ninguno encontrado.** No hay campos en el modelo que no se usen en ningún endpoint (lo cual es correcto para un MVP mínimo).

---

## Relaciones Faltantes

**Ninguna encontrada.** Todas las relaciones necesarias están definidas en el modelo:
- ✅ User → Patient (1:1)
- ✅ User → Nutritionist (1:1)
- ✅ Patient → Nutritionist (N:1)
- ✅ Patient → WeightRecord (1:N)
- ✅ Patient → MealPhoto (1:N)
- ✅ Patient → PhysicalActivity (1:N)
- ✅ Patient → CalorieEntry (1:N)
- ✅ Patient → Recommendation (1:N)

---

## Resumen de Compatibilidad

### Endpoints Revisados: 16

| Estado | Cantidad | Porcentaje |
|--------|----------|------------|
| ✅ OK | 16 | 100% |
| ⚠️ Ajuste Menor | 0 | 0% |
| ❌ Bloqueante | 0 | 0% |

### Campos del Request: 100% Compatibles ✅

Todos los campos del request existen en el modelo o son implícitos (como `files` en multipart/form-data).

### Campos del Response: 100% Compatibles ✅

- 100% de campos existen directamente en el modelo o son calculados/derivados
- Campos calculados documentados correctamente según decisión técnica confirmada:
  - `currentBMI`: Calculado en backend solo para endpoint 9.1
  - `nutritionistCode`: Campo derivado/informativo obtenido de relación Patient → Nutritionist

### Relaciones Necesarias: 100% Definidas ✅

Todas las relaciones requeridas por los endpoints están correctamente definidas en el modelo.

---

## Nivel de Compatibilidad Modelo ↔ API

**100%** ✅

- **Campos del request:** 100% ✅
- **Campos del response:** 100% ✅
- **Relaciones:** 100% ✅

---

## Veredicto Final

### ✅ **LISTO**

**Razón:**
- El modelo de datos es 100% compatible con los contratos de API
- Todos los campos necesarios existen o son derivados/calculados correctamente
- Todas las relaciones están definidas
- Decisiones técnicas confirmadas y documentadas:
  - Cálculo de BMI en backend (solo endpoint 9.1)
  - Campo `nutritionistCode` como derivado/informativo (endpoints 1.1 y 1.2)

**Estado:** ✅ **LISTO PARA IMPLEMENTACIÓN**

---

## Conclusión

El modelo de datos es **suficiente y compatible** con todos los contratos de API definidos. Los endpoints son **100% implementables** con el modelo actual. Las decisiones técnicas sobre campos derivados (`currentBMI` y `nutritionistCode`) han sido confirmadas y documentadas correctamente.

**Estado:** ✅ **LISTO PARA IMPLEMENTACIÓN**

---

**Fecha de revisión:** 2024  
**Revisor:** Revisión técnica automatizada  
**Estado:** ✅ Compatible con ajustes menores documentales

