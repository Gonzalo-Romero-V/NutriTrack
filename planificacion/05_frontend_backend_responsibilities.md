# Separación de Responsabilidades - NutriTrack MVP

**Definición de responsabilidades entre Frontend y Backend para MVP demo funcional**

---

## Convenciones

- **Frontend**: Next.js (App Router), React, TypeScript
- **Backend**: API simple (Next.js API Routes o servidor separado)
- **MVP**: Demo funcional con datos simulados, no producción
- **Fuente de verdad**: Dónde se almacena y persiste cada dato

---

## 1. Responsabilidades del Frontend

### 1.1 Validaciones que Realiza el Frontend

**Validaciones de formato y UX (no autoritativas):**
- ✅ Formato de email (regex básico)
- ✅ Formato de código nutricionista (NTR-XXXXXX)
- ✅ Rangos de valores en formularios:
  - Edad: 1-120 años
  - Talla: 50-250 cm
  - Peso: 20-300 kg
  - Calorías: > 0
- ✅ Campos requeridos (no vacíos)
- ✅ Fechas no futuras (para registros)
- ✅ Tipos de archivo permitidos (imágenes)
- ✅ Tamaño máximo de archivos (5MB)

**Validaciones que NO realiza el Frontend:**
- ❌ Unicidad de email (backend)
- ❌ Existencia de código nutricionista (backend)
- ❌ Permisos de acceso (backend)
- ❌ Integridad referencial (backend)
- ❌ Validaciones de negocio complejas (backend)

**Propósito:**
- Mejorar UX con feedback inmediato
- Reducir llamadas innecesarias al backend
- **NO** son autoritativas (backend debe revalidar)

---

### 1.2 Cálculos que Realiza el Frontend

**Cálculos de visualización (derivados):**
- ✅ **BMI**: `calculateBMI(weight, height)` - Cálculo simple: peso / (talla²) (excepto para endpoint agregado del nutricionista `GET /api/v1/nutritionists/me/patients` donde se calcula en backend)
- ✅ **BMI Status**: `getBMIStatus(bmi)` - Clasificación por rangos estándar
- ✅ **Balance calórico**: `calculateCaloricBalance(consumed, burned)` - Simple resta
- ✅ **Peso actual**: Último registro de `weightRecords` o `initialWeight`
- ✅ **Datos de gráficos**: Transformación de arrays para Recharts
  - `weightChartData`: Mapeo de `weightRecords` a formato de gráfico
  - `calorieBalanceChartData`: Cálculo de balance por día (últimos 7/14 días)
- ✅ **Agrupaciones**: `photosByDate` - Agrupar `mealPhotos` por fecha
- ✅ **Filtrados**: `filteredRecommendations` - Filtrar por tipo
- ✅ **Slice de arrays**: `recentRecommendations` - Primeras 3 recomendaciones
- ✅ **Formateo de fechas**: `formatDate()`, `formatRelativeTime()`

**Cálculos que NO realiza el Frontend:**
- ❌ Calorías estimadas de actividad física (backend - mockeado en MVP)
- ❌ Generación de códigos únicos (backend)
- ❌ Generación de IDs/UUIDs (backend)
- ❌ Cálculos complejos de nutrición (backend)

**Propósito:**
- Optimizar renderizado (evitar recalcular en backend)
- Reducir carga del servidor
- Mantener UI reactiva

---

### 1.3 Estado que Mantiene el Frontend

**Estados base (caché local):**
- ✅ `currentUser` - Usuario autenticado (de sesión)
- ✅ `weightRecords` - Registros de peso del paciente actual
- ✅ `mealPhotos` - Fotos de comidas del paciente actual
- ✅ `physicalActivities` - Actividades físicas del paciente actual
- ✅ `calorieEntries` - Entradas de calorías del paciente actual
- ✅ `recommendations` - Recomendaciones del paciente actual
- ✅ `patients` - Lista de pacientes (solo nutricionista)

**Estados derivados (NO almacenados, calculados en render):**
- ✅ `currentWeight` - Calculado de `weightRecords`
- ✅ `bmi` - Calculado de peso y talla
- ✅ `bmiStatus` - Calculado de BMI
- ✅ `todayCaloriesConsumed` - Filtrado de `calorieEntries`
- ✅ `todayCaloriesBurned` - Filtrado de `physicalActivities`
- ✅ `todayCaloricBalance` - Calculado de consumidas - gastadas
- ✅ `weightChartData` - Transformado de `weightRecords`
- ✅ `calorieBalanceChartData` - Calculado de entradas y actividades
- ✅ `recentRecommendations` - Filtrado de `recommendations`
- ✅ `photosByDate` - Agrupado de `mealPhotos`

