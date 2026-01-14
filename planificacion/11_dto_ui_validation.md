# Validación DTOs ↔ UI - NutriTrack MVP

**Comparación entre `10_dtos_schemas.md` y pantallas/flujos reales de la UI**

---

## Metodología

Para cada pantalla/flujo de la UI:
1. Identificar datos que la UI muestra o envía
2. Mapear con DTOs correspondientes
3. Detectar inconsistencias: faltantes, sobrantes, ambiguos, mal ubicados

---

## 1. Autenticación

### 1.1 Pantalla: `/auth/signin` → POST `/api/v1/auth/google`

**Datos que la UI envía:**
- `email` (de Google OAuth)
- `name` (opcional, de Google OAuth)

**DTO Request:**
- ✅ `email: string`
- ✅ `name?: string`

**DTO Response:**
- ✅ `token: string`
- ✅ `user.id: string`
- ✅ `user.email: string`
- ✅ `user.name?: string`
- ✅ `user.role: "PATIENT" | "NUTRITIONIST" | null`
- ✅ `user.patientData` o `user.nutritionistData` (según rol)

**Veredicto:** ✅ OK

---

### 1.2 Pantalla: Todas las protegidas → GET `/api/v1/auth/me`

**Datos que la UI necesita:**
- `currentUser.id`
- `currentUser.email`
- `currentUser.name`
- `currentUser.role`
- `currentUser.patientData` (si rol = PATIENT)
- `currentUser.nutritionistData` (si rol = NUTRITIONIST)

**DTO Response:**
- ✅ Todos los campos presentes
- ✅ Estructura correcta según rol

**Veredicto:** ✅ OK

---

### 1.3 Pantalla: Sidebar/Header → POST `/api/v1/auth/logout`

**Datos que la UI necesita:**
- Ninguno (solo confirmación)

**DTO Response:**
- ✅ `message: string`

**Veredicto:** ✅ OK

---

## 2. Onboarding

### 2.1 Pantalla: `/onboarding/seleccion-rol` → PATCH `/api/v1/users/me/role`

**Datos que la UI envía:**
- `role: "PATIENT" | "NUTRITIONIST"`

**DTO Request:**
- ✅ `role: "PATIENT" | "NUTRITIONIST"`

**DTO Response:**
- ✅ `id: string`
- ✅ `email: string`
- ✅ `role: "PATIENT" | "NUTRITIONIST"`
- ✅ `nutritionistData.code` (si role = NUTRITIONIST)

**Datos que la UI necesita después:**
- Si `role = NUTRITIONIST`: necesita `nutritionistData.code` para mostrar en `/onboarding/nutricionista`
- ✅ Presente en response

**Veredicto:** ✅ OK

---

### 2.2 Pantalla: `/onboarding/paciente?step=1` → POST `/api/v1/patients`

**Datos que la UI envía:**
- `name: string`
- `age: number`
- `gender: "MALE" | "FEMALE" | "OTHER"`
- `height: number`
- `initialWeight: number`

**DTO Request:**
- ✅ Todos los campos presentes y correctos

**DTO Response:**
- ✅ Todos los campos presentes
- ✅ `nutritionistId: string | null` (correcto, será null inicialmente)

**Veredicto:** ✅ OK

---

### 2.3 Pantalla: `/onboarding/paciente?step=2` → POST `/api/v1/patients/me/link-nutritionist`

**Datos que la UI envía:**
- `code: string` (formato NTR-XXXXXX)

**DTO Request:**
- ✅ `code: string`

**DTO Response:**
- ✅ Todos los campos de Patient presentes
- ✅ `nutritionistId: string` (ya no es null)

**Veredicto:** ✅ OK

---

### 2.4 Pantalla: `/onboarding/nutricionista` → GET `/api/v1/auth/me`

**Datos que la UI muestra:**
- `currentUser.nutritionistData.code` (para mostrar código único)

**DTO Response (GET /api/v1/auth/me):**
- ✅ `nutritionistData.code: string`

**Veredicto:** ✅ OK

---

## 3. Dashboard Paciente

### 3.1 Pantalla: `/dashboard` (PATIENT) → GET `/api/v1/patients/me/dashboard`

**Datos que la UI muestra:**

**Métricas del día:**
- Calorías ingeridas (del día actual) → ✅ `calorieEntries[]` (filtrar por fecha hoy)
- Calorías gastadas (del día actual) → ✅ `physicalActivities[]` (filtrar por fecha hoy)
- Balance calórico → ✅ Calculado en frontend de `calorieEntries` y `physicalActivities`
- IMC actual → ✅ Calculado en frontend de `weightRecords` (último) y `patient.height`

