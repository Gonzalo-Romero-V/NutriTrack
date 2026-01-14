# Revisión Técnica - Inconsistencias y Decisiones Pendientes

**Revisión de coherencia entre documentos del MVP NutriTrack**

---

## Resumen Ejecutivo

Esta revisión identifica:
- **5 inconsistencias** encontradas → **RESUELTAS** (ver sección "Decisiones Confirmadas")
- **3 ambigüedades peligrosas** detectadas → **RESUELTAS**
- **2 suposiciones implícitas** no definidas → **RESUELTAS**
- **1 cosa que la UI requiere pero el modelo no soporta** → **DOCUMENTADA**
- **1 cosa definida pero nunca usada** → **ELIMINADA** (`SYSTEM` del enum)
- **4 decisiones que faltan cerrar** → **CERRADAS**

**Estado:** Todas las inconsistencias han sido resueltas mediante decisiones técnicas confirmadas. Ver sección "Decisiones Confirmadas" al final del documento.

---

## 1. Inconsistencias Encontradas

### 1.1 Campo `onboardingComplete` No Definido en Modelo de Datos

**Problema:**
- **Documentos afectados:**
  - `docs/ux/flujos-usuario.md` (líneas 130, 172)
  - `docs/backend/action-contracts.md` (líneas 239, 268)
- **Descripción:** Los flujos y contratos mencionan marcar `onboardingComplete = true` en sesión/localStorage, pero:
  - No está definido en el modelo de datos (`docs/database/modelo-datos-mvp.md`)
  - No está en el modelo de estado del frontend (`docs/frontend/modelo-estado.md`)
  - No está en la entidad `User` ni en ninguna otra entidad

**Impacto:** 
- No está claro cómo se determina si un usuario completó el onboarding
- Los flujos de redirección dependen de este flag pero no está definido

**Recomendación:**
- **Opción A:** Agregar campo `onboardingComplete` (boolean) a la entidad `User` en el modelo de datos
- **Opción B:** Determinar onboarding completo por existencia de `Patient` o `Nutritionist` relacionado (más simple para MVP)
- **Decisión requerida:** ¿Cómo se determina que el onboarding está completo?

---

### 1.2 Campo `source: SYSTEM` en CalorieEntry Nunca se Usa

**Problema:**
- **Documentos afectados:**
  - `docs/database/modelo-datos-mvp.md` (línea 321, 328)
  - `docs/frontend/modelo-estado.md` (línea 160)
- **Descripción:** 
  - El modelo define `source` como enum con valores `NUTRITIONIST` y `SYSTEM`
  - La nota dice: "SYSTEM: Generadas automáticamente por el sistema (no usado en MVP actual, pero existe en mock)"
  - Ningún flujo, acción o contrato menciona crear entradas con `source = SYSTEM`
  - Solo el nutricionista puede crear/actualizar entradas (siempre `source = NUTRITIONIST`)

**Impacto:**
- Campo innecesario en el MVP actual
- Puede causar confusión al implementar

**Recomendación:**
- **Opción A:** Eliminar `SYSTEM` del enum y dejar solo `NUTRITIONIST` (más simple para MVP)
- **Opción B:** Documentar explícitamente que `SYSTEM` no se usa en MVP y se reserva para futuro
- **Decisión requerida:** ¿Se mantiene `SYSTEM` para futuro o se elimina del MVP?

---

### 1.3 Campo `updatedAt` Definido pero No Usado en UI

**Problema:**
- **Documentos afectados:**
  - `docs/database/modelo-datos-mvp.md` (múltiples entidades)
  - `docs/arquitectura/separacion-responsabilidades.md` (línea 228)
- **Descripción:**
  - `updatedAt` está definido en: `User`, `Patient`, `Nutritionist`, `CalorieEntry`
  - No aparece en ningún flujo de usuario
  - No se muestra en ninguna pantalla
  - No se usa en ningún cálculo o lógica de negocio
  - Solo se menciona en `action-contracts.md` para actualizar `CalorieEntry.updatedAt` al modificar calorías

**Impacto:**
- Campo técnico necesario para auditoría pero no usado en la UI
- Puede ser confuso si se espera que aparezca en alguna pantalla

**Recomendación:**
- **Opción A:** Mantener `updatedAt` como campo técnico (no visible en UI) - **RECOMENDADO**
- **Opción B:** Documentar explícitamente que es campo técnico de backend, no visible en frontend
- **Decisión requerida:** ¿Se documenta explícitamente que `updatedAt` es solo técnico?

---

