# Modelo de Datos NutriTrack - MVP

**Definición basada exclusivamente en la GUI implementada**

---

## Sección 1: Pantallas → Datos que Usan

### Autenticación y Onboarding

#### `/auth/signin` - Login con Google
**Datos que captura:**
- Email (de Google)
- Nombre (opcional, de Google)

**Datos que necesita:**
- Verificar si usuario existe
- Crear usuario nuevo si no existe

---

#### `/onboarding/seleccion-rol` - Selección de Rol
**Datos que captura:**
- Rol seleccionado: `PATIENT` o `NUTRITIONIST`

**Datos que necesita:**
- Guardar rol en usuario

---

#### `/onboarding/paciente` - Onboarding Paciente (2 pasos)

**Paso 1 - Datos Personales:**
**Datos que captura:**
- Nombres (texto)
- Edad (número)
- Sexo (MALE, FEMALE, OTHER)
- Talla (cm, número)
- Peso inicial (kg, número decimal)

**Paso 2 - Código Nutricionista:**
**Datos que captura:**
- Código único del nutricionista (formato: NTR-XXXXXX)

**Datos que necesita:**
- Validar que el código existe
- Vincular paciente con nutricionista

---

#### `/onboarding/nutricionista` - Onboarding Nutricionista
**Datos que muestra:**
- Código único generado (formato: NTR-XXXXXX)

**Datos que necesita:**
- Generar código único al crear nutricionista
- Guardar código en nutricionista

---

### Dashboard Paciente

#### `/dashboard` - Dashboard Principal
**Datos que muestra:**
- Calorías ingeridas (del día actual)
- Calorías gastadas (estimadas del día actual)
- Balance calórico (calculado: consumidas - gastadas)
- IMC actual (calculado: peso actual, talla)
- Gráfico: Evolución de peso (histórico)
- Gráfico: Balance calórico semanal (últimos 7 días)
- Recomendaciones recientes (últimas 3)

**Datos que necesita:**
- Entradas de calorías por fecha
- Actividades físicas por fecha (con calorías estimadas)
- Registros de peso históricos
- Recomendaciones del paciente

---

#### `/dashboard/registrar-datos` - Registrar Peso/Talla
**Datos que captura:**
- Peso (kg, número decimal)
- Talla (cm, número, opcional)
- Fecha (date)

**Datos que necesita:**
- Guardar registro de peso con fecha
- Opcionalmente actualizar talla si cambió

---

#### `/dashboard/registrar-alimentacion` - Subir Fotos y Actividad
**Datos que captura:**
- Fotos de comidas (múltiples archivos, por fecha)
- Descripción de actividad física (texto libre)

**Datos que necesita:**
- Guardar fotos asociadas a fecha y paciente
- Guardar descripción de actividad física
- Calcular calorías estimadas de la actividad (mock)

---

#### `/dashboard/recomendaciones` - Lista de Recomendaciones
**Datos que muestra:**
- Lista completa de recomendaciones
- Filtros: Todas, Nutricionista, IA
- Estado de lectura (leída/no leída)

**Datos que necesita:**
- Recomendaciones del paciente
- Tipo de recomendación (NUTRITIONIST o AI)
- Estado de lectura

**Datos que captura:**
- Marcar recomendación como leída

---

#### `/dashboard/perfil` - Perfil del Paciente
**Datos que muestra:**
- Nombres
- Email
- Edad
- Sexo
- Talla
- Peso inicial
- Nutricionista vinculado

**Datos que necesita:**
- Datos personales del paciente
- Email del usuario
- ID del nutricionista vinculado

---

### Dashboard Nutricionista

#### `/dashboard` - Lista de Pacientes
**Datos que muestra:**
- Lista de pacientes vinculados
- Por cada paciente:
  - Nombre
  - Edad, Sexo
  - IMC actual
  - Peso actual
  - Balance calórico del día
  - Última actividad (fecha)

**Datos que necesita:**
- Lista de pacientes vinculados al nutricionista
- Datos personales de cada paciente
- Último registro de peso
- Entrada de calorías del día actual
- Último registro de actividad