**Estados UI (temporales):**
- ✅ `loading` - Estados de carga por hook
- ✅ `uploading` - Estado durante subida de archivos
- ✅ `filter` - Filtros de UI (recomendaciones)
- ✅ `calorieInputs` - Inputs temporales antes de guardar
- ✅ `files` - Archivos seleccionados antes de subir
- ✅ Estados de formularios (React Hook Form)

**Estado que NO mantiene el Frontend:**
- ❌ Persistencia permanente (backend)
- ❌ Sesiones de servidor (backend)
- ❌ Cache compartido entre usuarios (backend)
- ❌ Estado de autenticación autoritativo (backend)

**Propósito:**
- Optimizar rendimiento (menos llamadas al backend)
- Mantener UI reactiva
- Mejorar UX (carga rápida)

---

### 1.4 Decisiones que NUNCA Toma el Frontend

**Seguridad y autorización:**
- ❌ **NO decide** quién puede acceder a qué datos
- ❌ **NO decide** si un usuario puede modificar datos de otro
- ❌ **NO decide** si un código de nutricionista es válido (solo valida formato)
- ❌ **NO decide** si un paciente puede vincularse a un nutricionista (backend valida)

**Generación de datos:**
- ❌ **NO genera** IDs únicos (backend)
- ❌ **NO genera** códigos de nutricionista (backend)
- ❌ **NO genera** timestamps autoritativos (backend)
- ❌ **NO genera** UUIDs (backend)

**Validaciones autoritativas:**
- ❌ **NO valida** unicidad de email (backend)
- ❌ **NO valida** existencia de entidades relacionadas (backend)
- ❌ **NO valida** permisos de acceso (backend)
- ❌ **NO valida** integridad referencial (backend)

**Persistencia:**
- ❌ **NO persiste** datos permanentemente (backend)
- ❌ **NO decide** qué datos se guardan (backend)
- ❌ **NO decide** cuándo se guardan (backend)

**Cálculos complejos:**
- ❌ **NO calcula** calorías estimadas de actividad (backend - mockeado en MVP)
- ❌ **NO calcula** recomendaciones con IA (backend - no implementado en MVP)

**Principio:**
- Frontend es "tonto" en términos de autoridad
- Frontend confía en el backend para decisiones críticas
- Frontend solo optimiza UX, no seguridad

---

## 2. Responsabilidades del Backend

### 2.1 Qué Persiste el Backend

**Persistencia autoritativa (Base de Datos):**
- ✅ **User** - Usuarios del sistema
- ✅ **Patient** - Datos personales de pacientes
- ✅ **Nutritionist** - Datos de nutricionistas y códigos únicos
- ✅ **WeightRecord** - Registros históricos de peso
- ✅ **MealPhoto** - Metadatos de fotos (ruta, fecha, paciente)
- ✅ **PhysicalActivity** - Actividades físicas registradas
- ✅ **CalorieEntry** - Entradas de calorías por día
- ✅ **Recommendation** - Recomendaciones para pacientes

**Archivos físicos:**
- ✅ Fotos de comidas (almacenadas en `/public/uploads/comidas` o storage)
- ✅ Metadatos de archivos (nombre, tamaño, tipo)

**Sesiones:**
- ✅ Sesión de autenticación (JWT, cookies, o similar)
- ✅ Estado de autenticación del usuario

**Persistencia que NO hace el Backend:**
- ❌ Estado de UI (frontend)
- ❌ Cache de datos derivados (frontend)
- ❌ Estados temporales de formularios (frontend)

**Propósito:**
- Fuente de verdad única
- Persistencia permanente
- Integridad de datos

---

### 2.2 Validaciones Autoritativas del Backend

**Validaciones de negocio:**
- ✅ **Unicidad de email**: No puede haber dos usuarios con el mismo email
- ✅ **Existencia de código nutricionista**: Validar que código existe antes de vincular
- ✅ **Permisos de acceso**: Verificar que usuario puede acceder a datos solicitados
  - Paciente solo ve sus propios datos
  - Nutricionista solo ve datos de sus pacientes vinculados