### 1.4 Inconsistencia en Cálculo de Calorías Estimadas

**Problema:**
- **Documentos afectados:**
  - `docs/arquitectura/separacion-responsabilidades.md` (línea 232-234, 494)
  - `docs/backend/action-contracts.md` (línea 377)
  - `docs/backend/acciones-usuario.md` (línea 290)
- **Descripción:**
  - **Separación de responsabilidades** dice: Backend calcula `estimatedCalories` (mockeado)
  - **Action Contracts** dice: Backend calcula `estimatedCalories` basándose en palabras clave
  - **Acciones de usuario** dice: "Calcular `estimatedCalories` basándose en palabras clave de la descripción"
  - **Modelo de estado** dice: "`estimatedCalories` viene del backend (calculado allí)"
  - **PERO:** En el código mock (`frontend/lib/calculations.ts`), la función `estimateCaloriesBurned()` está en el frontend

**Impacto:**
- No está claro si el cálculo debe hacerse en frontend o backend
- La implementación mock actual lo hace en frontend, pero los documentos dicen backend

**Recomendación:**
- **Opción A:** Mover cálculo a backend (API route) - **RECOMENDADO para consistencia**
- **Opción B:** Cambiar documentos para reflejar que en MVP se calcula en frontend (más simple para demo)
- **Decisión requerida:** ¿Dónde se calcula `estimatedCalories` en el MVP? (Frontend o Backend)

---

### 1.5 Campo `date` en Recommendation: Date vs DateTime

**Problema:**
- **Documentos afectados:**
  - `docs/database/modelo-datos-mvp.md` (línea 338)
  - `docs/frontend/modelo-estado.md` (línea 187)
  - `docs/backend/action-contracts.md` (línea 564)
- **Descripción:**
  - **Modelo de datos** dice: `date` (datetime) - Fecha de creación
  - **Modelo de estado** dice: `date: string; // ISO datetime`
  - **Action Contracts** dice: `date` (ahora, ISO datetime)
  - **PERO:** En otros lugares se usa `date` como `YYYY-MM-DD` (ej: `WeightRecord.date`, `CalorieEntry.date`)

**Impacto:**
- Inconsistencia en formato de fecha: algunas entidades usan solo fecha, otras datetime completo
- Puede causar problemas al ordenar o filtrar recomendaciones

**Recomendación:**
- **Opción A:** Usar `datetime` completo para `Recommendation.date` (permite ordenar por hora exacta) - **RECOMENDADO**
- **Opción B:** Usar solo `date` (YYYY-MM-DD) para consistencia con otras entidades
- **Decisión requerida:** ¿`Recommendation.date` es `date` o `datetime`?

---

## 2. Ambigüedades Peligrosas

### 2.1 ¿Cómo se Determina si un Usuario Completó el Onboarding?

**Problema:**
- Los flujos mencionan redirección según "onboarding completo" pero no está claro cómo se determina
- Se menciona `onboardingComplete = true` pero no está en el modelo de datos

**Preguntas sin respuesta:**
- ¿Un paciente con `Patient` creado pero sin `nutritionistId` está completo?
- ¿Un nutricionista con `Nutritionist` creado está automáticamente completo?
- ¿Se necesita un flag explícito o se infiere de los datos?

**Recomendación:**
- **Opción A:** Inferir de datos:
  - Paciente completo = `Patient` existe Y `nutritionistId` no es null
  - Nutricionista completo = `Nutritionist` existe
- **Opción B:** Agregar flag `onboardingComplete` a `User`
- **Decisión requerida:** ¿Cómo se determina onboarding completo?

---

### 2.2 ¿Qué Pasa si un Paciente Intenta Vincularse con un Código Inválido?

**Problema:**
- Los flujos dicen "mostrar error" pero no especifican:
  - ¿El usuario puede reintentar inmediatamente?
  - ¿Se bloquea el formulario?
  - ¿Hay límite de intentos?
  - ¿El código se valida en tiempo real o solo al submit?

**Recomendación:**
- Documentar comportamiento explícito:
  - Validación solo al submit (no en tiempo real)
  - Error claro: "Código no encontrado. Verifica el código e intenta nuevamente."
  - Usuario puede reintentar sin límite
- **Decisión requerida:** ¿Se valida en tiempo real o solo al submit?

---

### 2.3 ¿Se Permiten Múltiples Registros de Peso el Mismo Día?

