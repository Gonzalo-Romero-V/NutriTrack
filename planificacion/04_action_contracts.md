# Action Contracts - NutriTrack MVP

**Contratos de acciones basados exclusivamente en la GUI implementada**

---

## Convenciones

- **Nombre**: Identificador único de la acción
- **Disparado por**: `USUARIO` (acción del usuario) o `SISTEMA` (automática)
- **Pantalla**: Ruta exacta desde donde se dispara
- **Datos de entrada**: Parámetros mínimos requeridos
- **Estado leído**: Estados base que se consultan
- **Estado modificado**: Estados base que se actualizan
- **Resultado esperado**: Estado final después de la acción
- **Errores posibles**: Errores obvios que pueden ocurrir

---

## 1. Autenticación

### 1.1 `iniciar_sesion_google`

**Disparado por:** `USUARIO`

**Pantalla:** `/auth/signin`

**Datos de entrada:**
- `email` (string) - Email de Google OAuth
- `name` (string, opcional) - Nombre de Google OAuth

**Estado leído:**
- Verificar si existe `User` con `email` dado

**Estado modificado:**
- Si no existe: Crear nuevo `User` con:
  - `id` (generado)
  - `email` (del input)
  - `name` (opcional, del input)
  - `role = null`
  - `createdAt` (ahora)
- Si existe: Obtener `User` existente
- Establecer `currentUser` en sesión

**Resultado esperado:**
- `currentUser` establecido con datos del usuario
- Redirección según estado:
  - Si `role = null` → `/onboarding/seleccion-rol`
  - Si `role = PATIENT` y onboarding completo (existe `Patient` y `nutritionistId` no es null) → `/dashboard`
  - Si `role = NUTRITIONIST` y onboarding completo (existe `Nutritionist`) → `/dashboard`
  - Si tiene rol pero onboarding incompleto → `/onboarding/[rol]`

**Errores posibles:**
- Error de autenticación con Google (red, cancelación)
- Error al crear usuario (duplicado, validación)
- Error de red al guardar sesión

---

### 1.2 `obtener_usuario_actual`

**Disparado por:** `SISTEMA`

**Pantalla:** Todas las pantallas protegidas (carga automática)

**Datos de entrada:**
- `userId` (string) - ID del usuario de la sesión

**Estado leído:**
- `User` por `id`
- Si `role = PATIENT`: `Patient` relacionado
- Si `role = NUTRITIONIST`: `Nutritionist` relacionado

**Estado modificado:** Ninguno

**Resultado esperado:**
- `currentUser` actualizado con datos completos:
  - Datos básicos (`id`, `email`, `role`, `name`)
  - Si `role = PATIENT`: `patientData` completo
  - Si `role = NUTRITIONIST`: `nutritionistData` completo

**Errores posibles:**
- Usuario no encontrado
- Sesión inválida/expirada
- Error de red al obtener datos

---

### 1.3 `cerrar_sesion`

**Disparado por:** `USUARIO`

**Pantalla:** Sidebar (Paciente) o Header (Nutricionista)

**Datos de entrada:** Ninguno

**Estado leído:** `currentUser` (para verificar sesión)

**Estado modificado:**
- Limpiar sesión (localStorage/sesión)
- `currentUser = null`

**Resultado esperado:**
- Sesión cerrada
- Usuario desautenticado
- Redirección a `/auth/signin`

**Errores posibles:**
- Error al limpiar sesión
- Error de red (si hay sincronización)

---

## 2. Onboarding

### 2.1 `seleccionar_rol_paciente`

**Disparado por:** `USUARIO`

**Pantalla:** `/onboarding/seleccion-rol`

**Datos de entrada:**
- `userId` (string) - ID del usuario actual
- `role = "PATIENT"` (implícito)

**Estado leído:**
- `currentUser` (para verificar que existe)

**Estado modificado:**
- Actualizar `User.role = "PATIENT"`
- Actualizar `currentUser.role = "PATIENT"`