**Gráficos:**
- Evolución de peso → ✅ `weightRecords[]` (histórico completo)
- Balance calórico semanal → ✅ `calorieEntries[]` + `physicalActivities[]` (últimos 7 días)

**Recomendaciones recientes:**
- Últimas 3 recomendaciones → ✅ `recommendations[]` (primeras 3 del array ordenado)

**DTO Response:**
- ✅ `patient: { id, name, age, gender, height, initialWeight }`
- ✅ `weightRecords: Array<{ id, date, weight, height }>`
- ✅ `calorieEntries: Array<{ id, date, calories, source }>`
- ✅ `physicalActivities: Array<{ id, date, description, estimatedCalories }>`
- ✅ `recommendations: Array<{ id, date, title, content, type, read }>`

**Veredicto:** ✅ OK - Todos los datos necesarios están presentes

---

### 3.2 Pantalla: `/dashboard/perfil` → GET `/api/v1/auth/me`

**Datos que la UI muestra:**
- Nombres → ✅ `patientData.name`
- Email → ✅ `email`
- Edad → ✅ `patientData.age`
- Sexo → ✅ `patientData.gender`
- Talla → ✅ `patientData.height`
- Peso inicial → ✅ `patientData.initialWeight`
- Nutricionista vinculado → ✅ `patientData.nutritionistCode` (código del nutricionista)

**DTO Response (GET /api/v1/auth/me):**
- ✅ Todos los campos de `patientData` presentes
- ✅ `email` presente
- ✅ `patientData.nutritionistId: string | null`
- ✅ `patientData.nutritionistCode?: string | null` - Código del nutricionista vinculado (informativo)

**Análisis:**
- La UI muestra "Nutricionista: [Código]" usando `nutritionistCode`
- El DTO ahora proporciona tanto `nutritionistId` como `nutritionistCode`
- `nutritionistCode` es informativo y solo para display en UI

**Veredicto:** ✅ **OK** - Campo `nutritionistCode` agregado y ajuste aplicado

---

## 4. Registro de Datos

### 4.1 Pantalla: `/dashboard/registrar-datos` → POST `/api/v1/patients/me/weight-records`

**Datos que la UI envía:**
- `weight: number` (requerido)
- `height?: number` (opcional)
- `date?: string` (opcional, default: hoy)

**DTO Request:**
- ✅ `weight: number`
- ✅ `height?: number`
- ✅ `date?: string`

**DTO Response:**
- ✅ Todos los campos presentes

**Veredicto:** ✅ OK

---

### 4.2 Pantalla: `/dashboard/registrar-alimentacion` → POST `/api/v1/patients/me/physical-activities`

**Datos que la UI envía:**
- `description: string` (texto libre)
- `estimatedCalories: number` (calculado en frontend)
- `date?: string` (opcional, default: hoy)

**DTO Request:**
- ✅ `description: string`
- ✅ `estimatedCalories: number`
- ✅ `date?: string`

**DTO Response:**
- ✅ Todos los campos presentes

**Veredicto:** ✅ OK

---

### 4.3 Pantalla: `/dashboard/registrar-alimentacion` → POST `/api/v1/patients/me/meal-photos`

**Datos que la UI envía:**
- `files: File[]` (array de archivos)
- `date?: string` (opcional, default: hoy)

**DTO Request:**
- ✅ `multipart/form-data` con `files: File[]`
- ✅ `date?: string`

**DTO Response:**
- ✅ `photos: Array<{ id, patientId, date, url, filename }>`

**Veredicto:** ✅ OK

---

## 5. Recomendaciones

### 5.1 Pantalla: `/dashboard/recomendaciones` → GET `/api/v1/patients/me/recommendations`

**Datos que la UI muestra:**
- Lista completa de recomendaciones
- Filtros: "Todas", "Nutricionista", "IA"
- Badge de tipo (NUTRITIONIST o AI)
- Título
- Contenido
- Fecha (formato relativo: "Hace 2 días")
- Estado de lectura (leída/no leída)
- Botón "Marcar como leída" (si no está leída)

**DTO Response:**
- ✅ `recommendations: Array<{ id, patientId, date, title, content, type, read }>`
- ✅ Query param `type?: "ALL" | "NUTRITIONIST" | "AI"` para filtrado

**Veredicto:** ✅ OK

---

### 5.2 Pantalla: `/dashboard/recomendaciones` → PATCH `/api/v1/patients/me/recommendations/:recommendationId/read`

**Datos que la UI envía:**
- Ninguno (solo `recommendationId` en path)

