# Modelo de Estado del Frontend - NutriTrack MVP

**Definición mínima basada exclusivamente en la GUI implementada**

---

## Convenciones

- **Tipo de dato**: `objeto`, `array`, `primitivo` (string, number, boolean)
- **Estado base**: Datos que vienen del backend y se almacenan en estado
- **Estado derivado**: Datos calculados/transformados a partir de estados base (NO se almacenan)
- **Estado UI**: Estados temporales de la interfaz (formularios, loading, filtros)

---

## 1. Estados Base (Almacenados)

### 1.1 `currentUser`
**Tipo:** `objeto | null`

**Estructura:**
```typescript
{
  id: string;
  email: string;
  role: "PATIENT" | "NUTRITIONIST" | null;
  name?: string;
  nutritionistCode?: string; // Solo si role = NUTRITIONIST
  patientData?: {
    name: string;
    age: number;
    gender: "MALE" | "FEMALE" | "OTHER";
    height: number;
    initialWeight: number;
    nutritionistId?: string;
  };
  nutritionistData?: {
    code: string;
  };
}
```

**Pantallas que lo usan:**
- Todas las pantallas protegidas (verificación de autenticación)
- `/dashboard` (paciente y nutricionista)
- `/dashboard/perfil`
- `/onboarding/paciente`
- `/onboarding/nutricionista`
- Header/Sidebar (mostrar nombre, código)

**Acciones que lo modifican:**
- Iniciar sesión con Google (crear/obtener usuario)
- Seleccionar rol (actualizar `role` y generar `nutritionistCode` si aplica)
- Completar onboarding paciente - paso 1 (crear `patientData`)
- Completar onboarding paciente - paso 2 (actualizar `patientData.nutritionistId`)
- Cerrar sesión (establecer a `null`)

**Notas:**
- Estado global compartido por toda la aplicación
- Se obtiene de la sesión/autenticación
- `null` cuando no hay usuario autenticado

---

### 1.2 `weightRecords`
**Tipo:** `array`

**Estructura:**
```typescript
Array<{
  id: string;
  patientId: string;
  date: string; // YYYY-MM-DD
  weight: number; // kg
  height?: number; // cm (opcional)
}>
```

**Pantallas que lo usan:**
- `/dashboard` (paciente) - Gráfico de evolución de peso
- `/dashboard/paciente/[id]` (nutricionista) - Tab "Resumen", gráfico de peso
- `/dashboard/registrar-datos` - Lista histórica (opcional, no implementado)

**Acciones que lo modifican:**
- Registrar peso y talla (agregar nuevo registro)

**Notas:**
- Se filtra por `patientId`
- Ordenado por fecha ascendente para gráficos
- Último registro se usa para calcular peso actual

---

### 1.3 `mealPhotos`
**Tipo:** `array`

**Estructura:**
```typescript
Array<{
  id: string;
  patientId: string;
  date: string; // YYYY-MM-DD o ISO datetime
  url: string; // Ruta de la imagen
  filename: string;
}>
```

**Pantallas que lo usan:**
- `/dashboard/paciente/[id]` (nutricionista) - Tab "Fotos de comidas"
- `/dashboard/registrar-alimentacion` - Vista previa antes de subir

**Acciones que lo modifican:**
- Subir fotos de comidas (agregar nuevas fotos)

**Notas:**
- Se filtra por `patientId`
- Se agrupa por fecha para visualización (derivado, no almacenado)
- Múltiples fotos pueden tener la misma fecha

---

### 1.4 `physicalActivities`
**Tipo:** `array`

**Estructura:**
```typescript
Array<{
  id: string;
  patientId: string;
  date: string; // YYYY-MM-DD
  description: string;
  estimatedCalories: number; // Calculado automáticamente
}>
```

**Pantallas que lo usan:**
- `/dashboard` (paciente) - Calorías gastadas del día, balance calórico
- `/dashboard/paciente/[id]` (nutricionista) - Tab "Resumen", balance calórico

**Acciones que lo modifican:**
- Registrar actividad física (agregar nueva actividad)

**Notas:**
- Se filtra por `patientId`
- `estimatedCalories` viene del backend (calculado allí)
- Se busca por fecha para obtener actividad del día actual