---

#### `/dashboard/paciente/[id]` - Vista Detalle Paciente

**Tab: Resumen**
**Datos que muestra:**
- Datos personales completos
- IMC actual
- Peso actual
- Balance calórico hoy
- Gráfico: Evolución de peso
- Gráfico: Balance calórico (últimos 14 días)

**Datos que necesita:**
- Datos personales del paciente
- Registros históricos de peso
- Entradas de calorías históricas
- Actividades físicas históricas

**Tab: Fotos de Comidas**
**Datos que muestra:**
- Fotos agrupadas por fecha (más recientes primero)
- Por cada fecha:
  - Fotos del día
  - Calorías estimadas (si ya fueron ingresadas)

**Datos que captura:**
- Calorías estimadas para una fecha específica

**Datos que necesita:**
- Fotos agrupadas por fecha
- Entradas de calorías por fecha

**Tab: Recomendaciones**
**Datos que muestra:**
- Lista de recomendaciones existentes (nutricionista e IA)
- Formulario para nueva recomendación

**Datos que captura:**
- Título de recomendación
- Contenido de recomendación
- Tipo: NUTRITIONIST (siempre, porque la escribe el nutricionista)

**Datos que necesita:**
- Recomendaciones del paciente

---

## Sección 2: Entidades y Campos

### 1. User (Usuario)
**Propósito:** Autenticación y rol básico

**Campos:**
- `id` (string, UUID) - Identificador único
- `email` (string, único) - Email de Google
- `role` (enum: PATIENT, NUTRITIONIST) - Rol del usuario
- `name` (string, opcional) - Nombre del usuario (de Google)
- `createdAt` (datetime) - Fecha de creación (campo técnico, no visible en UI)
- `updatedAt` (datetime) - Fecha de última actualización (campo técnico, no visible en UI)

**Notas:**
- Un usuario tiene un solo rol (no puede cambiar en MVP)
- El email viene de Google OAuth
- **Onboarding completo:** Se infiere de existencia de `Patient` (si role = PATIENT) o `Nutritionist` (si role = NUTRITIONIST), no hay flag explícito

---

### 2. Patient (Paciente)
**Propósito:** Datos personales del paciente

**Campos:**
- `id` (string, UUID) - Identificador único
- `userId` (string, FK → User.id, único) - Relación con User
- `name` (string) - Nombres completos
- `age` (integer) - Edad
- `gender` (enum: MALE, FEMALE, OTHER) - Sexo
- `height` (decimal) - Talla en cm
- `initialWeight` (decimal) - Peso inicial en kg
- `nutritionistId` (string, FK → Nutritionist.id, opcional) - Nutricionista vinculado
- `createdAt` (datetime) - Fecha de creación (campo técnico, no visible en UI)
- `updatedAt` (datetime) - Fecha de última actualización (campo técnico, no visible en UI)

**Notas:**
- Un paciente tiene un solo nutricionista (MVP)
- La vinculación es permanente en MVP (no existe cambio de nutricionista)
- **Onboarding completo:** Paciente completo si existe `Patient` y `nutritionistId` no es null

---

### 3. Nutritionist (Nutricionista)
**Propósito:** Datos del nutricionista y código único

**Campos:**
- `id` (string, UUID) - Identificador único
- `userId` (string, FK → User.id, único) - Relación con User
- `code` (string, único) - Código único (formato: NTR-XXXXXX)
- `createdAt` (datetime) - Fecha de creación (campo técnico, no visible en UI)
- `updatedAt` (datetime) - Fecha de última actualización (campo técnico, no visible en UI)

**Notas:**
- El código se genera automáticamente al crear el nutricionista
- Formato: NTR- seguido de 6 caracteres alfanuméricos
- **Onboarding completo:** Nutricionista completo si existe `Nutritionist` relacionado

---

### 4. WeightRecord (Registro de Peso)
**Propósito:** Histórico de peso del paciente