**DTO Request:**
- ✅ Ninguno (correcto)

**DTO Response:**
- ✅ Recommendation completa con `read: true`

**Veredicto:** ✅ OK

---

## 6. Dashboard Nutricionista

### 6.1 Pantalla: `/dashboard` (NUTRITIONIST) → GET `/api/v1/nutritionists/me/patients`

**Datos que la UI muestra por paciente:**
- Nombre → ✅ `name`
- Edad, Sexo → ✅ `age`, `gender`
- IMC actual → ✅ `currentBMI` [CALCULATED]
- Peso actual → ✅ `currentWeight` [CALCULATED]
- Balance calórico del día → ✅ `todayCalorieBalance` [CALCULATED]
- Última actividad (fecha) → ✅ `lastActivityDate` [CALCULATED]

**DTO Response:**
- ✅ Todos los campos presentes
- ✅ Campos calculados marcados correctamente

**Veredicto:** ✅ OK

---

## 7. Detalle de Paciente (Nutricionista)

### 7.1 Pantalla: `/dashboard/paciente/[id]` → GET `/api/v1/patients/:patientId`

**Datos que la UI muestra:**

**Tab "Resumen":**
- Datos personales → ✅ `patient: { id, name, age, gender, height, initialWeight }`
- IMC actual → ✅ Calculado en frontend de `weightRecords` (último) y `height`
- Peso actual → ✅ Último `weightRecords.weight` o `initialWeight`
- Balance calórico hoy → ✅ Calculado de `calorieEntries` (hoy) y `physicalActivities` (hoy)
- Gráfico evolución peso → ✅ `weightRecords[]`
- Gráfico balance calórico → ✅ `calorieEntries[]` + `physicalActivities[]`

**Tab "Fotos de comidas":**
- Fotos agrupadas por fecha → ✅ `mealPhotos[]` (agrupar en frontend)
- Calorías ya ingresadas por fecha → ✅ `calorieEntries[]` (mostrar por fecha)

**Tab "Recomendaciones":**
- Lista de recomendaciones → ✅ `recommendations[]`

**DTO Response:**
- ✅ Todos los datos necesarios presentes

**Veredicto:** ✅ OK

---

### 7.2 Pantalla: `/dashboard/paciente/[id]` → PUT `/api/v1/patients/:patientId/calorie-entries`

**Datos que la UI envía:**
- `date: string` (fecha específica)
- `calories: number` (valor ingresado)

**DTO Request:**
- ✅ `date: string`
- ✅ `calories: number`

**DTO Response:**
- ✅ `id, patientId, date, calories, source`

**Veredicto:** ✅ OK

---

### 7.3 Pantalla: `/dashboard/paciente/[id]` → POST `/api/v1/patients/:patientId/recommendations`

**Datos que la UI envía:**
- `title: string`
- `content: string`

**DTO Request:**
- ✅ `title: string`
- ✅ `content: string`

**DTO Response:**
- ✅ `id, patientId, date, title, content, type, read`

**Veredicto:** ✅ OK

---

## Hallazgos

### Campos Faltantes

**Ninguno encontrado.** Todos los campos que la UI necesita están presentes en los DTOs.

#### ✅ **RESUELTO:** Información del Nutricionista en Perfil del Paciente

**Ubicación:** Pantalla `/dashboard/perfil` (Paciente)

**Problema original:**
- La UI necesita mostrar código del nutricionista vinculado
- El DTO `GET /api/v1/auth/me` solo proporcionaba `patientData.nutritionistId: string | null`

**Solución aplicada:**
- ✅ Campo `nutritionistCode?: string | null` agregado en `patientData` de:
  - `POST /api/v1/auth/google`
  - `GET /api/v1/auth/me`
- ✅ Campo es informativo, solo para display en UI
- ✅ No debe usarse para lógica de negocio o validaciones

**Estado:** ✅ **RESUELTO** - Ajuste aplicado y DTOs actualizados

---

### Campos Sobrantes

**Ninguno encontrado.** Todos los campos en los DTOs son utilizados por la UI o son necesarios para la lógica del backend.

---

### Campos Ambiguos o Mal Nombrados

**Ninguno encontrado.** Los nombres de campos son consistentes y claros.

---

### Campos que Deberían Ser Calculados

#### 1. ✅ Campos Calculados Correctamente Documentados

**Endpoint 9.1 (`GET /api/v1/nutritionists/me/patients`):**
- ✅ `currentWeight` [CALCULATED] - Correctamente marcado
- ✅ `currentBMI` [CALCULATED] - Correctamente marcado (backend)
- ✅ `todayCalorieBalance` [CALCULATED] - Correctamente marcado
- ✅ `lastActivityDate` [CALCULATED] - Correctamente marcado

