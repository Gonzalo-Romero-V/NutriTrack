# Flujos de Usuario - NutriTrack MVP

**Definición completa basada exclusivamente en la GUI implementada**

---

## Convenciones

- **Punto de entrada**: Dónde comienza el flujo
- **Pasos**: Acciones numeradas en orden secuencial
- **Pantalla**: Ruta de la pantalla involucrada
- **Estado leído**: Qué estados base se consultan
- **Estado modificado**: Qué estados base se actualizan
- **Resultado final**: Estado final del flujo

---

## 1. Flujo de Autenticación Inicial

### 1.1 Primer Acceso (Usuario Nuevo)

**Punto de entrada:** Landing page (`/`) → Click en "Comenzar ahora"

**Pasos:**

1. **Usuario accede a login**
   - Pantalla: `/auth/signin`
   - Acción: Click en botón "Continuar con Google"
   - Estado leído: Ninguno (pantalla pública)
   - Estado modificado: Ninguno

2. **Autenticación con Google**
   - Pantalla: `/auth/signin` (redirección a Google y callback)
   - Acción: Autenticación OAuth con Google
   - Estado leído: Verificar si usuario existe por email
   - Estado modificado: 
     - Si no existe: Crear nuevo `User` con `email`, `name` (opcional), `role = null`
     - Si existe: Obtener `User` existente
   - Estado UI: `loading = true` durante autenticación

3. **Redirección según estado**
   - Pantalla: Redirección automática
   - Acción: Evaluar estado del usuario
   - Estado leído: `currentUser.role` y datos relacionados
   - Estado modificado: Ninguno
   - Lógica:
     - Si `role = null` → Redirigir a `/onboarding/seleccion-rol`
     - Si `role = PATIENT` y onboarding completo (existe `Patient` y `nutritionistId` no es null) → Redirigir a `/dashboard`
     - Si `role = NUTRITIONIST` y onboarding completo (existe `Nutritionist`) → Redirigir a `/dashboard`
     - Si tiene rol pero onboarding incompleto → Redirigir a `/onboarding/[rol]`

**Resultado final:**
- Usuario autenticado con `currentUser` establecido
- Redirección a selección de rol (si es nuevo) o dashboard (si ya tiene rol)

---

### 1.2 Acceso de Usuario Existente

**Punto de entrada:** Cualquier pantalla protegida sin sesión activa

**Pasos:**

1. **Middleware detecta falta de autenticación**
   - Pantalla: Cualquiera protegida
   - Acción: Redirección automática
   - Estado leído: Sesión/autenticación
   - Estado modificado: Ninguno

2. **Redirección a login**
   - Pantalla: `/auth/signin`
   - Acción: Usuario debe iniciar sesión nuevamente
   - Estado leído: Ninguno
   - Estado modificado: Ninguno

3. **Autenticación y redirección**
   - Similar al flujo 1.1, paso 2 y 3

**Resultado final:**
- Usuario autenticado y redirigido según su estado

---

## 2. Flujo de Onboarding Paciente

**Punto de entrada:** Usuario nuevo después de autenticación (`role = null`)

**Pasos:**

1. **Selección de rol**
   - Pantalla: `/onboarding/seleccion-rol`
   - Acción: Click en card "Soy Paciente"
   - Estado leído: `currentUser`
   - Estado modificado: 
     - Actualizar `currentUser.role = "PATIENT"`
   - Redirección: `/onboarding/paciente?step=1`

2. **Paso 1: Datos personales**
   - Pantalla: `/onboarding/paciente?step=1`
   - Acción: Completar formulario y click en "Siguiente"
   - Datos capturados:
     - `name` (string)
     - `age` (number)
     - `gender` (MALE | FEMALE | OTHER)
     - `height` (number, cm)
     - `initialWeight` (number, kg)
   - Estado leído: `currentUser`
   - Estado modificado:
     - Crear `Patient` vinculado a `User`
     - Actualizar `currentUser.patientData` con datos ingresados
   - Redirección: `/onboarding/paciente?step=2`