---

### 1.5 `calorieEntries`
**Tipo:** `array`

**Estructura:**
```typescript
Array<{
  id: string;
  patientId: string;
  date: string; // YYYY-MM-DD
  calories: number; // kcal
  source: "NUTRITIONIST" | "SYSTEM";
}>
```

**Pantallas que lo usan:**
- `/dashboard` (paciente) - Calorías ingeridas del día, balance calórico, gráfico semanal
- `/dashboard/paciente/[id]` (nutricionista) - Tab "Resumen" (balance), Tab "Fotos" (mostrar calorías por fecha), gráfico de balance

**Acciones que lo modifican:**
- Ingresar calorías estimadas (nutricionista) - crear o actualizar entrada
- Subir fotos (no modifica directamente, pero nutricionista puede agregar calorías después)

**Notas:**
- Se filtra por `patientId`
- Una entrada por día (se puede actualizar)
- Se busca por fecha para obtener entrada del día actual

---

### 1.6 `recommendations`
**Tipo:** `array`

**Estructura:**
```typescript
Array<{
  id: string;
  patientId: string;
  date: string; // ISO datetime
  title: string;
  content: string;
  type: "NUTRITIONIST" | "AI";
  read: boolean;
}>
```

**Pantallas que lo usan:**
- `/dashboard` (paciente) - Recomendaciones recientes (últimas 3)
- `/dashboard/recomendaciones` (paciente) - Lista completa con filtros
- `/dashboard/paciente/[id]` (nutricionista) - Tab "Recomendaciones"

**Acciones que lo modifican:**
- Crear recomendación (nutricionista) - agregar nueva recomendación
- Marcar recomendación como leída (paciente) - actualizar `read` a `true`

**Notas:**
- Se filtra por `patientId`
- Ordenado por fecha descendente (más recientes primero)
- Se puede filtrar por tipo (derivado, no almacenado)

---

### 1.7 `patients` (Solo para nutricionista)
**Tipo:** `array`

**Estructura:**
```typescript
Array<{
  id: string;
  email: string;
  role: "PATIENT";
  patientData: {
    name: string;
    age: number;
    gender: "MALE" | "FEMALE" | "OTHER";
    height: number;
    initialWeight: number;
    nutritionistId: string;
  };
}>
```

**Pantallas que lo usan:**
- `/dashboard` (nutricionista) - Lista de pacientes vinculados

**Acciones que lo modifican:**
- Vincular paciente (onboarding paciente) - indirectamente, al vincularse aparece en la lista
- Obtener lista de pacientes (consulta, no modifica)

**Notas:**
- Solo visible para nutricionistas
- Se filtra por `nutritionistId` del usuario actual
- Incluye datos básicos del paciente

---

## 2. Estados Derivados (NO Almacenados - Se Calculan)

### 2.1 `currentWeight`
**Tipo:** `number` (calculado)

**Cálculo:**
```typescript
weightRecords.length > 0 
  ? weightRecords[weightRecords.length - 1].weight 
  : currentUser.patientData.initialWeight
```

**Pantallas que lo usan:**
- `/dashboard` (paciente) - Métrica de peso actual (implícito en IMC)
- `/dashboard/paciente/[id]` (nutricionista) - Tab "Resumen", métrica de peso actual

**Fuentes:**
- `weightRecords` (último registro)
- `currentUser.patientData.initialWeight` (fallback)

**Notas:**
- NO se almacena, se calcula cuando se necesita
- Se usa para calcular IMC

---

### 2.2 `bmi`
**Tipo:** `number` (calculado)

**Cálculo:**
```typescript
calculateBMI(currentWeight, currentUser.patientData.height)
// BMI = weight (kg) / (height (m))²
```

**Pantallas que lo usan:**
- `/dashboard` (paciente) - Métrica de IMC actual
- `/dashboard/paciente/[id]` (nutricionista) - Tab "Resumen", métrica de IMC

**Fuentes:**
- `currentWeight` (derivado)
- `currentUser.patientData.height`

**Notas:**
- NO se almacena, se calcula cuando se necesita
- Se redondea a 1 decimal

---

