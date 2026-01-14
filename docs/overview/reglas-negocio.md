# Reglas de Negocio Fundamentales

## Introducción

Este documento consolida las reglas de negocio fundamentales que rigen el sistema NutriTrack. Estas reglas son la base conceptual sobre la cual se construye toda la funcionalidad, independientemente de la implementación técnica.

**Propósito:** Establecer una única fuente de verdad para las reglas de dominio que deben cumplirse en todo el sistema.

**Alcance:** Reglas de negocio esenciales que definen el comportamiento esperado del sistema, sin entrar en detalles de implementación técnica.

---

## Principios Fundamentales

### Visión del Sistema

NutriTrack es una aplicación de seguimiento nutricional que conecta pacientes con nutricionistas, permitiendo:
- Registro y visualización de métricas nutricionales
- Supervisión profesional del progreso del paciente
- Generación de recomendaciones personalizadas

**No es un sistema clínico ni un producto médico certificado.**

### Roles del Sistema

**Paciente (PATIENT)**
- Registra sus propios datos nutricionales
- Visualiza su progreso y métricas
- Recibe recomendaciones de su nutricionista

**Nutricionista (NUTRITIONIST)**
- Supervisa pacientes vinculados
- Asigna calorías a fotos de comida
- Crea recomendaciones personalizadas
- Visualiza métricas agregadas de pacientes

**Regla fundamental:** Un usuario es PATIENT **O** NUTRITIONIST, nunca ambos.

### Modelo de Relación

**Vinculación Paciente-Nutricionista**
- Relación 1:N (un nutricionista, múltiples pacientes)
- Un paciente tiene un solo nutricionista asignado
- Vinculación mediante código único del nutricionista
- Vinculación permanente en MVP (no se puede cambiar)

---

## Reglas de Dominio

### Usuario y Roles

**RB-001: Exclusividad de Roles**
- Un usuario solo puede tener un rol: PATIENT o NUTRITIONIST
- El rol puede ser `null` durante el onboarding
- Una vez asignado, el rol no puede cambiarse en MVP

**RB-002: Onboarding por Inferencia**
- El estado de onboarding se infiere de los datos existentes
- **Paciente:** Onboarding completo si existe `Patient` y `nutritionistId` no es null
- **Nutricionista:** Onboarding completo si existe `Nutritionist`
- No se utiliza flag explícito `onboardingComplete`

**RB-003: Creación de Perfiles**
- Al seleccionar rol NUTRITIONIST: se crea automáticamente entidad `Nutritionist` con código único
- Al seleccionar rol PATIENT: solo se actualiza `User.role`, no se crea `Patient` hasta completar formulario

### Datos del Paciente

**RB-004: Registro de Peso**
- Un paciente puede tener **un solo registro de peso por día**
- Si existe registro para una fecha, se actualiza (upsert)
- Si no existe, se crea nuevo registro
- La altura es opcional en cada registro

**RB-005: Fotos de Comida**
- Un paciente puede subir **múltiples fotos de comida por día**
- Las fotos pueden tener descripción opcional (máximo 500 caracteres)
- Las fotos se almacenan como referencia visual
- El nutricionista asigna calorías a las fotos posteriormente

**RB-006: Actividades Físicas**
- Un paciente puede registrar **múltiples actividades físicas por día**
- Cada actividad requiere descripción y calorías estimadas
- Las calorías se estiman en frontend (mock determinístico) o se actualizan por nutricionista

**RB-007: Rangos Válidos de Datos**
- **Edad:** 1-120 años
- **Altura:** 50-250 cm
- **Peso:** 20-300 kg
- Valores fuera de rango se rechazan con error de validación

### Calorías

**RB-008: Autoridad sobre Calorías**
- **Solo el nutricionista** puede crear o modificar entradas de calorías
- El paciente no puede asignar calorías directamente
- Las calorías se asignan a fotos de comida o como entradas independientes

**RB-009: Fuente Única de Calorías**
- Todas las calorías consumidas provienen de `CalorieEntry`
- `CalorieEntry` puede estar vinculado a `MealPhoto` (opcional)
- Múltiples entradas de calorías por día permitidas