3. **Paso 2: Vincular nutricionista**
   - Pantalla: `/onboarding/paciente?step=2`
   - Acción: Ingresar código y click en "Vincular y continuar"
   - Datos capturados:
     - `nutritionistCode` (string, formato NTR-XXXXXX)
   - Estado leído:
     - `currentUser.patientData`
     - Validar código en `Nutritionist` (buscar por código)
   - Estado modificado:
     - Actualizar `currentUser.patientData.nutritionistId` con ID del nutricionista encontrado
   - Validación: 
     - Se realiza solo al enviar el formulario (no en tiempo real)
     - Si código no existe → mostrar error "Código no encontrado. Verifica el código e intenta nuevamente.", no avanzar
     - No hay límite de intentos
   - Redirección: `/dashboard` (después de completar onboarding)

4. **Completar onboarding**
   - Pantalla: Redirección automática
   - Acción: Onboarding se considera completo automáticamente
   - Estado leído: `currentUser.patientData` (verificar que `nutritionistId` no es null)
   - Estado modificado: Ninguno (onboarding completo se infiere de datos existentes)

**Resultado final:**
- Usuario con rol PATIENT
- `Patient` creado con datos personales
- Paciente vinculado a nutricionista
- Redirección a dashboard paciente

---

## 3. Flujo de Onboarding Nutricionista

**Punto de entrada:** Usuario nuevo después de autenticación (`role = null`)

**Pasos:**

1. **Selección de rol**
   - Pantalla: `/onboarding/seleccion-rol`
   - Acción: Click en card "Soy Nutricionista"
   - Estado leído: `currentUser`
   - Estado modificado:
     - Actualizar `currentUser.role = "NUTRITIONIST"`
     - Generar código único automáticamente (formato NTR-XXXXXX)
     - Crear `Nutritionist` vinculado a `User`
     - Actualizar `currentUser.nutritionistCode` y `currentUser.nutritionistData`
   - Redirección: `/onboarding/nutricionista`

2. **Visualización de código único**
   - Pantalla: `/onboarding/nutricionista`
   - Acción: Visualizar código y opcionalmente copiarlo
   - Estado leído:
     - `currentUser.nutritionistCode`
   - Estado modificado: Ninguno
   - Acciones disponibles:
     - Copiar código al portapapeles
     - Click en "Continuar al Dashboard"

3. **Completar onboarding**
   - Pantalla: `/onboarding/nutricionista`
   - Acción: Click en "Continuar al Dashboard"
   - Estado leído: `currentUser` (verificar que existe `Nutritionist` relacionado)
   - Estado modificado: Ninguno (onboarding completo se infiere de existencia de `Nutritionist`)
   - Redirección: `/dashboard`

**Resultado final:**
- Usuario con rol NUTRITIONIST
- `Nutritionist` creado con código único
- Código disponible para compartir con pacientes
- Redirección a dashboard nutricionista

---

## 4. Flujo de Registro de Peso y Talla (Paciente)

**Punto de entrada:** Dashboard paciente → Click en "Registrar datos" (sidebar)

**Pasos:**

1. **Navegación a pantalla de registro**
   - Pantalla: `/dashboard` → `/dashboard/registrar-datos`
   - Acción: Click en navegación sidebar
   - Estado leído: `currentUser` (para obtener `patientId`)
   - Estado modificado: Ninguno

2. **Completar formulario**
   - Pantalla: `/dashboard/registrar-datos`
   - Acción: Ingresar datos y click en "Guardar"
   - Datos capturados:
     - `weight` (number, kg) - Requerido
     - `height` (number, cm) - Opcional
     - `date` (date) - Default: hoy, puede ser pasado
   - Estado leído:
     - `currentUser.patientData` (para validar paciente)
   - Estado modificado: Ninguno (aún)

