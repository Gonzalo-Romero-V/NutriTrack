# NutriTrack – Documento de Definición (MVP Feria)

## 1. Visión General

**NutriTrack** es una aplicación web orientada al seguimiento nutricional diario, diseñada para demostrar de forma clara y funcional la interacción entre pacientes y nutricionistas, combinando visualización de métricas, registro de datos y generación de recomendaciones asistidas por IA.

El MVP está pensado para una **feria de emprendimiento**, por lo que prioriza:

* Claridad visual y experiencia de usuario
* Flujo funcional completo y demostrable
* Coherencia de datos persistentes
* Simplicidad técnica (sin sobreingeniería)

No es un sistema clínico ni un producto médico certificado.

---

## 2. Objetivo del MVP

Permitir que:

* Un **paciente** registre su información nutricional básica y diaria.
* Un **nutricionista** supervise, complete y recomiende ajustes.
* El sistema muestre métricas claras (estado actual e histórico).
* Una **IA genere recomendaciones** basadas en datos y priorizando criterio humano.

---

## 3. Alcance y Exclusiones

### Incluye

* Autenticación con Google
* Roles diferenciados (Paciente / Nutricionista)
* Persistencia de datos
* Dashboards con gráficos simples
* Recomendaciones automáticas

### No incluye

* Diagnóstico médico
* Integración con wearables
* Cálculo automático de calorías por imagen
* Cambio de nutricionista
* Multi-nutricionista por paciente

---

## 4. Roles del Sistema

### 4.1 Paciente

Funciones principales:

* Registro y login mediante Google
* Completar perfil personal
* Visualizar su estado nutricional
* Registrar información periódica
* Subir evidencia de alimentación
* Ver recomendaciones

Datos personales requeridos:

* Nombres
* Edad
* Sexo
* Talla
* Peso inicial

Datos periódicos:

* Peso (editable, histórico)
* Talla (opcional)

Datos diarios:

* Fotos de comidas (una o varias por día)
* Descripción textual de actividad física

---

### 4.2 Nutricionista

Funciones principales:

* Registro y login mediante Google
* Visualizar su código único de vinculación
* Ver lista de pacientes vinculados
* Acceder al detalle de cada paciente
* Revisar fotos de comidas
* Ingresar calorías estimadas
* Escribir recomendaciones humanas

---

## 5. Vinculación Paciente – Nutricionista

### Modelo elegido (MVP)

**Código único de nutricionista**

* Cada nutricionista posee un código único generado automáticamente.
* El paciente se registra de forma autónoma.
* Durante el onboarding, el paciente ingresa el código de su nutricionista.
* La vinculación es directa, inmediata y permanente (en el MVP).

### Razones de la decisión

* Reduce pantallas y estados intermedios
* Evita lógica de solicitudes/aprobaciones
* Simplifica UX y backend
* Ideal para MVP rápido y demostrable

---

## 6. Flujo de Autenticación y Onboarding

### Paciente

1. Login con Google
2. Completar datos personales
3. Ingresar código de nutricionista
4. Acceso al dashboard principal

### Nutricionista

1. Login con Google
2. Perfil creado automáticamente
3. Visualización de código único
4. Acceso a panel de pacientes

---

## 7. Dashboards

### 7.1 Dashboard del Paciente

Vista central principal tras iniciar sesión.

Métricas principales:

* Calorías ingeridas (del día)
* Calorías gastadas (estimadas)
* Balance calórico diario
* IMC (calculado automáticamente)

Históricos:

* Evolución de peso
* Evolución de balance calórico

Secciones visibles:

* Panel central: métricas y gráficos
* Panel lateral:

  * Dashboard
  * Registrar datos
  * Registrar alimentación

---

### 7.2 Dashboard del Nutricionista

Vista por paciente:

* Datos personales
* Históricos completos
* Balance calórico
* IMC

Panel principal:

* Listado de pacientes vinculados

---

## 8. Registro de Alimentación

### Paciente

* Subida de una o varias fotos por día
* Las fotos se almacenan como referencia
* No se procesan automáticamente

### Nutricionista