**Resultado esperado:**
- `currentUser.role = "PATIENT"`
- Redirección a `/onboarding/paciente?step=1`

**Errores posibles:**
- Usuario no encontrado
- Usuario ya tiene rol asignado
- Error al actualizar usuario

---

### 2.2 `seleccionar_rol_nutricionista`

**Disparado por:** `USUARIO`

**Pantalla:** `/onboarding/seleccion-rol`

**Datos de entrada:**
- `userId` (string) - ID del usuario actual
- `role = "NUTRITIONIST"` (implícito)

**Estado leído:**
- `currentUser` (para verificar que existe)

**Estado modificado:**
- Actualizar `User.role = "NUTRITIONIST"`
- Generar código único (formato NTR-XXXXXX)
- Crear `Nutritionist` con:
  - `id` (generado)
  - `userId` (del usuario)
  - `code` (generado)
  - `createdAt` (ahora)
- Actualizar `currentUser`:
  - `role = "NUTRITIONIST"`
  - `nutritionistCode` (código generado)
  - `nutritionistData.code` (código generado)

**Resultado esperado:**
- `currentUser.role = "NUTRITIONIST"`
- `Nutritionist` creado con código único
- `currentUser.nutritionistCode` establecido
- Redirección a `/onboarding/nutricionista`

**Errores posibles:**
- Usuario no encontrado
- Usuario ya tiene rol asignado
- Error al generar código único (duplicado)
- Error al crear nutricionista

---

### 2.3 `completar_onboarding_paciente_paso1`

**Disparado por:** `USUARIO`

**Pantalla:** `/onboarding/paciente?step=1`

**Datos de entrada:**
- `userId` (string) - ID del usuario actual
- `name` (string) - Nombres completos
- `age` (number) - Edad (1-120)
- `gender` (enum) - MALE | FEMALE | OTHER
- `height` (number) - Talla en cm (50-250)
- `initialWeight` (number) - Peso inicial en kg (20-300)

**Estado leído:**
- `currentUser` (para verificar que existe y tiene rol PATIENT)

**Estado modificado:**
- Crear `Patient` con:
  - `id` (generado)
  - `userId` (del usuario)
  - `name`, `age`, `gender`, `height`, `initialWeight` (del input)
  - `createdAt` (ahora)
- Actualizar `currentUser.patientData` con datos del paciente creado

**Resultado esperado:**
- `Patient` creado y vinculado al `User`
- `currentUser.patientData` completo
- Redirección a `/onboarding/paciente?step=2`

**Errores posibles:**
- Usuario no encontrado
- Usuario no tiene rol PATIENT
- Validación de datos (edad, talla, peso fuera de rango)
- Error al crear paciente (duplicado, constraint)

---

### 2.4 `completar_onboarding_paciente_paso2`

**Disparado por:** `USUARIO`

**Pantalla:** `/onboarding/paciente?step=2`

**Datos de entrada:**
- `patientId` (string) - ID del paciente (de `currentUser.patientData`)
- `nutritionistCode` (string) - Código único (formato NTR-XXXXXX)

**Estado leído:**
- `currentUser.patientData` (para obtener `patientId`)
- `Nutritionist` por `code` (validar que existe)

**Estado modificado:**
- Si código válido:
  - Actualizar `Patient.nutritionistId` con ID del nutricionista encontrado
  - Actualizar `currentUser.patientData.nutritionistId`
  - Onboarding se considera completo automáticamente (se infiere de datos)

**Resultado esperado:**
- `Patient` vinculado a `Nutritionist`
- `currentUser.patientData.nutritionistId` establecido
- Onboarding completo (inferido de existencia de `Patient` con `nutritionistId` no null)
- Redirección a `/dashboard`