3. **Guardar registro**
   - Pantalla: `/dashboard/registrar-datos`
   - Acción: Submit del formulario
   - Estado leído: `currentUser.id` (como `patientId`)
   - Estado modificado:
     - Agregar nuevo registro a `weightRecords`
     - Nuevo `WeightRecord` con `id`, `patientId`, `date`, `weight`, `height` (opcional)
   - Feedback: Toast "Datos guardados correctamente"
   - Redirección: `/dashboard` (después de 1 segundo)

**Resultado final:**
- Nuevo registro agregado a `weightRecords`
- Dashboard actualizado con nuevo peso (si es el más reciente)
- Gráfico de evolución de peso actualizado

---

## 5. Flujo de Registro de Alimentación (Paciente)

**Punto de entrada:** Dashboard paciente → Click en "Registrar alimentación" (sidebar)

**Pasos:**

1. **Navegación a pantalla de registro**
   - Pantalla: `/dashboard` → `/dashboard/registrar-alimentacion`
   - Acción: Click en navegación sidebar
   - Estado leído: `currentUser` (para obtener `patientId`)
   - Estado modificado: Ninguno

2. **Subir fotos de comidas (opcional)**
   - Pantalla: `/dashboard/registrar-alimentacion`
   - Acción: Seleccionar archivos y click en "Subir X fotos"
   - Datos capturados:
     - `files` (array de File objects)
   - Estado UI: `files` (temporal), `uploading = true`
   - Estado leído: `currentUser.id` (como `patientId`)
   - Estado modificado:
     - Agregar nuevas fotos a `mealPhotos`
     - Cada foto con `id`, `patientId`, `date` (hoy), `url`, `filename`
   - Estado UI: `uploading = false` después de completar
   - Feedback: Toast "X fotos subidas correctamente"

3. **Registrar actividad física (opcional)**
   - Pantalla: `/dashboard/registrar-alimentacion`
   - Acción: Ingresar descripción y click en "Guardar actividad"
   - Datos capturados:
     - `description` (string) - Texto libre
   - Estado leído: `currentUser.id` (como `patientId`)
   - Estado modificado:
     - Calcular `estimatedCalories` en frontend (mock determinístico basado en palabras clave)
     - Agregar nueva actividad a `physicalActivities`
     - Nueva `PhysicalActivity` con `id`, `patientId`, `date` (hoy), `description`, `estimatedCalories` (calculado en frontend, enviado al backend)
   - Feedback: Toast "Actividad guardada. Calorías estimadas: X kcal"

**Resultado final:**
- Fotos agregadas a `mealPhotos` (si se subieron)
- Actividad agregada a `physicalActivities` (si se registró)
- Dashboard actualizado con nuevas métricas del día
- Nutricionista puede ver fotos en detalle del paciente

**Notas:**
- Los pasos 2 y 3 son independientes (se puede hacer uno, ambos o ninguno)
- No hay redirección automática, usuario permanece en la pantalla

---

## 6. Flujo de Visualización de Dashboard (Paciente)

**Punto de entrada:** Cualquier pantalla → Navegación a dashboard o después de login/onboarding

**Pasos:**

1. **Carga de datos**
   - Pantalla: `/dashboard` (rol PATIENT)
   - Acción: Carga automática al montar componente
   - Estado leído:
     - `currentUser` (para obtener `patientId` y `patientData`)
     - `weightRecords` (histórico completo)
     - `calorieEntries` (todas las entradas)
     - `physicalActivities` (todas las actividades)
     - `recommendations` (todas las recomendaciones)
   - Estado modificado: Ninguno
   - Estado UI: `loading = true` durante carga inicial

2. **Cálculo de métricas del día**
   - Pantalla: `/dashboard` (rol PATIENT)
   - Acción: Cálculo automático en render
   - Estado leído:
     - `calorieEntries` (filtrar por fecha de hoy) → `todayCaloriesConsumed`
     - `physicalActivities` (filtrar por fecha de hoy) → `todayCaloriesBurned`
     - `weightRecords` (último registro) → `currentWeight`
     - `currentUser.patientData.height` → para calcular BMI
   - Estado derivado calculado:
     - `todayCaloricBalance` = `todayCaloriesConsumed` - `todayCaloriesBurned`
     - `bmi` = calcularBMI(`currentWeight`, `height`)
     - `bmiStatus` = getBMIStatus(`bmi`)
   - Estado modificado: Ninguno