### 2.3 `bmiStatus`
**Tipo:** `objeto` (calculado)

**Cálculo:**
```typescript
getBMIStatus(bmi)
// Retorna: { label: string, color: string }
```

**Pantallas que lo usan:**
- `/dashboard` (paciente) - Badge en métrica de IMC
- `/dashboard/paciente/[id]` (nutricionista) - Badge en métrica de IMC

**Fuentes:**
- `bmi` (derivado)

**Notas:**
- NO se almacena, se calcula cuando se necesita
- Basado en rangos estándar de IMC

---

### 2.4 `todayCaloriesConsumed`
**Tipo:** `number` (calculado)

**Cálculo:**
```typescript
const today = format(new Date(), "yyyy-MM-dd");
const entry = calorieEntries.find(e => e.date.startsWith(today));
return entry?.calories || 0;
```

**Pantallas que lo usan:**
- `/dashboard` (paciente) - Métrica de calorías ingeridas hoy

**Fuentes:**
- `calorieEntries` (filtrado por fecha de hoy)

**Notas:**
- NO se almacena, se calcula cuando se necesita
- Default: 0 si no hay entrada para hoy

---

### 2.5 `todayCaloriesBurned`
**Tipo:** `number` (calculado)

**Cálculo:**
```typescript
const today = format(new Date(), "yyyy-MM-dd");
const activity = physicalActivities.find(a => a.date.startsWith(today));
return activity?.estimatedCalories || 0;
```

**Pantallas que lo usan:**
- `/dashboard` (paciente) - Métrica de calorías gastadas hoy

**Fuentes:**
- `physicalActivities` (filtrado por fecha de hoy)

**Notas:**
- NO se almacena, se calcula cuando se necesita
- Default: 0 si no hay actividad para hoy

---

### 2.6 `todayCaloricBalance`
**Tipo:** `number` (calculado)

**Cálculo:**
```typescript
calculateCaloricBalance(todayCaloriesConsumed, todayCaloriesBurned)
// Balance = consumed - burned
```

**Pantallas que lo usan:**
- `/dashboard` (paciente) - Métrica de balance calórico del día
- `/dashboard/paciente/[id]` (nutricionista) - Tab "Resumen", balance del día

**Fuentes:**
- `todayCaloriesConsumed` (derivado)
- `todayCaloriesBurned` (derivado)

**Notas:**
- NO se almacena, se calcula cuando se necesita
- Puede ser positivo o negativo

---

### 2.7 `weightChartData`
**Tipo:** `array` (transformado)

**Cálculo:**
```typescript
weightRecords.map(r => ({
  date: r.date,
  weight: r.weight
}))
```

**Pantallas que lo usan:**
- `/dashboard` (paciente) - Gráfico de evolución de peso
- `/dashboard/paciente/[id]` (nutricionista) - Tab "Resumen", gráfico de peso

**Fuentes:**
- `weightRecords`

**Notas:**
- NO se almacena, se transforma cuando se necesita
- Formato específico para componente de gráfico (Recharts)

---

### 2.8 `calorieBalanceChartData`
**Tipo:** `array` (calculado y transformado)

**Cálculo:**
```typescript
// Para últimos 7 días (paciente) o 14 días (nutricionista)
for (let i = days - 1; i >= 0; i--) {
  const date = new Date();
  date.setDate(date.getDate() - i);
  const dateStr = format(date, "yyyy-MM-dd");
  const entry = calorieEntries.find(e => e.date.startsWith(dateStr));
  const activity = physicalActivities.find(a => a.date.startsWith(dateStr));
  const consumed = entry?.calories || 0;
  const burned = activity?.estimatedCalories || 0;
  result.push({
    date: dateStr,
    balance: consumed - burned
  });
}
```

**Pantallas que lo usan:**
- `/dashboard` (paciente) - Gráfico de balance calórico semanal (7 días)
- `/dashboard/paciente/[id]` (nutricionista) - Tab "Resumen", gráfico de balance (14 días)

**Fuentes:**
- `calorieEntries`
- `physicalActivities`

**Notas:**
- NO se almacena, se calcula cuando se necesita
- Formato específico para componente de gráfico (Recharts)
- Diferente rango según pantalla