**Otros endpoints:**
- ✅ BMI se calcula en frontend (dashboard paciente) - Correcto
- ✅ Balance calórico se calcula en frontend - Correcto

**Veredicto:** ✅ OK - Campos calculados correctamente identificados

---

## Análisis de Coherencia

### Nombres de Campos

**Consistencia:** ✅ 100%
- Nombres consistentes entre DTOs y modelo de datos
- Nombres descriptivos y claros
- Sin ambigüedades

### Tipos de Datos

**Consistencia:** ✅ 100%
- Tipos correctos según uso en UI
- Enums bien definidos
- Opcionalidad correcta

### Estructura de Responses

**Consistencia:** ✅ 100%
- Estructuras anidadas correctas
- Arrays bien definidos
- Objetos opcionales marcados correctamente

---

## Resumen de Validación

### Endpoints Validados: 16

| Estado | Cantidad | Porcentaje |
|--------|----------|------------|
| ✅ OK | 16 | 100% |
| ⚠️ Ajuste Menor | 0 | 0% |
| ❌ Bloqueante | 0 | 0% |

### Campos del Request: 100% Compatibles ✅

Todos los campos que la UI envía están presentes en los DTOs con tipos correctos.

### Campos del Response: 100% Compatibles ✅

- 100% de campos que la UI necesita están presentes
- ✅ Campo `nutritionistCode` agregado y ajuste aplicado

### Coherencia Semántica: 100% ✅

- Nombres consistentes
- Tipos correctos
- Estructuras lógicas

---

## Riesgos Identificados

### Riesgos Resueltos

**1. ✅ Información del Nutricionista en Perfil - RESUELTO**
- **Riesgo original:** UI no podía mostrar código del nutricionista vinculado
- **Solución aplicada:** Campo `nutritionistCode` agregado en DTOs
- **Estado:** ✅ Resuelto - Campo disponible para display en UI

---

## Recomendaciones Concretas

### ✅ 1. Ajuste Menor: Información del Nutricionista - APLICADO

**Problema:** Pantalla `/dashboard/perfil` necesita mostrar información del nutricionista vinculado.

**Solución aplicada:** Campo `nutritionistCode?: string | null` agregado en `patientData` de:
- `POST /api/v1/auth/google`
- `GET /api/v1/auth/me`

**Implementación:**
```typescript
patientData: {
  // ... campos existentes
  nutritionistId: string | null;
  nutritionistCode?: string | null; // [INFORMATIVO] Código del nutricionista vinculado, solo para display en UI
}
```

**Restricciones:**
- ❌ NO debe usarse para lógica de negocio
- ❌ NO debe usarse para validaciones
- ❌ NO debe usarse para vincular pacientes
- ✅ Solo para mostrar información al usuario en la UI

**Estado:** ✅ **APLICADO** - DTOs actualizados y congelados

---

## Veredicto Final

### ✅ **VALIDACIÓN COMPLETA - DTOs CONGELADOS**

**Razón:**
- ✅ 16 de 16 endpoints están completamente compatibles con la UI
- ✅ Todos los campos que la UI necesita están presentes en los DTOs
- ✅ Todos los aspectos (tipos, nombres, estructura) son correctos
- ✅ Ajuste menor aplicado: Campo `nutritionistCode` agregado

**Estado:** ✅ **DTOs CONGELADOS - LISTOS PARA IMPLEMENTACIÓN**

**Acción realizada:**
1. ✅ Decisión confirmada: Agregar `nutritionistCode` al response de `GET /api/v1/auth/me` y `POST /api/v1/auth/google`
2. ✅ DTO actualizado en `10_dtos_schemas.md`
3. ✅ Contratos de API actualizados en `08_api_contracts.md`
4. ✅ Decisión documentada con restricciones de uso
5. ✅ Validación completa: 100% compatible con UI

**Impacto en Implementación:** Mínimo - Solo requiere ajuste en backend para incluir código en la consulta.

---

## Conclusión

Los DTOs están **completamente completos y correctos** para soportar todas las pantallas de la UI. El ajuste menor ha sido **aplicado y documentado**.

**Estado Final:** ✅ **DTOs CONGELADOS** - Los DTOs están completamente compatibles con la UI (100%) y listos para implementación. No existen dependencias pendientes.

---

**Fecha de validación:** 2024  
**Fecha de ajuste aplicado:** 2024  
**Validador:** Revisión técnica automatizada  
**Estado:** ✅ **DTOs CONGELADOS** - Sin dependencias pendientes con la UI