- ✅ **Integridad referencial**: 
  - `Patient.userId` debe existir en `User`
  - `Patient.nutritionistId` debe existir en `Nutritionist`
  - `WeightRecord.patientId` debe existir en `Patient`
  - Todas las relaciones deben ser válidas
- ✅ **Rangos de valores**: Revalidar rangos (edad, talla, peso) aunque frontend ya validó
- ✅ **Formato de datos**: Revalidar formatos (código, email) aunque frontend ya validó
- ✅ **Fechas válidas**: No permitir fechas futuras en registros
- ✅ **Archivos válidos**: Validar tipo, tamaño, contenido de archivos subidos

**Validaciones que NO hace el Backend:**
- ❌ Validaciones puramente de UX (frontend)
- ❌ Validaciones de formato visual (frontend)

**Propósito:**
- Seguridad
- Integridad de datos
- Prevenir datos inválidos o corruptos

---

### 2.3 Qué Genera el Backend

**Generación de identificadores:**
- ✅ **IDs únicos**: UUIDs para todas las entidades
- ✅ **Código de nutricionista**: Formato NTR-XXXXXX (6 caracteres alfanuméricos)
  - Debe ser único
  - Generado automáticamente al crear nutricionista

**Generación de timestamps:**
- ✅ **createdAt**: Timestamp de creación (autoritativo)
- ✅ **updatedAt**: Timestamp de última actualización (autoritativo)
- ✅ **date**: Fecha de registros (si no se proporciona, usar fecha actual del servidor)

**Cálculos autoritativos:**
- ✅ **estimatedCalories**: Calorías estimadas de actividad física (calculado en frontend en MVP)
  - Frontend calcula valor mock determinístico basado en palabras clave
  - Backend acepta el valor calculado y lo persiste sin recalcular
  - En producción se movería a backend
- ✅ **currentBMI**: Body Mass Index (calculado en backend únicamente para endpoint `GET /api/v1/nutritionists/me/patients`)
  - Campo derivado calculado usando `currentWeight` y `height`
  - No se persiste en base de datos
  - No se expone en otros endpoints

**Generación que NO hace el Backend:**
- ❌ Datos de visualización (frontend)
- ❌ Transformaciones de datos para gráficos (frontend)
- ❌ Formateo de fechas para display (frontend)

**Propósito:**
- Garantizar unicidad
- Mantener consistencia
- Evitar colisiones

---

### 2.4 Decisiones que NUNCA Toma el Backend

**Renderizado y UI:**
- ❌ **NO renderiza** HTML, CSS, o componentes React
- ❌ **NO decide** cómo mostrar datos (frontend)
- ❌ **NO decide** qué componentes usar (frontend)
- ❌ **NO decide** colores, estilos, o layout (frontend)

**Lógica de presentación:**
- ❌ **NO formatea** fechas para display (frontend)
- ❌ **NO agrupa** datos por fecha para visualización (frontend)
- ❌ **NO filtra** datos por preferencias de UI (frontend)
- ❌ **NO ordena** datos por preferencias de UI (frontend, excepto orden por defecto)

**Estados de UI:**
- ❌ **NO mantiene** estados de loading (frontend)
- ❌ **NO mantiene** estados de formularios (frontend)
- ❌ **NO mantiene** filtros de UI (frontend)

**Cálculos de visualización:**
- ❌ **NO calcula** datos de gráficos (frontend)
- ❌ **NO calcula** métricas derivadas para display (frontend)

**Principio:**
- Backend es "tonto" en términos de presentación
- Backend solo maneja datos y lógica de negocio
- Backend no sabe cómo se mostrarán los datos

---

## 3. Lógica Mockeada en el MVP

### 3.1 Qué se Simula

**Autenticación:**
- ✅ **Google OAuth**: Simulado con localStorage
  - No hay redirección real a Google
  - Email y nombre se ingresan manualmente o se simulan
  - Sesión almacenada en localStorage

**Base de datos:**
- ✅ **Todas las entidades**: Almacenadas en memoria (arrays de JavaScript)
  - `mockUsers`, `mockWeightRecords`, `mockMealPhotos`, etc.
  - Se pierden al recargar la página (excepto `currentUser` en localStorage)

**Almacenamiento de archivos:**
- ✅ **Fotos de comidas**: Almacenadas como URLs de objeto (URL.createObjectURL)
  - No se guardan físicamente en servidor
  - Se pierden al recargar la página