**Campos:**
- `id` (string, UUID) - Identificador único
- `patientId` (string, FK → Patient.id) - Paciente
- `date` (date) - Fecha del registro
- `weight` (decimal) - Peso en kg
- `height` (decimal, opcional) - Talla en cm (solo si cambió)
- `createdAt` (datetime) - Fecha de creación del registro

**Notas:**
- **Restricción de negocio:** Un paciente puede registrar solo un peso por día. Validación en backend previene múltiples registros para la misma fecha.
- La talla es opcional (solo se guarda si cambió)

---

### 5. MealPhoto (Foto de Comida)
**Propósito:** Fotos de comidas subidas por el paciente

**Campos:**
- `id` (string, UUID) - Identificador único
- `patientId` (string, FK → Patient.id) - Paciente
- `date` (date) - Fecha de la foto
- `url` (string) - Ruta/URL de la imagen
- `filename` (string) - Nombre del archivo original
- `createdAt` (datetime) - Fecha de subida

**Notas:**
- Múltiples fotos pueden pertenecer al mismo día
- Las fotos se almacenan localmente en `/public/uploads/comidas`

---

### 6. PhysicalActivity (Actividad Física)
**Propósito:** Descripción de actividad física y calorías estimadas

**Campos:**
- `id` (string, UUID) - Identificador único
- `patientId` (string, FK → Patient.id) - Paciente
- `date` (date) - Fecha de la actividad
- `description` (text) - Descripción textual de la actividad
- `estimatedCalories` (integer) - Calorías estimadas (calculadas por mock)
- `createdAt` (datetime) - Fecha de creación

**Notas:**
- Una actividad por día (en MVP)
- Las calorías se estiman automáticamente basándose en palabras clave

---

### 7. CalorieEntry (Entrada de Calorías)
**Propósito:** Calorías ingeridas por día

**Campos:**
- `id` (string, UUID) - Identificador único
- `patientId` (string, FK → Patient.id) - Paciente
- `date` (date) - Fecha
- `calories` (integer) - Calorías en kcal
- `source` (enum: NUTRITIONIST) - Origen de los datos (solo nutricionista en MVP)
- `createdAt` (datetime) - Fecha de creación (campo técnico, no visible en UI)
- `updatedAt` (datetime) - Fecha de última actualización (campo técnico, no visible en UI)

**Notas:**
- Una entrada por día (se puede actualizar)
- `NUTRITIONIST`: Ingresadas manualmente por el nutricionista
- Solo el nutricionista puede crear o modificar entradas de calorías
- Si existe entrada para una fecha: se actualiza `calories` y `updatedAt`, se mantiene `source` original
- Si no existe: se crea nueva entrada con `source = NUTRITIONIST`

---

### 8. Recommendation (Recomendación)
**Propósito:** Recomendaciones para el paciente

**Campos:**
- `id` (string, UUID) - Identificador único
- `patientId` (string, FK → Patient.id) - Paciente
- `date` (datetime, ISO completo) - Fecha y hora de creación (permite ordenamiento preciso)
- `title` (string) - Título de la recomendación
- `content` (text) - Contenido completo
- `type` (enum: NUTRITIONIST, AI) - Tipo de recomendación
- `read` (boolean) - Si el paciente la ha leído
- `createdAt` (datetime) - Fecha de creación (campo técnico, no visible en UI)

**Notas:**
- Las recomendaciones del nutricionista tienen prioridad sobre las de IA
- El paciente puede marcar como leída
- **Orden por defecto:** `date` descendente (más recientes primero), luego `createdAt` descendente, luego tipo (NUTRITIONIST antes que AI si misma fecha)

---

## Sección 3: Relaciones entre Entidades

### Relaciones Principales

```
User (1) ──< (1) Patient
User (1) ──< (1) Nutritionist
Patient (N) ──< (1) Nutritionist
Patient (1) ──< (N) WeightRecord
Patient (1) ──< (N) MealPhoto
Patient (1) ──< (N) PhysicalActivity
Patient (1) ──< (N) CalorieEntry
Patient (1) ──< (N) Recommendation
```