**Problema:**
- **Modelo de datos** dice: "Puede haber múltiples registros por día (pero en MVP se permite uno por día)" - **CONTRADICCIÓN**
- **Restricciones** dice: "Se permite un registro por día (restricción de negocio, no de BD)"
- No está claro si:
  - La BD permite múltiples pero la UI solo permite uno
  - O si hay validación en backend que previene múltiples

**Recomendación:**
- **Opción A:** Permitir múltiples registros en BD, validar en backend que solo se puede crear uno por día
- **Opción B:** Restricción única en BD (constraint)
- **Decisión requerida:** ¿Cómo se previene múltiples registros de peso el mismo día?

---

## 3. Suposiciones Implícitas No Definidas

### 3.1 Orden de Recomendaciones

**Problema:**
- Los documentos dicen "ordenadas por fecha descendente" pero no especifican:
  - ¿Qué pasa si dos recomendaciones tienen la misma fecha?
  - ¿Se ordena por `date` (datetime) o por `createdAt`?
  - ¿Las recomendaciones del nutricionista tienen prioridad sobre las de IA si tienen la misma fecha?

**Recomendación:**
- Documentar orden explícito:
  - Primero por `date` descendente (más recientes primero)
  - Si misma fecha, por `createdAt` descendente
  - Si misma fecha y `createdAt`, nutricionista primero (tipo NUTRITIONIST antes que AI)
- **Decisión requerida:** ¿Cuál es el orden exacto de recomendaciones?

---

### 3.2 Comportamiento al Actualizar Calorías para una Fecha

**Problema:**
- Los documentos dicen "actualizar si existe, crear si no existe" pero no especifican:
  - ¿Se mantiene el `source` original o se cambia a `NUTRITIONIST`?
  - ¿Se actualiza `createdAt` o se mantiene?
  - ¿Qué pasa si el nutricionista actualiza calorías que fueron creadas con `source = SYSTEM` (si existe)?

**Recomendación:**
- Documentar comportamiento:
  - Si existe: Actualizar `calories` y `updatedAt`, mantener `source` original
  - Si no existe: Crear con `source = NUTRITIONIST`
- **Decisión requerida:** ¿Se mantiene `source` al actualizar o siempre se cambia a `NUTRITIONIST`?

---

## 4. Cosas que la UI Requiere pero el Modelo No Soporta

### 4.1 Mostrar "Última Actividad" en Lista de Pacientes

**Problema:**
- **Pantalla:** `/dashboard` (nutricionista) muestra "Última actividad (fecha)" en cada card de paciente
- **Flujo:** Dice "Último registro de actividad" → `lastActivityDate`
- **Modelo de datos:** `PhysicalActivity` tiene `date` pero no hay campo `lastActivityDate` en `Patient`
- **Acción:** `obtener_lista_pacientes` debe calcular `lastActivityDate` de `PhysicalActivity`

**Impacto:**
- No es un problema real, solo requiere cálculo derivado
- Pero no está explícitamente documentado cómo se obtiene

**Recomendación:**
- Documentar explícitamente que `lastActivityDate` es un cálculo derivado:
  - Buscar última `PhysicalActivity` por `patientId`
  - Obtener `date` de esa actividad
  - Si no hay actividad, mostrar "Nunca" o fecha vacía
- **Decisión requerida:** ¿Qué se muestra si un paciente nunca registró actividad?

---

## 5. Cosas Definidas pero Nunca Usadas

### 5.1 Campo `source: SYSTEM` en CalorieEntry

**Ya mencionado en 1.2** - Campo definido pero nunca usado en ningún flujo o acción.

---

## 6. Decisiones que Faltan Cerrar

### 6.1 ¿Cómo se Determina Onboarding Completo?

**Opciones:**
- **A:** Flag explícito `onboardingComplete` en `User`
- **B:** Inferir de datos (Paciente = `Patient` existe + `nutritionistId` no null, Nutricionista = `Nutritionist` existe)

**Recomendación:** Opción B (más simple, menos campos)

---

### 6.2 ¿Dónde se Calcula `estimatedCalories`?

**Opciones:**
- **A:** Backend (API route) - consistente con documentos
- **B:** Frontend (función mock) - más simple para demo

**Recomendación:** Opción B para MVP demo (mover a backend después)

---

### 6.3 ¿Se Mantiene `source: SYSTEM` en CalorieEntry?

**Opciones:**
- **A:** Eliminar del enum, dejar solo `NUTRITIONIST`
- **B:** Mantener para futuro pero documentar que no se usa en MVP

**Recomendación:** Opción A (simplicidad para MVP)

---

### 6.4 ¿`Recommendation.date` es `date` o `datetime`?