**Cálculos:**
- ✅ **Calorías estimadas**: Calculadas en frontend con función mock basada en palabras clave
  - No usa IA ni modelos complejos
  - Determinístico (mismo input = mismo output)
  - Backend acepta el valor calculado y lo persiste

**Generación de códigos:**
- ✅ **Código de nutricionista**: Generado con función simple
  - Formato: NTR- + 6 caracteres alfanuméricos aleatorios
  - No verifica unicidad real (solo en mock)

---

### 3.2 Cómo se Simula

**Determinístico (mismo input = mismo output):**
- ✅ **Cálculo de BMI**: Función matemática pura (frontend)
- ✅ **Cálculo de balance calórico**: Resta simple (frontend)
- ✅ **Cálculo de calorías estimadas**: Función basada en palabras clave (determinística, frontend en MVP)
- ✅ **Formateo de fechas**: Funciones de formateo (frontend)

**Aleatorio (diferente cada vez):**
- ✅ **Código de nutricionista**: Generado aleatoriamente (NTR-XXXXXX)
- ✅ **IDs**: Generados con timestamp + random (no son UUIDs reales)

**Fijo (siempre el mismo):**
- ✅ **Datos de ejemplo**: Usuario nutricionista y paciente de ejemplo
- ✅ **Rangos de BMI**: Valores fijos (18.5, 25, 30)
- ✅ **Calorías por actividad**: Valores fijos en constante (ACTIVITY_CALORIES)

**Placeholder (no funcional):**
- ✅ **Subida de archivos**: Simula delay pero no guarda realmente
- ✅ **Persistencia**: localStorage solo para `currentUser`, resto en memoria
- ✅ **Validación de código**: Busca en array mock, no en BD real

---

### 3.3 Qué Quedará como Placeholder

**En producción real, estos se reemplazarían:**

**Autenticación:**
- 🔄 **Google OAuth real**: Integración con Google OAuth 2.0
- 🔄 **Sesiones de servidor**: JWT o cookies seguras
- 🔄 **Middleware de autenticación**: Verificación real de tokens

**Base de datos:**
- 🔄 **PostgreSQL real**: Base de datos persistente
- 🔄 **ORM/Query Builder**: Prisma, TypeORM, o similar
- 🔄 **Migraciones**: Sistema de migraciones de BD

**Almacenamiento de archivos:**
- 🔄 **Storage real**: AWS S3, Google Cloud Storage, o servidor de archivos
- 🔄 **Procesamiento de imágenes**: Redimensionamiento, optimización
- 🔄 **CDN**: Distribución de contenido

**Cálculos:**
- 🔄 **Calorías estimadas**: Modelo de IA o API externa
- 🔄 **Recomendaciones con IA**: Integración con OpenAI GPT u otro servicio

**Validaciones:**
- 🔄 **Validación de código**: Consulta real a BD
- 🔄 **Validación de permisos**: Sistema de roles y permisos real

---

## 4. Fuente de Verdad por Dato Clave

### 4.1 Usuario

**Fuente de verdad:** `Backend` (Base de datos)

**Frontend:**
- Mantiene `currentUser` en estado (caché)
- Obtiene de sesión/autenticación
- Se sincroniza con backend al iniciar sesión

**Backend:**
- Persiste en tabla `User`
- Valida unicidad de email
- Genera IDs únicos
- Mantiene sesión autoritativa

**Mock MVP:**
- Almacenado en `mockUsers` (array en memoria)
- `currentUser` en localStorage (solo para demo)

---

### 4.2 Rol y Onboarding Completo

**Fuente de verdad:** `Backend` (Base de datos, campo `User.role` y entidades relacionadas)

**Frontend:**
- Lee `currentUser.role` para decidir qué mostrar
- NO puede cambiar rol sin backend
- Valida formato pero no autoritativo
- Infiere onboarding completo de datos relacionados (no hay flag explícito)

**Backend:**
- Persiste `User.role` en BD
- Valida que rol sea válido (PATIENT | NUTRITIONIST)
- Genera código de nutricionista si `role = NUTRITIONIST`
- Autoritativo: solo backend puede cambiar rol
- Onboarding completo se infiere de existencia de `Patient` (si role = PATIENT) o `Nutritionist` (si role = NUTRITIONIST)

**Mock MVP:**
- Almacenado en `mockUsers[].role`
- Cambio simulado en memoria
- Onboarding completo inferido de datos relacionados