---

### 2.9 `recentRecommendations`
**Tipo:** `array` (derivado)

**Cálculo:**
```typescript
recommendations.slice(0, 3)
```

**Pantallas que lo usan:**
- `/dashboard` (paciente) - Recomendaciones recientes (últimas 3)

**Fuentes:**
- `recommendations` (ya ordenado por fecha descendente)

**Notas:**
- NO se almacena, se filtra cuando se necesita
- Siempre las 3 más recientes

---

### 2.10 `photosByDate`
**Tipo:** `objeto` (agrupado)

**Cálculo:**
```typescript
mealPhotos.reduce((acc, photo) => {
  const date = photo.date.split("T")[0]; // YYYY-MM-DD
  if (!acc[date]) acc[date] = [];
  acc[date].push(photo);
  return acc;
}, {})
```

**Pantallas que lo usan:**
- `/dashboard/paciente/[id]` (nutricionista) - Tab "Fotos de comidas"

**Fuentes:**
- `mealPhotos`

**Notas:**
- NO se almacena, se agrupa cuando se necesita
- Clave: fecha (YYYY-MM-DD), valor: array de fotos

---

### 2.11 `filteredRecommendations`
**Tipo:** `array` (filtrado)

**Cálculo:**
```typescript
filter === "ALL" 
  ? recommendations
  : recommendations.filter(r => r.type === filter)
```

**Pantallas que lo usan:**
- `/dashboard/recomendaciones` (paciente) - Lista filtrada

**Fuentes:**
- `recommendations`
- `filter` (estado UI)

**Notas:**
- NO se almacena, se filtra cuando cambia el filtro
- Depende de estado UI temporal

---

## 3. Estados UI (Temporales - No Persisten)

### 3.1 `loading`
**Tipo:** `boolean` (múltiples instancias)

**Dónde se usa:**
- `useCurrentUser().loading`
- `useWeightRecords().loading`
- `useMealPhotos().loading`
- `usePhysicalActivities().loading`
- `useCalorieEntries().loading`
- `useRecommendations().loading`
- `usePatientsForNutritionist().loading`

**Propósito:**
- Indicar que se están cargando datos del backend
- Mostrar skeleton/spinner mientras carga

**Notas:**
- NO se almacena, se resetea cuando carga completa
- Cada hook tiene su propio estado de loading

---

### 3.2 `uploading` (Fotos)
**Tipo:** `boolean`

**Dónde se usa:**
- `/dashboard/registrar-alimentacion` - Estado durante subida de fotos

**Propósito:**
- Indicar que se están subiendo archivos
- Deshabilitar botón durante subida

**Notas:**
- NO se almacena, solo durante la operación
- Se resetea cuando completa o falla

---

### 3.3 `filter` (Recomendaciones)
**Tipo:** `"ALL" | "NUTRITIONIST" | "AI"`

**Dónde se usa:**
- `/dashboard/recomendaciones` - Filtro de tipo de recomendación

**Propósito:**
- Controlar qué recomendaciones se muestran
- Estado local del componente

**Notas:**
- NO se almacena, se resetea al cambiar de pantalla
- Default: "ALL"

---

### 3.4 `calorieInputs`
**Tipo:** `objeto` (Record<string, string>)

**Dónde se usa:**
- `/dashboard/paciente/[id]` - Tab "Fotos de comidas" - Inputs temporales de calorías por fecha

**Estructura:**
```typescript
{
  [date: string]: string // Valor del input (texto)
}
```

**Propósito:**
- Almacenar valores de inputs antes de guardar
- Permitir edición de calorías por fecha

**Notas:**
- NO se almacena, solo durante la sesión de edición
- Se limpia después de guardar

---

### 3.5 `files` (Fotos pendientes)
**Tipo:** `array` (File[])

**Dónde se usa:**
- `/dashboard/registrar-alimentacion` - Archivos seleccionados antes de subir

**Propósito:**
- Almacenar archivos seleccionados antes de subir
- Mostrar preview antes de confirmar

**Notas:**
- NO se almacena, solo durante la selección
- Se limpia después de subir

---

### 3.6 Estados de Formularios
**Tipo:** Múltiples (manejados por React Hook Form)