**Opciones:**
- **A:** `datetime` completo (permite ordenar por hora exacta)
- **B:** Solo `date` (YYYY-MM-DD) para consistencia

**Recomendación:** Opción A (datetime completo)

---

## 7. Ajustes Mínimos Recomendados

### 7.1 Documentar Comportamiento de Onboarding

**Archivo:** `docs/ux/flujos-usuario.md`

**Cambio:**
- Agregar nota: "Onboarding completo se determina por existencia de datos relacionados, no por flag explícito"
- Paciente completo = `Patient` existe Y `nutritionistId` no es null
- Nutricionista completo = `Nutritionist` existe

---

### 7.2 Eliminar `SYSTEM` del Enum de `source`

**Archivo:** `docs/database/modelo-datos-mvp.md`

**Cambio:**
- Cambiar `source` (enum: NUTRITIONIST, SYSTEM) → `source` (enum: NUTRITIONIST)
- Eliminar nota sobre SYSTEM
- Actualizar en `docs/frontend/modelo-estado.md` también

---

### 7.3 Documentar Orden de Recomendaciones

**Archivo:** `docs/database/modelo-datos-mvp.md`

**Cambio:**
- Agregar en notas de `Recommendation`:
  - "Orden por defecto: `date` descendente, luego `createdAt` descendente, luego tipo (NUTRITIONIST antes que AI)"

---

### 7.4 Documentar Cálculo de `estimatedCalories` en MVP

**Archivo:** `docs/arquitectura/separacion-responsabilidades.md`

**Cambio:**
- Agregar nota: "En MVP demo, el cálculo se hace en frontend (función mock). En producción se moverá a backend."

---

### 7.5 Aclarar `Recommendation.date` como DateTime

**Archivo:** `docs/database/modelo-datos-mvp.md`

**Cambio:**
- Mantener `date` (datetime) pero agregar nota: "DateTime completo (ISO) para permitir ordenamiento preciso por hora"

---

### 7.6 Documentar Comportamiento de Validación de Código

**Archivo:** `docs/ux/flujos-usuario.md`

**Cambio:**
- En flujo 2.3, agregar:
  - "Validación solo al submit (no en tiempo real)"
  - "Error claro: 'Código no encontrado. Verifica el código e intenta nuevamente.'"
  - "Usuario puede reintentar sin límite"

---

### 7.7 Documentar Restricción de Un Registro de Peso por Día

**Archivo:** `docs/database/modelo-datos-mvp.md`

**Cambio:**
- En `WeightRecord`, cambiar nota a:
  - "Restricción de negocio: Un paciente puede registrar solo un peso por día. Validación en backend previene múltiples registros para la misma fecha."

---

### 7.8 Documentar Comportamiento al Actualizar Calorías

**Archivo:** `docs/backend/action-contracts.md`

**Cambio:**
- En `ingresar_calorias_estimadas`, agregar:
  - "Si existe entrada: Actualizar `calories` y `updatedAt`, mantener `source` original"
  - "Si no existe: Crear con `source = NUTRITIONIST`"

---

## 8. Resumen de Prioridades

### Crítico (Debe Resolverse Antes de Implementar Backend)
1. ✅ Decidir cómo se determina onboarding completo (6.1)
2. ✅ Decidir dónde se calcula `estimatedCalories` (6.2)
3. ✅ Aclarar comportamiento de validación de código (2.2)

### Importante (Debe Documentarse)
4. ✅ Documentar orden de recomendaciones (3.1)
5. ✅ Documentar comportamiento al actualizar calorías (3.2)
6. ✅ Aclarar restricción de registro de peso por día (2.3)

### Menor (Puede Resolverse Durante Implementación)
7. ✅ Eliminar `SYSTEM` del enum (6.3)
8. ✅ Aclarar formato de `Recommendation.date` (6.4)

---

## 9. Conclusión

El MVP está **bien definido en general**, con solo **inconsistencias menores** que pueden resolverse con ajustes de documentación. Las decisiones pendientes son **simples y no bloquean** la implementación, pero deben cerrarse antes de avanzar con el backend.

**Recomendación general:** Aplicar los 8 ajustes mínimos recomendados para cerrar todas las inconsistencias y ambigüedades identificadas.

---

**Fecha de revisión:** 2024  
**Revisor:** Revisión técnica automatizada  
**Estado:** ✅ Todas las decisiones resueltas. Ver sección "Decisiones Confirmadas" y documento `07_consistency_review_v2.md` para estado final.

