# DTOs / Schemas - NutriTrack MVP

**Schemas de Request y Response para todos los endpoints del MVP**

**Fuente:** `08_api_contracts.md`  
**Estado:** ✅ Fuente de verdad para implementación

---

## Convenciones

- Tipos: `string`, `number`, `boolean`, `enum`, `array`, `object`
- Campos opcionales marcados con `?`
- Campos calculados/derivados marcados con nota `[CALCULATED]`
- UUIDs representados como `string`
- Fechas como `string` (ISO format)
- Enums en mayúsculas

---

## 1. Autenticación / Sesión

### 1.1 POST `/api/v1/auth/google`

**Request DTO:**
```typescript
{
  email: string;
  name?: string;
}
```

**Response DTO (200):**
```typescript
{
  token: string;
  user: {
    id: string;
    email: string;
    name?: string;
    role: "PATIENT" | "NUTRITIONIST" | null;
    patientData: {
      id: string;
      name: string;
      age: number;
      gender: "MALE" | "FEMALE" | "OTHER";
      height: number;
      initialWeight: number;
      nutritionistId: string | null;
      nutritionistCode?: string | null; // [INFORMATIVO] Código del nutricionista vinculado, solo para display en UI
    } | null;
    nutritionistData: {
      id: string;
      code: string;
    } | null;
  };
}
```

**Notas:**
- `role` puede ser `null` si usuario nuevo
- `patientData` y `nutritionistData` son `null` si no existen
- `nutritionistCode` en `patientData` es solo informativo para display en UI

---

### 1.2 GET `/api/v1/auth/me`

**Request DTO:**
Ninguno

**Response DTO (200) - Paciente:**
```typescript
{
  id: string;
  email: string;
  name?: string;
  role: "PATIENT";
  patientData: {
    id: string;
    name: string;
    age: number;
    gender: "MALE" | "FEMALE" | "OTHER";
    height: number;
    initialWeight: number;
    nutritionistId: string | null;
    nutritionistCode?: string | null; // [INFORMATIVO] Código del nutricionista vinculado, solo para display en UI
  };
  nutritionistData: null;
}
```

**Response DTO (200) - Nutricionista:**
```typescript
{
  id: string;
  email: string;
  name?: string;
  role: "NUTRITIONIST";
  patientData: null;
  nutritionistData: {
    id: string;
    code: string;
  };
}
```

**Notas:**
- `patientData` y `nutritionistData` son mutuamente excluyentes según `role`
- `nutritionistCode` en `patientData` es solo informativo para display en UI (pantalla de perfil)
- `nutritionistCode` no debe usarse para lógica de negocio o validaciones
- Si `nutritionistId` es `null`, entonces `nutritionistCode` también será `null`

---

### 1.3 POST `/api/v1/auth/logout`

**Request DTO:**
Ninguno

**Response DTO (200):**
```typescript
{
  message: string;
}
```

---

## 2. Onboarding

### 2.1 PATCH `/api/v1/users/me/role`

**Request DTO:**
```typescript
{
  role: "PATIENT" | "NUTRITIONIST";
}
```

**Response DTO (200) - Si role = PATIENT:**
```typescript
{
  id: string;
  email: string;
  role: "PATIENT";
  patientData: null;
  nutritionistData: null;
}
```

**Response DTO (200) - Si role = NUTRITIONIST:**
```typescript
{
  id: string;
  email: string;
  role: "NUTRITIONIST";
  patientData: null;
  nutritionistData: {
    id: string;
    code: string;
  };
}
```

**Notas:**
- Si `role = NUTRITIONIST`, `nutritionistData` se crea automáticamente con código generado

---

### 2.2 POST `/api/v1/patients`

**Request DTO:**
```typescript
{
  name: string;
  age: number;
  gender: "MALE" | "FEMALE" | "OTHER";
  height: number;
  initialWeight: number;
}
```

**Response DTO (201):**
```typescript
{
  id: string;
  userId: string;
  name: string;
  age: number;
  gender: "MALE" | "FEMALE" | "OTHER";
  height: number;
  initialWeight: number;
  nutritionistId: string | null;
}
```

**Notas:**
- `nutritionistId` es `null` inicialmente

---

### 2.3 POST `/api/v1/patients/me/link-nutritionist`

**Request DTO:**
```typescript
{
  code: string;
}
```

**Response DTO (200):**
```typescript
{
  id: string;
  userId: string;
  name: string;
  age: number;
  gender: "MALE" | "FEMALE" | "OTHER";
  height: number;
  initialWeight: number;
  nutritionistId: string;
}
```

**Notas:**
- `nutritionistId` ya no es `null` después de vincular

---

## 3. Dashboard Paciente

### 3.1 GET `/api/v1/patients/me/dashboard`

**Request DTO:**
Ninguno