3. **Preparación de datos para gráficos**
   - Pantalla: `/dashboard` (rol PATIENT)
   - Acción: Transformación automática en render
   - Estado leído:
     - `weightRecords` → `weightChartData` (transformado)
     - `calorieEntries` + `physicalActivities` → `calorieBalanceChartData` (últimos 7 días, calculado)
   - Estado modificado: Ninguno

4. **Filtrado de recomendaciones recientes**
   - Pantalla: `/dashboard` (rol PATIENT)
   - Acción: Filtrado automático en render
   - Estado leído:
     - `recommendations` → `recentRecommendations` (primeras 3)
   - Estado modificado: Ninguno

5. **Visualización**
   - Pantalla: `/dashboard` (rol PATIENT)
   - Acción: Render de componentes
   - Estado UI: `loading = false`
   - Componentes mostrados:
     - 4 métricas (calorías consumidas, gastadas, balance, IMC)
     - 2 gráficos (evolución peso, balance calórico semanal)
     - 3 recomendaciones recientes

**Resultado final:**
- Dashboard completo con todas las métricas y gráficos
- Datos actualizados según últimos registros
- Acceso rápido a recomendaciones recientes

---

## 7. Flujo de Ver Recomendaciones (Paciente)

**Punto de entrada:** Dashboard paciente → Click en "Recomendaciones" (sidebar) o "Ver todas" (dashboard)

**Pasos:**

1. **Navegación a pantalla de recomendaciones**
   - Pantalla: `/dashboard` → `/dashboard/recomendaciones`
   - Acción: Click en navegación sidebar o link
   - Estado leído: `currentUser` (para obtener `patientId`)
   - Estado modificado: Ninguno

2. **Carga de recomendaciones**
   - Pantalla: `/dashboard/recomendaciones`
   - Acción: Carga automática al montar componente
   - Estado leído:
     - `recommendations` (todas, ordenadas por fecha descendente)
   - Estado modificado: Ninguno
   - Estado UI: `loading = true` durante carga inicial

3. **Aplicar filtro (opcional)**
   - Pantalla: `/dashboard/recomendaciones`
   - Acción: Click en botones de filtro (Todas, Nutricionista, IA)
   - Estado UI: `filter` cambia a "ALL" | "NUTRITIONIST" | "AI"
   - Estado leído: `recommendations`
   - Estado derivado calculado:
     - `filteredRecommendations` = filtrar por `filter`
   - Estado modificado: Ninguno

4. **Marcar como leída (opcional)**
   - Pantalla: `/dashboard/recomendaciones`
   - Acción: Click en botón "Marcar como leída" en una recomendación
   - Estado leído: `currentUser.id` (como `patientId`), `recommendationId`
   - Estado modificado:
     - Actualizar `recommendations[].read = true` para la recomendación específica
   - Feedback: Visual (badge cambia, botón desaparece)

**Resultado final:**
- Lista completa de recomendaciones visible
- Filtrado opcional por tipo
- Estado de lectura actualizado

---

## 8. Flujo de Ver Perfil (Paciente)

**Punto de entrada:** Dashboard paciente → Click en "Perfil" (sidebar)

**Pasos:**

1. **Navegación a perfil**
   - Pantalla: `/dashboard` → `/dashboard/perfil`
   - Acción: Click en navegación sidebar
   - Estado leído: `currentUser` (para obtener datos)
   - Estado modificado: Ninguno

2. **Visualización de datos**
   - Pantalla: `/dashboard/perfil`
   - Acción: Render de datos
   - Estado leído:
     - `currentUser.patientData` (name, age, gender, height, initialWeight, nutritionistId)
     - `currentUser.email`
   - Estado modificado: Ninguno