* Visualiza las fotos por fecha
* Ingresa manualmente las calorías estimadas
* Las calorías alimentan el balance diario

---

## 9. Registro de Actividad Física

* El paciente describe su actividad física diaria en texto libre.
* El sistema aplica una estimación simple (mock) de calorías gastadas basada en palabras clave.
* No se utiliza IA para el cálculo.

---

## 10. Inteligencia Artificial (Recomendaciones)

### Rol de la IA

La IA **no decide datos base**.

Función:

* Analizar:

  * Balance calórico
  * Histórico reciente
  * Recomendaciones humanas
* Generar recomendaciones orientativas

Regla clave:

* Las recomendaciones del nutricionista humano tienen prioridad.
* La IA las complementa, no las contradice.

Implementación:

* Uso de API externa
* Prompt simple
* Sin fine-tuning

---

## 11. Datos y Persistencia

* Base de datos relacional simple
* Persistencia real de usuarios y registros
* Datos pueden ser simulados, pero coherentes

---

## 12. Prioridades del MVP

1. Flujo completo y funcional
2. GUI moderna, clara y demostrable
3. Coherencia visual y lógica
4. Persistencia mínima suficiente
5. Simplicidad técnica

---

## 13. Estrategia de Construcción

### Enfoque Top-Down

1. Definición de pantallas y flujos
2. Construcción de GUI (Next.js)
3. Definición de estados y datos requeridos
4. API mínima
5. Modelo de datos
6. Integración de IA

Razón:

* Reduce errores de diseño
* Alinea backend a necesidades reales de UI
* Cursor trabaja mejor con este orden

---

## 14. Decisiones Técnicas Confirmadas (Pre-API)

### 14.1 Determinación de Onboarding Completo

**Decisión:** No se utiliza un flag explícito `onboardingComplete`.

El estado de onboarding se infiere a partir de los datos existentes:

- **Paciente:** Onboarding completo si existe entidad `Patient` y `nutritionistId` no es null
- **Nutricionista:** Onboarding completo si existe entidad `Nutritionist`

**Motivo:** Reduce estados redundantes, evita inconsistencias y simplifica lógica para el MVP.

### 14.2 Cálculo de Calorías Gastadas

**Decisión:** El cálculo de `estimatedCalories` se realiza en el **frontend** como mock determinístico basado en palabras clave simples.

El backend acepta el valor calculado y lo persiste sin recalcular.

**Motivo:** Reduce complejidad, acelera implementación y es suficiente para demo.

### 14.3 Registro de Peso

**Decisión:** Un paciente puede registrar solo un peso por día. Esta es una regla de negocio validada en el backend.

Si ya existe un registro para esa fecha, se rechaza el nuevo.

### 14.4 Calorías Consumidas (CalorieEntry)

**Decisión:** 
- Las calorías consumidas solo pueden ser creadas o modificadas por el nutricionista
- El campo `source` se mantiene solo como `NUTRITIONIST` (no existe `SYSTEM` en el MVP)
- Si existe una entrada para una fecha: se actualiza `calories` y `updatedAt`
- Si no existe: se crea una nueva entrada

### 14.5 Recomendaciones

**Decisión:**
- Orden de visualización: más recientes primero (`date` descendente)
- Si misma fecha: Nutricionista antes que IA
- Campo `date`: se utiliza datetime completo (ISO)

### 14.6 Campos Técnicos

**Decisión:** Campos como `createdAt` y `updatedAt` existen en backend pero no se muestran en la UI. Se consideran campos técnicos internos.

### 14.7 Validación de Código de Nutricionista

**Decisión:**
- Validación solo al enviar el formulario (no en tiempo real)
- No hay límite de intentos
- Error mostrado: "Código no encontrado. Verifica el código e intenta nuevamente."

---

## 15. Estado del Documento

Este documento define completamente el alcance del MVP de NutriTrack y sirve como:

* Referencia conceptual
* Base para prompts de IA
* Guía de implementación

Cualquier cambio debe reflejarse aquí antes de modificar prompts o código.

**Estado:** Modelo conceptual cerrado. Decisiones críticas resueltas. Listo para definición de API.