---

### 4.3 Vínculo Paciente–Nutricionista

**Fuente de verdad:** `Backend` (Base de datos, campo `Patient.nutritionistId`)

**Frontend:**
- Lee `currentUser.patientData.nutritionistId` para mostrar vinculación
- Envía código al backend para vincular
- NO puede vincular sin validación del backend

**Backend:**
- Persiste `Patient.nutritionistId` en BD
- Valida que código de nutricionista existe
- Valida que nutricionista existe antes de vincular
- Autoritativo: solo backend puede crear/modificar vínculo

**Mock MVP:**
- Almacenado en `mockUsers[].patientData.nutritionistId`
- Validación busca en `mockUsers` (no BD real)

---

### 4.4 Registros de Peso

**Fuente de verdad:** `Backend` (Base de datos, tabla `WeightRecord`)

**Frontend:**
- Mantiene `weightRecords` en estado (caché)
- Calcula peso actual del último registro
- Transforma para gráficos
- NO persiste permanentemente

**Backend:**
- Persiste en tabla `WeightRecord`
- Valida que `patientId` existe
- Valida rangos de peso/talla
- Genera IDs y timestamps
- Autoritativo: solo backend persiste

**Mock MVP:**
- Almacenado en `mockWeightRecords[patientId]` (array en memoria)
- Se pierde al recargar página

---

### 4.5 Fotos de Comidas

**Fuente de verdad:** `Backend` (Base de datos + Storage de archivos)

**Frontend:**
- Mantiene `mealPhotos` en estado (caché)
- Sube archivos al backend
- Agrupa por fecha para visualización
- NO almacena archivos permanentemente

**Backend:**
- Persiste metadatos en tabla `MealPhoto`
- Almacena archivos físicamente (storage)
- Valida tipo, tamaño, contenido de archivos
- Genera URLs/rutas de archivos
- Autoritativo: solo backend almacena archivos

**Mock MVP:**
- Metadatos en `mockMealPhotos[patientId]` (array en memoria)
- Archivos como URLs de objeto (URL.createObjectURL)
- NO se guardan físicamente
- Se pierden al recargar página

---

### 4.6 Calorías Gastadas

**Fuente de verdad:** `Backend` (Base de datos, campo `PhysicalActivity.estimatedCalories`)

**Frontend:**
- Calcula `estimatedCalories` en frontend (mock determinístico basado en palabras clave)
- Envía descripción de actividad y `estimatedCalories` calculado al backend
- Usa para calcular balance calórico

**Backend:**
- Acepta `estimatedCalories` calculado por frontend
- Persiste en tabla `PhysicalActivity` sin recalcular
- No calcula calorías en MVP (frontend lo hace)

**Frontend (MVP):**
- Calcula `estimatedCalories` con función mock determinística
- Basado en palabras clave y tiempo mencionado
- Envía valor calculado al backend para persistir

**En producción:**
- Cálculo se movería a backend
- Se reemplazaría con modelo de IA o API externa
- Cálculo más preciso basado en tipo de actividad, intensidad, peso del usuario, etc.

---

## 5. Cosas que Explícitamente NO se Harán en este MVP

### 5.1 Funcionalidades que NO Existen

**Edición y eliminación:**
- ❌ **NO se puede editar** perfil del paciente después del onboarding
- ❌ **NO se puede editar** registros de peso existentes
- ❌ **NO se puede eliminar** fotos de comidas
- ❌ **NO se puede editar** actividades físicas registradas
- ❌ **NO se puede editar** recomendaciones creadas
- ❌ **NO se puede eliminar** recomendaciones

**Cambios de vinculación:**
- ❌ **NO se puede cambiar** nutricionista vinculado
- ❌ **NO se puede desvincular** paciente de nutricionista
- ❌ **NO se puede vincular** múltiples nutricionistas

**Búsqueda y filtrado avanzado:**
- ❌ **NO hay búsqueda** de pacientes (nutricionista)
- ❌ **NO hay filtros** avanzados de fecha en registros
- ❌ **NO hay ordenamiento** personalizado (solo por defecto)

**Notificaciones:**
- ❌ **NO hay sistema** de notificaciones
- ❌ **NO hay alertas** de nuevas recomendaciones
- ❌ **NO hay recordatorios** de registro