**Resultado final:**
- Perfil completo visible (solo lectura)
- No hay acciones de edición disponibles

---

## 9. Flujo de Ver Lista de Pacientes (Nutricionista)

**Punto de entrada:** Dashboard nutricionista (después de login/onboarding)

**Pasos:**

1. **Carga de lista de pacientes**
   - Pantalla: `/dashboard` (rol NUTRITIONIST)
   - Acción: Carga automática al montar componente
   - Estado leído:
     - `currentUser.id` (como `nutritionistId`)
     - `patients` (filtrar por `nutritionistId`)
   - Estado modificado: Ninguno
   - Estado UI: `loading = true` durante carga inicial

2. **Cálculo de métricas por paciente**
   - Pantalla: `/dashboard` (rol NUTRITIONIST)
   - Acción: Cálculo automático para cada paciente
   - Estado leído (por cada paciente):
     - `weightRecords` (último registro) → `currentWeight`
     - `calorieEntries` (entrada del día actual) → `todayCalorieBalance`
     - `physicalActivities` (última actividad) → `lastActivityDate`
     - `patientData.height` → para calcular `currentBMI` (backend)
   - Estado derivado calculado:
     - `currentBMI` = calculado en backend usando `currentWeight` y `height` (no se calcula en frontend para este endpoint)
   - Estado modificado: Ninguno

3. **Visualización**
   - Pantalla: `/dashboard` (rol NUTRITIONIST)
   - Acción: Render de cards de pacientes
   - Estado UI: `loading = false`
   - Componentes mostrados:
     - Cards con datos básicos y métricas actuales de cada paciente
     - Link a detalle de cada paciente

**Resultado final:**
- Lista de pacientes vinculados visible
- Métricas actuales por paciente
- Acceso a detalle de cada paciente

---

## 10. Flujo de Ver Detalle de Paciente (Nutricionista)

**Punto de entrada:** Dashboard nutricionista → Click en card de paciente

**Pasos:**

1. **Navegación a detalle**
   - Pantalla: `/dashboard` → `/dashboard/paciente/[id]`
   - Acción: Click en card de paciente
   - Estado leído: `patientId` (de URL params)
   - Estado modificado: Ninguno

2. **Carga de datos del paciente**
   - Pantalla: `/dashboard/paciente/[id]`
   - Acción: Carga automática al montar componente
   - Estado leído:
     - `patient` (obtener por `id`)
     - `weightRecords` (histórico completo del paciente)
     - `calorieEntries` (todas las entradas del paciente)
     - `mealPhotos` (todas las fotos del paciente)
     - `recommendations` (todas las recomendaciones del paciente)
   - Estado modificado: Ninguno
   - Estado UI: `loading = true` durante carga inicial

3. **Visualización de Tab "Resumen"**
   - Pantalla: `/dashboard/paciente/[id]` - Tab "Resumen"
   - Acción: Render de datos (tab por defecto)
   - Estado leído:
     - `patient.patientData` (datos personales)
     - `weightRecords` → `weightChartData` (transformado)
     - `calorieEntries` + `physicalActivities` → `calorieBalanceChartData` (últimos 14 días)
     - Último `weightRecords` → `currentWeight`
     - `currentWeight` + `height` → `bmi` y `bmiStatus`
     - `calorieEntries` (hoy) → `todayCalorieBalance`
   - Estado modificado: Ninguno

4. **Visualización de Tab "Fotos de comidas" (opcional)**
   - Pantalla: `/dashboard/paciente/[id]` - Tab "Fotos de comidas"
   - Acción: Click en tab "Fotos de comidas"
   - Estado leído:
     - `mealPhotos` → `photosByDate` (agrupado por fecha)
     - `calorieEntries` (para mostrar calorías ya ingresadas por fecha)
   - Estado derivado calculado:
     - `photosByDate` = agrupar `mealPhotos` por fecha
   - Estado modificado: Ninguno