**RB-010: Balance Calórico**
- Balance = Calorías Consumidas - Calorías Gastadas
- Calorías Consumidas: suma de `CalorieEntry` del día (incluye tanto entradas independientes como las vinculadas a `MealPhoto`)
- Calorías Gastadas: suma de `PhysicalActivity.estimatedCalories` del día
- Balance positivo = superávit, negativo = déficit
- **Nota:** `CalorieEntry` es la fuente única de todas las calorías consumidas, independientemente de si están vinculadas a una foto de comida o son entradas independientes creadas por el nutricionista

### Recomendaciones

**RB-011: Prioridad de Recomendaciones**
- Las recomendaciones del nutricionista tienen **prioridad sobre las de IA**
- La IA complementa, no contradice las recomendaciones humanas
- Orden de visualización: fecha DESC → createdAt DESC → tipo (NUTRITIONIST antes AI)

**RB-012: Tipos de Recomendaciones**
- **NUTRITIONIST:** Creada manualmente por el nutricionista
- **AI:** Generada automáticamente por IA (futuro)
- Solo nutricionista puede crear recomendaciones de tipo NUTRITIONIST

**RB-013: Estado de Lectura**
- Las recomendaciones tienen estado `read` (leída/no leída)
- Solo el paciente puede marcar recomendaciones como leídas
- Estado inicial: `read = false`

---

## Reglas de Validación Temporal

**RB-014: Fechas Futuras**
- **No se permiten fechas futuras** en ningún registro
- Validación aplicada en backend antes de persistir
- Error: "Future dates are not allowed"

**RB-015: Ventana Temporal de Registro**
- Actividades físicas y fotos de comida: máximo **1 semana atrás**
- Registros de peso: sin límite hacia atrás (histórico completo)
- Validación: fecha debe estar dentro de la última semana y no ser futura

**RB-016: Normalización de Fechas**
- Todas las fechas se normalizan a **UTC midnight** (`00:00:00Z`)
- Evita problemas de timezone en cálculos y comparaciones
- Fechas sin hora se interpretan como inicio del día en UTC

---

## Reglas de Permisos y Acceso

**RB-017: Acceso del Paciente**
- Un paciente **solo puede acceder a sus propios datos**
- No puede ver datos de otros pacientes
- No puede modificar datos de otros pacientes
- Validación mediante `patientId` del usuario autenticado

**RB-018: Acceso del Nutricionista**
- Un nutricionista **solo puede acceder a pacientes vinculados a él**
- Debe validar pertenencia antes de cualquier operación sobre paciente
- No puede acceder a pacientes de otros nutricionistas
- Error si intenta acceder a paciente no vinculado: "Patient does not belong to this nutritionist"

**RB-019: Validación de Pertenencia**
- Toda operación sobre paciente requiere validar `patient.nutritionistId === nutritionist.id`
- Validación aplicada en backend antes de cualquier modificación
- Operaciones afectadas: ver detalles, crear recomendaciones, asignar calorías

---

## Reglas de Cálculos

**RB-020: Cálculo de BMI**
- BMI = peso (kg) / (altura (m))²
- Se calcula en **frontend** para dashboard del paciente
- Se calcula en **backend** para endpoint de lista de pacientes del nutricionista
- Valores plausibles: 10-90 (validación implícita)

**RB-021: Cálculo de Balance Calórico**
- Se calcula en **frontend** usando datos del dashboard
- Balance diario: suma de entradas del día - suma de actividades del día
- Balance semanal: agregación de balances diarios (últimos 7 días)

**RB-022: Estimación de Calorías de Actividad**
- Estimación realizada en **frontend** mediante mock determinístico
- Basado en palabras clave y tiempo mencionado en descripción
- El backend acepta el valor calculado sin recalcular
- El nutricionista puede actualizar el valor estimado

---

## Reglas de Vinculación

**RB-023: Código Único de Nutricionista**
- Formato: `NTR-XXXXXX` (6 caracteres alfanuméricos)
- Generado automáticamente al crear nutricionista
- Código único en todo el sistema
- No se puede modificar después de creación