**Response DTO (200):**
```typescript
{
  patient: {
    id: string;
    name: string;
    age: number;
    gender: "MALE" | "FEMALE" | "OTHER";
    height: number;
    initialWeight: number;
  };
  weightRecords: Array<{
    id: string;
    date: string;
    weight: number;
    height: number | null;
  }>;
  calorieEntries: Array<{
    id: string;
    date: string;
    calories: number;
    source: "NUTRITIONIST";
  }>;
  physicalActivities: Array<{
    id: string;
    date: string;
    description: string;
    estimatedCalories: number;
  }>;
  recommendations: Array<{
    id: string;
    date: string;
    title: string;
    content: string;
    type: "NUTRITIONIST" | "AI";
    read: boolean;
  }>;
}
```

**Notas:**
- `weightRecords` ordenados por fecha ascendente
- `recommendations` ordenadas por `date` descendente
- `date` en recommendations es ISO datetime completo

---

## 4. Registro de Peso

### 4.1 POST `/api/v1/patients/me/weight-records`

**Request DTO:**
```typescript
{
  weight: number;
  height?: number;
  date?: string;
}
```

**Response DTO (201):**
```typescript
{
  id: string;
  patientId: string;
  date: string;
  weight: number;
  height?: number;
}
```

**Notas:**
- `height` es opcional
- Si `date` no se proporciona, usar fecha actual del servidor

---

## 5. Registro de Actividad Física

### 5.1 POST `/api/v1/patients/me/physical-activities`

**Request DTO:**
```typescript
{
  description: string;
  estimatedCalories: number;
  date?: string;
}
```

**Response DTO (201):**
```typescript
{
  id: string;
  patientId: string;
  date: string;
  description: string;
  estimatedCalories: number;
}
```

**Notas:**
- `estimatedCalories` se calcula en frontend y se envía al backend
- Si `date` no se proporciona, usar fecha actual del servidor

---

## 6. Subida de Fotos de Comida

### 6.1 POST `/api/v1/patients/me/meal-photos`

**Request DTO:**
```
multipart/form-data:
- files: File[] (array de archivos de imagen)
- date?: string (opcional, default: hoy)
```

**Response DTO (201):**
```typescript
{
  photos: Array<{
    id: string;
    patientId: string;
    date: string;
    url: string;
    filename: string;
  }>;
}
```

**Notas:**
- Request es `multipart/form-data`, no JSON
- Múltiples fotos pueden subirse en una sola request
- Si `date` no se proporciona, usar fecha actual del servidor

---

## 7. Calorías Consumidas (Nutricionista)

### 7.1 PUT `/api/v1/patients/:patientId/calorie-entries`

**Request DTO:**
```typescript
{
  date: string;
  calories: number;
}
```

**Response DTO (200) - Si se actualiza:**
```typescript
{
  id: string;
  patientId: string;
  date: string;
  calories: number;
  source: "NUTRITIONIST";
}
```

**Response DTO (201) - Si se crea:**
```typescript
{
  id: string;
  patientId: string;
  date: string;
  calories: number;
  source: "NUTRITIONIST";
}
```

**Notas:**
- `patientId` viene del path parameter `:patientId`
- `source` siempre es `"NUTRITIONIST"`

---

## 8. Recomendaciones

### 8.1 GET `/api/v1/patients/me/recommendations`

**Request DTO:**
Ninguno

**Query Parameters:**
```typescript
{
  type?: "ALL" | "NUTRITIONIST" | "AI";
}
```

**Response DTO (200):**
```typescript
{
  recommendations: Array<{
    id: string;
    patientId: string;
    date: string;
    title: string;
    content: string;
    type: "NUTRITIONIST" | "AI";
    read: boolean;
  }>;
}
```

**Notas:**
- `date` es ISO datetime completo
- Ordenadas por `date` descendente
- Si `type` query param está presente, filtrar por tipo

---

### 8.2 PATCH `/api/v1/patients/me/recommendations/:recommendationId/read`

**Request DTO:**
Ninguno

**Response DTO (200):**
```typescript
{
  id: string;
  patientId: string;
  date: string;
  title: string;
  content: string;
  type: "NUTRITIONIST" | "AI";
  read: boolean;
}
```

**Notas:**
- `recommendationId` viene del path parameter `:recommendationId`
- `read` siempre es `true` en la response

---

## 9. Dashboard Nutricionista

### 9.1 GET `/api/v1/nutritionists/me/patients`

**Request DTO:**
Ninguno

**Response DTO (200):**
```typescript
{
  patients: Array<{
    id: string;
    name: string;
    age: number;
    gender: "MALE" | "FEMALE" | "OTHER";
    height: number;
    initialWeight: number;
    currentWeight: number; // [CALCULATED] último WeightRecord.weight o initialWeight
    currentBMI: number; // [CALCULATED] calculado en backend usando currentWeight y height
    todayCalorieBalance: number; // [CALCULATED] calorías consumidas - gastadas del día actual
    lastActivityDate: string | null; // [CALCULATED] fecha de última PhysicalActivity.date
  }>;
}
```