**Errores posibles:**
- Código no existe (no se encuentra nutricionista con ese código) → Error: "Código no encontrado. Verifica el código e intenta nuevamente."
- Código con formato inválido
- Paciente no encontrado
- Error al actualizar paciente

**Nota:** Validación solo al enviar formulario (no en tiempo real). No hay límite de intentos.

---

### 2.5 `completar_onboarding_nutricionista`

**Disparado por:** `USUARIO`

**Pantalla:** `/onboarding/nutricionista`

**Datos de entrada:**
- `userId` (string) - ID del usuario actual

**Estado leído:**
- `currentUser` (para verificar que tiene rol NUTRITIONIST y código)

**Estado modificado:**
- Ninguno (onboarding completo se infiere de existencia de `Nutritionist` relacionado)

**Resultado esperado:**
- Onboarding completo (inferido de existencia de `Nutritionist`)
- Redirección a `/dashboard`

**Errores posibles:**
- Usuario no encontrado
- Usuario no tiene rol NUTRITIONIST
- No existe `Nutritionist` relacionado

---

## 3. Acciones del Paciente

### 3.1 `registrar_peso_talla`

**Disparado por:** `USUARIO`

**Pantalla:** `/dashboard/registrar-datos`

**Datos de entrada:**
- `patientId` (string) - ID del paciente (de `currentUser.id`)
- `weight` (number) - Peso en kg (20-300, requerido)
- `height` (number, opcional) - Talla en cm (50-250)
- `date` (date) - Fecha del registro (default: hoy, no puede ser futura)

**Estado leído:**
- `currentUser.id` (como `patientId`)

**Estado modificado:**
- Crear nuevo `WeightRecord` con:
  - `id` (generado)
  - `patientId` (del usuario)
  - `date` (del input)
  - `weight` (del input)
  - `height` (del input, si se proporcionó)
  - `createdAt` (ahora)
- Agregar a `weightRecords` (array)

**Resultado esperado:**
- Nuevo registro agregado a `weightRecords`
- Dashboard actualizado con nuevo peso (si es el más reciente)
- Gráfico de evolución de peso actualizado
- Redirección a `/dashboard` (después de 1 segundo)

**Errores posibles:**
- Paciente no encontrado
- Validación de datos (peso/talla fuera de rango)
- Fecha futura (no permitida)
- Error al crear registro

---

### 3.2 `subir_fotos_comidas`

**Disparado por:** `USUARIO`

**Pantalla:** `/dashboard/registrar-alimentacion`

**Datos de entrada:**
- `patientId` (string) - ID del paciente (de `currentUser.id`)
- `files` (array de File) - Archivos de imagen seleccionados
- `date` (date, opcional) - Fecha de las fotos (default: hoy)

**Estado leído:**
- `currentUser.id` (como `patientId`)

**Estado modificado:**
- Para cada archivo:
  - Subir archivo físicamente (guardar en `/public/uploads/comidas`)
  - Crear `MealPhoto` con:
    - `id` (generado)
    - `patientId` (del usuario)
    - `date` (del input o hoy)
    - `url` (ruta del archivo guardado)
    - `filename` (nombre original del archivo)
    - `createdAt` (ahora)
- Agregar a `mealPhotos` (array)

**Resultado esperado:**
- Archivos guardados físicamente
- Nuevas fotos agregadas a `mealPhotos`
- Nutricionista puede ver fotos en detalle del paciente
- Toast "X fotos subidas correctamente"

**Errores posibles:**
- Paciente no encontrado
- Error al subir archivo (tamaño, formato, permisos)
- Error al guardar registro de foto
- Archivo muy grande (límite 5MB por archivo)

---

### 3.3 `registrar_actividad_fisica`

**Disparado por:** `USUARIO`

**Pantalla:** `/dashboard/registrar-alimentacion`

**Datos de entrada:**
- `patientId` (string) - ID del paciente (de `currentUser.id`)
- `description` (string) - Descripción textual de la actividad (requerido, no vacío)
- `date` (date, opcional) - Fecha de la actividad (default: hoy)