### Descripción Detallada de Relaciones

#### User → Patient (1:1)
- Un usuario con rol PATIENT tiene exactamente un registro Patient
- Relación obligatoria si role = PATIENT
- `Patient.userId` → `User.id` (único)

#### User → Nutritionist (1:1)
- Un usuario con rol NUTRITIONIST tiene exactamente un registro Nutritionist
- Relación obligatoria si role = NUTRITIONIST
- `Nutritionist.userId` → `User.id` (único)

#### Patient → Nutritionist (N:1)
- Un paciente tiene un solo nutricionista
- Un nutricionista puede tener múltiples pacientes
- `Patient.nutritionistId` → `Nutritionist.id` (opcional, pero requerido después del onboarding)
- La vinculación es permanente en MVP

#### Patient → WeightRecord (1:N)
- Un paciente tiene múltiples registros de peso
- Cada registro tiene una fecha
- Se permite un registro por día (restricción de negocio, no de BD)

#### Patient → MealPhoto (1:N)
- Un paciente puede subir múltiples fotos
- Múltiples fotos pueden pertenecer al mismo día
- Las fotos se agrupan por fecha para visualización

#### Patient → PhysicalActivity (1:N)
- Un paciente puede registrar múltiples actividades
- Una actividad por día (en MVP)
- Cada actividad tiene descripción y calorías estimadas

#### Patient → CalorieEntry (1:N)
- Un paciente tiene múltiples entradas de calorías (una por día)
- Se puede actualizar la entrada del día
- El origen es siempre NUTRITIONIST (ingresado manualmente por el nutricionista)

#### Patient → Recommendation (1:N)
- Un paciente puede recibir múltiples recomendaciones
- Las recomendaciones pueden ser del nutricionista o generadas por IA
- Cada recomendación tiene estado de lectura

---

## Resumen de Entidades

| Entidad | Propósito Principal | Campos Clave |
|---------|---------------------|--------------|
| **User** | Autenticación y rol | id, email, role |
| **Patient** | Datos personales paciente | id, userId, name, age, gender, height, initialWeight, nutritionistId |
| **Nutritionist** | Datos nutricionista y código | id, userId, code |
| **WeightRecord** | Histórico de peso | id, patientId, date, weight, height (opcional) |
| **MealPhoto** | Fotos de comidas | id, patientId, date, url, filename |
| **PhysicalActivity** | Actividad física diaria | id, patientId, date, description, estimatedCalories |
| **CalorieEntry** | Calorías ingeridas por día | id, patientId, date, calories, source |
| **Recommendation** | Recomendaciones al paciente | id, patientId, date, title, content, type, read |

---

## Restricciones y Validaciones

### Restricciones de Negocio (MVP)

1. **Un usuario = un rol**: Un User solo puede tener un rol (PATIENT o NUTRITIONIST), no ambos
2. **Un paciente = un nutricionista**: Un Patient solo puede estar vinculado a un Nutritionist
3. **Código único**: El código del nutricionista debe ser único y seguir formato NTR-XXXXXX
4. **Una actividad por día**: Un paciente puede registrar una actividad física por día
5. **Una entrada de calorías por día**: Se puede actualizar, pero hay una entrada por día
6. **Vinculación permanente**: Una vez vinculado, el paciente no puede cambiar de nutricionista (MVP)

### Validaciones de Datos

- Email: único, formato válido
- Edad: entre 1 y 120 años
- Talla: entre 50 y 250 cm
- Peso: entre 20 y 300 kg
- Código nutricionista: formato NTR-[A-Z0-9]{6}
- Fechas: no pueden ser futuras (para registros)

---

## Notas Finales

Este modelo de datos es **mínimo y suficiente** para soportar todas las pantallas implementadas en la GUI. No incluye:

- Campos que no se muestran en la UI
- Relaciones que no se usan
- Optimizaciones para escalabilidad
- Features futuras no implementadas

El modelo está diseñado para ser **simple, directo y funcional** para el MVP de demostración.