**Notas:**
- `currentWeight`: [CALCULATED] último registro de peso o `initialWeight` si no hay registros
- `currentBMI`: [CALCULATED] calculado en backend usando `currentWeight` y `height` (campo derivado, no persistido)
- `todayCalorieBalance`: [CALCULATED] balance calórico del día actual
- `lastActivityDate`: [CALCULATED] fecha de última actividad física registrada, puede ser `null`
- Retorna array vacío si no hay pacientes vinculados

---

## 10. Detalle de Paciente (Nutricionista)

### 10.1 GET `/api/v1/patients/:patientId`

**Request DTO:**
Ninguno

**Response DTO (200):**
```typescript
{
  patient: {
    id: string;
    name: string;
    age: number;
    gender: "MALE" | "FEMALE" | "OTHER";
    height: number;
    initialWeight: number;
  };
  weightRecords: Array<{
    id: string;
    date: string;
    weight: number;
    height: number | null;
  }>;
  calorieEntries: Array<{
    id: string;
    date: string;
    calories: number;
    source: "NUTRITIONIST";
  }>;
  physicalActivities: Array<{
    id: string;
    date: string;
    description: string;
    estimatedCalories: number;
  }>;
  mealPhotos: Array<{
    id: string;
    date: string;
    url: string;
    filename: string;
  }>;
  recommendations: Array<{
    id: string;
    date: string;
    title: string;
    content: string;
    type: "NUTRITIONIST" | "AI";
    read: boolean;
  }>;
}
```

**Notas:**
- `patientId` viene del path parameter `:patientId`
- `weightRecords` ordenados por fecha ascendente
- `mealPhotos` ordenadas por fecha descendente
- `recommendations` ordenadas por `date` descendente

---

### 10.2 POST `/api/v1/patients/:patientId/recommendations`

**Request DTO:**
```typescript
{
  title: string;
  content: string;
}
```

**Response DTO (201):**
```typescript
{
  id: string;
  patientId: string;
  date: string;
  title: string;
  content: string;
  type: "NUTRITIONIST";
  read: boolean;
}
```

**Notas:**
- `patientId` viene del path parameter `:patientId`
- `date` se establece automáticamente como datetime ISO completo (ahora)
- `type` siempre es `"NUTRITIONIST"`
- `read` inicialmente `false`

---

## Resumen de Tipos Comunes

### Enums

```typescript
type UserRole = "PATIENT" | "NUTRITIONIST" | null;
type Gender = "MALE" | "FEMALE" | "OTHER";
type RecommendationType = "NUTRITIONIST" | "AI";
type CalorieEntrySource = "NUTRITIONIST";
type RecommendationFilterType = "ALL" | "NUTRITIONIST" | "AI";
```

### Tipos de Fecha

- `date`: `string` (formato ISO date: "YYYY-MM-DD")
- `datetime`: `string` (formato ISO datetime: "YYYY-MM-DDTHH:mm:ssZ")

---

## Validaciones Implícitas

### Rangos de Valores

- `age`: 1-120
- `height`: 50-250 (cm)
- `weight`: 20-300 (kg)
- `initialWeight`: 20-300 (kg)
- `calories`: > 0
- `estimatedCalories`: > 0

### Formatos

- `email`: formato válido de email
- `code`: formato NTR-XXXXXX (6 caracteres alfanuméricos)
- `date`: no puede ser futura (para registros)

### Restricciones de Negocio

- Un registro de peso por día (validación backend)
- `estimatedCalories` debe ser > 0
- `description` no puede estar vacío (actividad física)

---

## Decisión Técnica: Campo `nutritionistCode`

**Decisión confirmada:** Se agregó el campo `nutritionistCode?: string | null` dentro de `patientData` en los responses de:
- `POST /api/v1/auth/google`
- `GET /api/v1/auth/me`

**Propósito:**
- Campo informativo para display en UI (pantalla `/dashboard/perfil`)
- Permite mostrar código del nutricionista vinculado sin consulta adicional

**Restricciones:**
- ❌ NO debe usarse para lógica de negocio
- ❌ NO debe usarse para validaciones
- ❌ NO debe usarse para vincular pacientes
- ✅ Solo para mostrar información al usuario en la UI

**Comportamiento:**
- Si `nutritionistId` es `null`, entonces `nutritionistCode` también será `null`
- Si `nutritionistId` existe, entonces `nutritionistCode` contendrá el código del nutricionista vinculado

---

**Estado:** ✅ **DTOs CONGELADOS** - Listos para implementación

**Fecha de congelación:** 2024  
**Última actualización:** Ajuste menor - Campo `nutritionistCode` agregado  
**Validación:** ✅ Completa contra UI - Sin dependencias pendientes