**Estado leído:**
- `currentUser.id` (como `patientId`)

**Estado modificado:**
- Calcular `estimatedCalories` en frontend (mock determinístico basado en palabras clave)
- Enviar `estimatedCalories` calculado al backend
- Crear `PhysicalActivity` con:
  - `id` (generado)
  - `patientId` (del usuario)
  - `date` (del input o hoy)
  - `description` (del input)
  - `estimatedCalories` (calculado automáticamente)
  - `createdAt` (ahora)
- Agregar a `physicalActivities` (array)

**Resultado esperado:**
- Nueva actividad agregada a `physicalActivities`
- Dashboard actualizado con calorías gastadas del día
- Balance calórico actualizado
- Toast "Actividad guardada. Calorías estimadas: X kcal"

**Errores posibles:**
- Paciente no encontrado
- Descripción vacía
- Error al calcular calorías estimadas
- Error al crear registro

---

### 3.4 `marcar_recomendacion_leida`

**Disparado por:** `USUARIO`

**Pantalla:** `/dashboard/recomendaciones` o `/dashboard` (card de recomendación)

**Datos de entrada:**
- `patientId` (string) - ID del paciente (de `currentUser.id`)
- `recommendationId` (string) - ID de la recomendación

**Estado leído:**
- `currentUser.id` (como `patientId`)
- `recommendations` (buscar por `recommendationId`)

**Estado modificado:**
- Actualizar `Recommendation.read = true` para la recomendación específica
- Actualizar en `recommendations` (array)

**Resultado esperado:**
- `Recommendation.read = true`
- Badge visual actualizado (marcado como leída)
- Botón "Marcar como leída" desaparece

**Errores posibles:**
- Paciente no encontrado
- Recomendación no encontrada
- Recomendación no pertenece al paciente
- Error al actualizar recomendación

---

## 4. Acciones del Nutricionista

### 4.1 `obtener_lista_pacientes`

**Disparado por:** `SISTEMA`

**Pantalla:** `/dashboard` (rol NUTRITIONIST) - Carga automática

**Datos de entrada:**
- `nutritionistId` (string) - ID del nutricionista (de `currentUser.id`)

**Estado leído:**
- `currentUser.id` (como `nutritionistId`)
- `Patient` (filtrar por `nutritionistId`)
- Para cada paciente:
  - `WeightRecord` (último registro)
  - `CalorieEntry` (entrada del día actual)
  - `PhysicalActivity` (última actividad)

**Estado modificado:** Ninguno

**Resultado esperado:**
- `patients` (array) con datos básicos y métricas actuales:
  - Datos personales (name, age, gender, height)
  - `currentWeight` (último registro o initialWeight)
  - `currentBMI` (calculado en backend, campo derivado no persistido)
  - `todayCalorieBalance` (del día actual)
  - `lastActivityDate` (fecha de última actividad)

**Errores posibles:**
- Nutricionista no encontrado
- Error al obtener pacientes
- Error al calcular métricas

---

### 4.2 `obtener_detalle_paciente`

**Disparado por:** `SISTEMA`

**Pantalla:** `/dashboard/paciente/[id]` - Carga automática

**Datos de entrada:**
- `patientId` (string) - ID del paciente (de URL params)

**Estado leído:**
- `Patient` por `id`
- `weightRecords` (histórico completo del paciente)
- `calorieEntries` (todas las entradas del paciente)
- `mealPhotos` (todas las fotos del paciente)
- `physicalActivities` (todas las actividades del paciente)
- `recommendations` (todas las recomendaciones del paciente)

**Estado modificado:** Ninguno

**Resultado esperado:**
- `patient` con datos personales completos
- `weightRecords` completo (para gráfico)
- `calorieEntries` completo (para gráfico y mostrar por fecha)
- `mealPhotos` completo (para agrupar por fecha)
- `physicalActivities` completo (para gráfico)
- `recommendations` completo (para mostrar en tab)