**Exportación y reportes:**
- ❌ **NO se puede exportar** datos (PDF, Excel, etc.)
- ❌ **NO hay reportes** generados automáticamente
- ❌ **NO hay historiales** completos en formato descargable

**Compartir y colaboración:**
- ❌ **NO hay QR** para código de nutricionista
- ❌ **NO hay links** compartibles
- ❌ **NO hay múltiples** nutricionistas por paciente

---

### 5.2 Características Técnicas que NO se Implementan

**Seguridad avanzada:**
- ❌ **NO hay rate limiting** (límite de requests)
- ❌ **NO hay validación** de CSRF tokens
- ❌ **NO hay encriptación** de datos sensibles en tránsito (solo HTTPS básico)
- ❌ **NO hay auditoría** de acciones (logs de quién hizo qué)

**Performance y escalabilidad:**
- ❌ **NO hay cache** en backend (Redis, etc.)
- ❌ **NO hay paginación** (se cargan todos los datos)
- ❌ **NO hay optimización** de queries (N+1, etc.)
- ❌ **NO hay CDN** para archivos estáticos

**Monitoreo y observabilidad:**
- ❌ **NO hay logging** estructurado
- ❌ **NO hay métricas** de performance
- ❌ **NO hay alertas** de errores
- ❌ **NO hay analytics** de uso

**Integraciones:**
- ❌ **NO hay integración** con wearables (Fitbit, Apple Health, etc.)
- ❌ **NO hay integración** con bases de datos nutricionales (USDA, etc.)
- ❌ **NO hay integración** con sistemas de pago
- ❌ **NO hay integración** con sistemas de citas

**IA y automatización:**
- ❌ **NO hay generación** automática de recomendaciones con IA
- ❌ **NO hay reconocimiento** de imágenes de comida (análisis de fotos)
- ❌ **NO hay predicciones** de peso futuro
- ❌ **NO hay sugerencias** automáticas de alimentos

---

### 5.3 Aunque Existan en Productos Reales

**Características comunes en apps de nutrición:**
- ❌ **NO hay planificación** de comidas
- ❌ **NO hay recetas** o sugerencias de recetas
- ❌ **NO hay seguimiento** de macronutrientes (proteínas, carbohidratos, grasas)
- ❌ **NO hay seguimiento** de micronutrientes (vitaminas, minerales)
- ❌ **NO hay objetivos** de peso o calorías personalizados
- ❌ **NO hay recordatorios** de comidas o agua
- ❌ **NO hay comunidad** o social features
- ❌ **NO hay gamificación** (puntos, logros, etc.)

**Características comunes en apps médicas:**
- ❌ **NO hay historial** médico completo
- ❌ **NO hay prescripciones** o medicamentos
- ❌ **NO hay citas** o calendario
- ❌ **NO hay mensajería** entre paciente y nutricionista
- ❌ **NO hay videollamadas** o telemedicina
- ❌ **NO hay certificaciones** o validaciones profesionales

**Razón:**
- MVP enfocado en demostración funcional
- Solo características esenciales para demo
- No sobre-ingeniería
- Mantener simplicidad

---

## Resumen de Separación

### Frontend
- **Valida**: Formato, rangos, campos requeridos (UX)
- **Calcula**: BMI, balance calórico, datos de gráficos, transformaciones
- **Mantiene**: Estado de caché, estados UI, estados temporales
- **Nunca decide**: Permisos, unicidad, generación de IDs, persistencia autoritativa

### Backend
- **Persiste**: Todas las entidades en BD, archivos en storage
- **Valida**: Autoritativamente (unicidad, permisos, integridad)
- **Genera**: IDs, códigos únicos, timestamps, calorías estimadas
- **Nunca renderiza**: HTML, CSS, componentes, formateo de display

### Mock MVP
- **Simula**: Autenticación, BD, storage, cálculos complejos
- **Determinístico**: BMI, balance, calorías estimadas (mismo input = mismo output)
- **Aleatorio**: Códigos de nutricionista, IDs
- **Placeholder**: Todo se reemplazará en producción

### Fuente de Verdad
- **Usuario**: Backend (BD)
- **Rol**: Backend (BD)
- **Vínculo**: Backend (BD)
- **Registros de peso**: Backend (BD)
- **Fotos**: Backend (BD + Storage)
- **Calorías gastadas**: Backend (BD, calculado)

---

Este documento define claramente la separación de responsabilidades para el MVP demo funcional de NutriTrack.