**Dónde se usan:**
- `/dashboard/registrar-datos` - Formulario de peso/talla
- `/dashboard/registrar-alimentacion` - Formulario de actividad física
- `/dashboard/paciente/[id]` - Formulario de recomendación
- `/onboarding/paciente` - Formularios de onboarding

**Propósito:**
- Manejar valores de inputs, errores, validación
- Estado local del formulario

**Notas:**
- NO se almacena, solo durante la edición
- Se resetea después de submit exitoso
- Gestionado por React Hook Form internamente

---

## 4. Resumen: Qué NO Almacenar

### Valores Calculados (NO almacenar)
- ✅ `currentWeight` - Se calcula de `weightRecords`
- ✅ `bmi` - Se calcula de `currentWeight` y `height`
- ✅ `bmiStatus` - Se calcula de `bmi`
- ✅ `todayCaloriesConsumed` - Se filtra de `calorieEntries`
- ✅ `todayCaloriesBurned` - Se filtra de `physicalActivities`
- ✅ `todayCaloricBalance` - Se calcula de consumidas y gastadas
- ✅ `weightChartData` - Se transforma de `weightRecords`
- ✅ `calorieBalanceChartData` - Se calcula de `calorieEntries` y `physicalActivities`
- ✅ `recentRecommendations` - Se filtra de `recommendations`
- ✅ `photosByDate` - Se agrupa de `mealPhotos`
- ✅ `filteredRecommendations` - Se filtra de `recommendations`

### Valores Temporales (NO almacenar)
- ✅ `loading` - Estados temporales de carga
- ✅ `uploading` - Estado durante subida
- ✅ `filter` - Filtros de UI
- ✅ `calorieInputs` - Inputs temporales antes de guardar
- ✅ `files` - Archivos seleccionados antes de subir
- ✅ Estados de formularios - Valores antes de submit

---

## 5. Flujo de Datos

### Carga Inicial
1. Usuario autenticado → `currentUser` se carga
2. Si es paciente → se cargan `weightRecords`, `calorieEntries`, `physicalActivities`, `recommendations`, `mealPhotos`
3. Si es nutricionista → se cargan `patients` (que incluyen sus datos básicos)

### Modificaciones
1. Usuario realiza acción (ej: registrar peso)
2. Se actualiza estado base correspondiente (ej: `weightRecords`)
3. Estados derivados se recalculan automáticamente en el render (ej: `currentWeight`, `bmi`)
4. UI se actualiza con nuevos valores

### Estados Derivados
- Se calculan en el render del componente
- NO se almacenan en estado
- Se recalculan cada vez que cambian los estados base de los que dependen

---

## 6. Estructura de Estado Recomendada

### Estado Global (Context/Store)
```typescript
{
  auth: {
    currentUser: User | null;
    loading: boolean;
  }
}
```

### Estado por Pantalla/Componente
```typescript
// Dashboard Paciente
{
  weightRecords: WeightRecord[];
  calorieEntries: CalorieEntry[];
  physicalActivities: PhysicalActivity[];
  recommendations: Recommendation[];
  loading: {
    weightRecords: boolean;
    calorieEntries: boolean;
    physicalActivities: boolean;
    recommendations: boolean;
  }
}

// Dashboard Nutricionista
{
  patients: User[];
  loading: boolean;
}

// Detalle Paciente (Nutricionista)
{
  patient: User | null;
  weightRecords: WeightRecord[];
  calorieEntries: CalorieEntry[];
  mealPhotos: MealPhoto[];
  recommendations: Recommendation[];
  calorieInputs: Record<string, string>; // UI temporal
  loading: {
    weightRecords: boolean;
    calorieEntries: boolean;
    mealPhotos: boolean;
    recommendations: boolean;
  }
}
```

---

## Notas Finales

Este modelo de estado es **mínimo y suficiente** para que la UI funcione correctamente. Solo incluye:

- Estados base necesarios para mostrar datos
- Estados UI temporales necesarios para la interacción
- NO incluye estados derivados (se calculan)
- NO incluye optimizaciones ni cache
- NO incluye estados "por si acaso"

El principio clave: **Si se puede calcular, NO se almacena**.