**Errores posibles:**
- Paciente no encontrado
- Paciente no pertenece al nutricionista
- Error al obtener datos del paciente

---

### 4.3 `ingresar_calorias_estimadas`

**Disparado por:** `USUARIO`

**Pantalla:** `/dashboard/paciente/[id]` - Tab "Fotos de comidas"

**Datos de entrada:**
- `patientId` (string) - ID del paciente (de URL params)
- `date` (date) - Fecha específica
- `calories` (number) - Calorías estimadas en kcal (requerido, > 0)

**Estado leído:**
- `patientId` (de URL)
- `calorieEntries` (verificar si existe entrada para `date`)

**Estado modificado:**
- Si existe `CalorieEntry` para `date`:
  - Actualizar `CalorieEntry.calories` con nuevo valor
  - Actualizar `CalorieEntry.updatedAt` (ahora)
- Si no existe:
  - Crear nuevo `CalorieEntry` con:
    - `id` (generado)
    - `patientId` (del input)
    - `date` (del input)
    - `calories` (del input)
    - `source = "NUTRITIONIST"` (único valor en MVP)
    - `createdAt` (ahora)
    - `updatedAt` (ahora)
- Actualizar en `calorieEntries` (array)

**Resultado esperado:**
- Calorías guardadas/actualizadas para la fecha específica
- Badge actualizado mostrando calorías registradas
- Dashboard del paciente actualizado con nuevas calorías
- Toast "Calorías guardadas correctamente"

**Errores posibles:**
- Paciente no encontrado
- Valor de calorías inválido (<= 0, no numérico)
- Fecha inválida
- Error al crear/actualizar entrada

---

### 4.4 `crear_recomendacion`

**Disparado por:** `USUARIO`

**Pantalla:** `/dashboard/paciente/[id]` - Tab "Recomendaciones"

**Datos de entrada:**
- `patientId` (string) - ID del paciente (de URL params)
- `title` (string) - Título de la recomendación (requerido)
- `content` (string) - Contenido completo (requerido)

**Estado leído:**
- `patientId` (de URL)
- `currentUser` (para verificar que es nutricionista)

**Estado modificado:**
- Crear nuevo `Recommendation` con:
  - `id` (generado)
  - `patientId` (del input)
  - `date` (ahora, ISO datetime completo para ordenamiento preciso)
  - `title` (del input)
  - `content` (del input)
  - `type = "NUTRITIONIST"`
  - `read = false`
  - `createdAt` (ahora, campo técnico)
- Agregar a `recommendations` (array)

**Resultado esperado:**
- Nueva recomendación agregada a `recommendations`
- Recomendación visible en lista (primera, por orden descendente)
- Paciente puede verla en su dashboard y pantalla de recomendaciones
- Toast "Recomendación guardada"
- Formulario reseteado

**Errores posibles:**
- Paciente no encontrado
- Título o contenido vacío
- Error al crear recomendación

---

## 5. Acciones de Consulta (Lectura)

### 5.1 `obtener_registros_peso`

**Disparado por:** `SISTEMA`

**Pantalla:** `/dashboard` (paciente) o `/dashboard/paciente/[id]` (nutricionista) - Carga automática

**Datos de entrada:**
- `patientId` (string) - ID del paciente

**Estado leído:**
- `WeightRecord` (filtrar por `patientId`, ordenar por fecha ascendente)

**Estado modificado:** Ninguno

**Resultado esperado:**
- `weightRecords` (array) ordenado por fecha ascendente
- Usado para:
  - Calcular peso actual (último registro)
  - Generar gráfico de evolución de peso

**Errores posibles:**
- Paciente no encontrado
- Error al obtener registros

---

### 5.2 `obtener_entradas_calorias`

**Disparado por:** `SISTEMA`