5. **Visualización de Tab "Recomendaciones" (opcional)**
   - Pantalla: `/dashboard/paciente/[id]` - Tab "Recomendaciones"
   - Acción: Click en tab "Recomendaciones"
   - Estado leído:
     - `recommendations` (todas, ordenadas por fecha descendente)
   - Estado modificado: Ninguno

**Resultado final:**
- Vista completa del paciente con 3 tabs
- Datos históricos y actuales visibles
- Acceso a fotos y recomendaciones

---

## 11. Flujo de Ingresar Calorías Estimadas (Nutricionista)

**Punto de entrada:** Detalle paciente → Tab "Fotos de comidas" → Input de calorías

**Pasos:**

1. **Visualizar fotos por fecha**
   - Pantalla: `/dashboard/paciente/[id]` - Tab "Fotos de comidas"
   - Acción: Ver fotos agrupadas por fecha
   - Estado leído:
     - `mealPhotos` → `photosByDate` (agrupado)
     - `calorieEntries` (para mostrar valor existente si hay)
   - Estado modificado: Ninguno

2. **Ingresar calorías en input**
   - Pantalla: `/dashboard/paciente/[id]` - Tab "Fotos de comidas"
   - Acción: Escribir valor en input de calorías para una fecha específica
   - Estado UI: `calorieInputs[date]` = valor ingresado (temporal)
   - Estado leído: `calorieEntries` (para prellenar si existe entrada)
   - Estado modificado: Ninguno

3. **Guardar calorías**
   - Pantalla: `/dashboard/paciente/[id]` - Tab "Fotos de comidas"
   - Acción: Click en botón "Guardar" o "Actualizar"
   - Estado leído:
     - `patientId` (de URL)
     - `date` (fecha específica)
     - `calorieInputs[date]` (valor ingresado)
   - Estado modificado:
     - Si existe `CalorieEntry` para esa fecha → Actualizar `calories`
     - Si no existe → Crear nuevo `CalorieEntry` con `source = "NUTRITIONIST"`
   - Feedback: Toast "Calorías guardadas correctamente"
   - Estado UI: `calorieInputs[date]` = "" (limpiar)

**Resultado final:**
- Calorías guardadas/actualizadas para la fecha específica
- Input limpiado
- Badge actualizado mostrando calorías registradas
- Dashboard del paciente actualizado con nuevas calorías

---

## 12. Flujo de Crear Recomendación (Nutricionista)

**Punto de entrada:** Detalle paciente → Tab "Recomendaciones" → Formulario

**Pasos:**

1. **Navegar a tab de recomendaciones**
   - Pantalla: `/dashboard/paciente/[id]` - Tab "Recomendaciones"
   - Acción: Click en tab "Recomendaciones"
   - Estado leído:
     - `recommendations` (recomendaciones existentes)
   - Estado modificado: Ninguno

2. **Completar formulario**
   - Pantalla: `/dashboard/paciente/[id]` - Tab "Recomendaciones"
   - Acción: Escribir título y contenido
   - Datos capturados:
     - `title` (string)
     - `content` (string)
   - Estado UI: Valores del formulario (React Hook Form)
   - Estado leído: Ninguno
   - Estado modificado: Ninguno

3. **Guardar recomendación**
   - Pantalla: `/dashboard/paciente/[id]` - Tab "Recomendaciones"
   - Acción: Click en "Guardar recomendación"
   - Estado leído:
     - `patientId` (de URL)
     - Valores del formulario
   - Estado modificado:
     - Agregar nueva recomendación a `recommendations`
     - Nueva `Recommendation` con `id`, `patientId`, `date` (ahora, ISO datetime completo), `title`, `content`, `type = "NUTRITIONIST"`, `read = false`
   - Feedback: Toast "Recomendación guardada"
   - Estado UI: Formulario reseteado