**RB-024: Proceso de Vinculación**
- El paciente ingresa código durante onboarding (paso 2)
- Validación de formato antes de buscar nutricionista
- Si código existe: vinculación inmediata
- Si código no existe: error "Código no encontrado. Verifica el código e intenta nuevamente."
- No hay límite de intentos

**RB-025: Permanencia de Vinculación**
- La vinculación paciente-nutricionista es **permanente en MVP**
- No se puede cambiar de nutricionista después de vincular
- No se puede desvincular paciente de nutricionista
- Esta limitación es específica del MVP

---

## Reglas de Ordenamiento y Visualización

**RB-026: Ordenamiento de WeightRecords**
- Ordenados por **fecha ASC** (ascendente)
- Propósito: mostrar evolución histórica del peso
- Útil para gráficos de tendencia

**RB-027: Ordenamiento de Recommendations**
- Ordenadas por **fecha DESC** (descendente) - más recientes primero
- Si misma fecha: ordenadas por `createdAt DESC`
- Si misma fecha y mismo `createdAt`: NUTRITIONIST antes que AI
- Propósito: mostrar recomendaciones más recientes primero

**RB-028: Ordenamiento de MealPhotos**
- Ordenadas por **fecha DESC** (descendente) - más recientes primero
- Propósito: mostrar fotos más recientes primero en vista del nutricionista

**RB-029: Ordenamiento de CalorieEntries**
- Sin ordenamiento específico requerido
- Agrupadas por fecha para cálculos de balance

**RB-030: Ordenamiento de PhysicalActivities**
- Sin ordenamiento específico requerido
- Agrupadas por fecha para cálculos de balance

---

## Limitaciones del MVP

Estas funcionalidades **NO están incluidas** en el MVP actual:

**EX-001: Integración con Google Fit**
- No hay sincronización automática de datos de wearables
- Los datos se registran manualmente
- Futuro: integración con Google Fit API

**EX-002: Cambio de Nutricionista**
- No se puede cambiar de nutricionista después de vincular
- Vinculación permanente en MVP
- Futuro: soporte para cambio de nutricionista

**EX-003: Múltiples Nutricionistas**
- Un paciente solo puede tener un nutricionista
- No hay soporte para equipos de nutricionistas
- Futuro: soporte para múltiples nutricionistas por paciente

**EX-004: Cálculo Automático de Calorías**
- No hay reconocimiento de imagen para calcular calorías automáticamente
- Las calorías se asignan manualmente por el nutricionista
- Futuro: integración con IA para reconocimiento de alimentos

**EX-005: Diagnóstico Médico**
- No se proporciona diagnóstico médico
- No se reemplaza consulta médica profesional
- El sistema es una herramienta de seguimiento, no de diagnóstico

**EX-006: Generación Automática de Recomendaciones con IA**
- No hay generación automática de recomendaciones con IA en MVP
- Solo recomendaciones manuales del nutricionista
- Futuro: integración con OpenAI para recomendaciones automáticas

---

## Resumen de Reglas Críticas

### Reglas que NO pueden violarse

1. **Un registro de peso por día** - Constraint único en BD
2. **Solo nutricionista modifica calorías** - Validación de rol en backend
3. **Paciente solo accede a sus datos** - Validación de pertenencia
4. **Nutricionista solo accede a pacientes vinculados** - Validación de pertenencia
5. **No fechas futuras** - Validación temporal en backend
6. **Un usuario, un rol** - Constraint en modelo de datos
7. **Vinculación permanente** - Sin funcionalidad de cambio en MVP

### Reglas que pueden evolucionar

1. Estimación de calorías (mock → IA)
2. Ordenamiento de recomendaciones (puede ajustarse)
3. Ventana temporal de registro (puede extenderse)
4. Cálculo de BMI (puede moverse completamente a backend)

---

## Mantenimiento del Documento

Este documento debe actualizarse cuando:
- Se agreguen nuevas reglas de negocio
- Se modifiquen reglas existentes
- Se eliminen limitaciones del MVP
- Se identifiquen inconsistencias entre código y reglas

**Principio:** Las reglas de negocio documentadas aquí deben reflejar fielmente el comportamiento del sistema implementado.