**Pantalla:** `/dashboard` (paciente) o `/dashboard/paciente/[id]` (nutricionista) - Carga automática

**Datos de entrada:**
- `patientId` (string) - ID del paciente
- `startDate` (date, opcional) - Para filtrar por rango
- `endDate` (date, opcional) - Para filtrar por rango

**Estado leído:**
- `CalorieEntry` (filtrar por `patientId` y opcionalmente por rango de fechas)

**Estado modificado:** Ninguno

**Resultado esperado:**
- `calorieEntries` (array) filtrado
- Usado para:
  - Calcular calorías consumidas del día actual
  - Generar gráfico de balance calórico
  - Mostrar calorías por fecha en fotos

**Errores posibles:**
- Paciente no encontrado
- Error al obtener entradas

---

### 5.3 `obtener_actividades_fisicas`

**Disparado por:** `SISTEMA`

**Pantalla:** `/dashboard` (paciente) o `/dashboard/paciente/[id]` (nutricionista) - Carga automática

**Datos de entrada:**
- `patientId` (string) - ID del paciente
- `date` (date, opcional) - Para filtrar por fecha específica

**Estado leído:**
- `PhysicalActivity` (filtrar por `patientId` y opcionalmente por `date`)

**Estado modificado:** Ninguno

**Resultado esperado:**
- `physicalActivities` (array) filtrado
- Usado para:
  - Calcular calorías gastadas del día actual
  - Generar gráfico de balance calórico

**Errores posibles:**
- Paciente no encontrado
- Error al obtener actividades

---

### 5.4 `obtener_fotos_comidas`

**Disparado por:** `SISTEMA`

**Pantalla:** `/dashboard/paciente/[id]` (nutricionista) - Tab "Fotos de comidas" - Carga automática

**Datos de entrada:**
- `patientId` (string) - ID del paciente
- `date` (date, opcional) - Para filtrar por fecha específica

**Estado leído:**
- `MealPhoto` (filtrar por `patientId` y opcionalmente por `date`)

**Estado modificado:** Ninguno

**Resultado esperado:**
- `mealPhotos` (array) filtrado
- Usado para:
  - Agrupar por fecha (`photosByDate`)
  - Mostrar en tab "Fotos de comidas"

**Errores posibles:**
- Paciente no encontrado
- Error al obtener fotos

---

### 5.5 `obtener_recomendaciones`

**Disparado por:** `SISTEMA`

**Pantalla:** `/dashboard` (paciente), `/dashboard/recomendaciones` (paciente), `/dashboard/paciente/[id]` (nutricionista) - Carga automática

**Datos de entrada:**
- `patientId` (string) - ID del paciente
- `filter` (enum, opcional) - ALL | NUTRITIONIST | AI (solo en pantalla de recomendaciones)

**Estado leído:**
- `Recommendation` (filtrar por `patientId`, ordenar por fecha descendente)
- Si `filter` está presente, filtrar también por `type`

**Estado modificado:** Ninguno

**Resultado esperado:**
- `recommendations` (array) ordenado por fecha descendente
- Si `filter` está presente, filtrado por tipo
- Usado para:
  - Mostrar recomendaciones recientes (primeras 3)
  - Mostrar lista completa con filtros
  - Mostrar en detalle del paciente

**Errores posibles:**
- Paciente no encontrado
- Error al obtener recomendaciones

---

### 5.6 `validar_codigo_nutricionista`

**Disparado por:** `SISTEMA`

**Pantalla:** `/onboarding/paciente?step=2` - Validación al enviar formulario

**Datos de entrada:**
- `code` (string) - Código único (formato NTR-XXXXXX)

**Estado leído:**
- `Nutritionist` por `code`

**Estado modificado:** Ninguno

**Resultado esperado:**
- `valid` (boolean) - true si código existe, false si no existe
- Si válido: `nutritionist` (objeto) con `id` del nutricionista