**Resultado final:**
- Nueva recomendación agregada a `recommendations`
- Recomendación visible en lista (primera, por orden descendente)
- Paciente puede verla en su dashboard y pantalla de recomendaciones

---

## 13. Flujo de Cerrar Sesión

**Punto de entrada:** Sidebar (Paciente) o Header (Nutricionista) → Click en "Cerrar sesión"

**Pasos:**

1. **Click en cerrar sesión**
   - Pantalla: Cualquiera (con sidebar/header)
   - Acción: Click en botón "Cerrar sesión"
   - Estado leído: `currentUser`
   - Estado modificado:
     - Limpiar sesión (localStorage/sesión)
     - `currentUser = null`
   - Redirección: `/auth/signin`

**Resultado final:**
- Sesión cerrada
- Usuario desautenticado
- Redirección a login

---

## Flujos que NO Existen (Aunque Parezcan Obvios)

### 1. Editar Perfil del Paciente
**No existe:** No hay pantalla ni acción para editar datos personales después del onboarding
- Solo se puede ver en `/dashboard/perfil`
- No hay formulario de edición

### 2. Editar Registros de Peso
**No existe:** No se puede editar o eliminar registros de peso existentes
- Solo se puede agregar nuevos registros
- No hay acción de edición/eliminación

### 3. Eliminar Fotos de Comidas
**No existe:** No se puede eliminar fotos subidas
- Solo se pueden agregar nuevas fotos
- No hay acción de eliminación

### 4. Editar Actividades Físicas
**No existe:** No se puede editar o eliminar actividades registradas
- Solo se puede agregar nueva actividad
- No hay acción de edición/eliminación

### 5. Editar Recomendaciones
**No existe:** No se puede editar o eliminar recomendaciones creadas
- Solo se puede crear nuevas recomendaciones
- No hay acción de edición/eliminación

### 6. Cambiar Nutricionista Vinculado
**No existe:** No se puede cambiar el nutricionista después del onboarding
- La vinculación es permanente en MVP
- No hay pantalla ni acción para cambiar

### 7. Ver Historial Completo de Calorías
**No existe:** No hay pantalla dedicada para ver historial completo de calorías
- Solo se ve en gráficos y métricas del día
- No hay lista histórica detallada

### 8. Búsqueda/Filtrado de Pacientes (Nutricionista)
**No existe:** No se puede buscar o filtrar pacientes en la lista
- Solo se muestra lista completa
- No hay búsqueda ni filtros

### 9. Notificaciones/Alertas
**No existe:** No hay sistema de notificaciones
- No hay alertas de nuevas recomendaciones
- No hay recordatorios de registro

### 10. Exportar Datos
**No existe:** No se puede exportar datos (PDF, Excel, etc.)
- Solo visualización en pantalla
- No hay acción de exportación

### 11. Compartir Código de Nutricionista (QR, Link)
**No existe:** No hay generación de QR o link compartible
- Solo se muestra código de texto
- Usuario debe copiar manualmente

### 12. Vista de Calendario
**No existe:** No hay vista de calendario para ver registros por fecha
- Solo listas y gráficos
- No hay calendario interactivo

---

## Resumen de Flujos Implementados

### Flujos de Autenticación (2)
1. Autenticación inicial (usuario nuevo)
2. Autenticación (usuario existente)

### Flujos de Onboarding (2)
3. Onboarding paciente
4. Onboarding nutricionista

### Flujos del Paciente (5)
5. Registro de peso y talla
6. Registro de alimentación (fotos + actividad)
7. Visualización de dashboard
8. Ver recomendaciones
9. Ver perfil

### Flujos del Nutricionista (3)
10. Ver lista de pacientes
11. Ver detalle de paciente
12. Ingresar calorías estimadas
13. Crear recomendación

### Flujo General (1)
14. Cerrar sesión

**Total: 14 flujos implementados**

---

Este documento define todos los flujos de usuario que la GUI actual permite. Cada flujo está completamente documentado con pasos, pantallas, estados y resultados.