**Errores posibles:**
- Código con formato inválido
- Error al buscar nutricionista

---

## Resumen de Acciones

### Acciones de Escritura (CREATE/UPDATE)
1. `iniciar_sesion_google` - Crear/obtener usuario
2. `seleccionar_rol_paciente` - Actualizar rol
3. `seleccionar_rol_nutricionista` - Actualizar rol y crear nutricionista
4. `completar_onboarding_paciente_paso1` - Crear paciente
5. `completar_onboarding_paciente_paso2` - Vincular nutricionista
6. `completar_onboarding_nutricionista` - Marcar onboarding completo
7. `registrar_peso_talla` - Crear registro de peso
8. `subir_fotos_comidas` - Crear fotos de comidas
9. `registrar_actividad_fisica` - Crear actividad física
10. `ingresar_calorias_estimadas` - Crear/actualizar entrada de calorías
11. `crear_recomendacion` - Crear recomendación
12. `marcar_recomendacion_leida` - Actualizar recomendación
13. `cerrar_sesion` - Limpiar sesión

### Acciones de Lectura (READ)
14. `obtener_usuario_actual` - Obtener usuario completo
15. `obtener_lista_pacientes` - Obtener pacientes del nutricionista
16. `obtener_detalle_paciente` - Obtener datos completos del paciente
17. `obtener_registros_peso` - Obtener registros de peso
18. `obtener_entradas_calorias` - Obtener entradas de calorías
19. `obtener_actividades_fisicas` - Obtener actividades físicas
20. `obtener_fotos_comidas` - Obtener fotos de comidas
21. `obtener_recomendaciones` - Obtener recomendaciones
22. `validar_codigo_nutricionista` - Validar código de nutricionista

**Total: 22 acciones**

---

## Acciones que NO Existen (Aunque Parezcan Necesarias)

### 1. `editar_perfil_paciente`
**No existe:** No hay acción para editar datos personales después del onboarding
- Solo lectura en `/dashboard/perfil`

### 2. `editar_registro_peso`
**No existe:** No se puede editar o eliminar registros de peso existentes
- Solo creación de nuevos registros

### 3. `eliminar_foto_comida`
**No existe:** No se puede eliminar fotos subidas
- Solo creación de nuevas fotos

### 4. `editar_actividad_fisica`
**No existe:** No se puede editar o eliminar actividades registradas
- Solo creación de nuevas actividades

### 5. `editar_recomendacion`
**No existe:** No se puede editar o eliminar recomendaciones creadas
- Solo creación de nuevas recomendaciones

### 6. `eliminar_recomendacion`
**No existe:** No se puede eliminar recomendaciones
- Solo creación y marcado como leída

### 7. `cambiar_nutricionista`
**No existe:** No se puede cambiar el nutricionista vinculado
- La vinculación es permanente en MVP

### 8. `desvincular_paciente`
**No existe:** El nutricionista no puede desvincular pacientes
- La vinculación es permanente

### 9. `generar_recomendacion_ia`
**No existe:** No hay acción automática para generar recomendaciones con IA
- Solo creación manual por nutricionista

### 10. `exportar_datos`
**No existe:** No se puede exportar datos (PDF, Excel, etc.)
- Solo visualización en pantalla

### 11. `compartir_codigo_qr`
**No existe:** No hay generación de QR o link compartible para código
- Solo copia manual de texto

### 12. `buscar_pacientes`
**No existe:** No hay búsqueda o filtrado de pacientes
- Solo lista completa

### 13. `filtrar_registros_por_fecha`
**No existe:** No hay filtros avanzados de fecha en registros
- Solo visualización completa o del día actual

### 14. `notificar_nueva_recomendacion`
**No existe:** No hay sistema de notificaciones
- Solo visualización en pantalla

---

Este documento define todos los contratos de acciones que la GUI actual permite. Cada acción está completamente especificada con datos de entrada, estados y resultados esperados.

