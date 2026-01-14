# NutriTrack MVP — Decisiones Técnicas Confirmadas (Pre-API)

**Este documento consolida y cierra las decisiones técnicas necesarias para iniciar la definición de la API del MVP NutriTrack.**

El objetivo es maximizar velocidad de implementación, coherencia funcional y claridad conceptual, priorizando una demo sólida y creíble sobre escalabilidad o completitud de producto.

---

## 1. Criterio General del MVP

El MVP está orientado a **demo funcional para feria de emprendimiento**.

**La prioridad es:**
- Flujo completo visible (login → dashboard → registro → interacción)
- Persistencia mínima coherente
- UX clara y profesional para usuarios no técnicos

**Se aceptan:**
- Datos simulados
- Cálculos mock
- Lógica simplificada

**No se prioriza:**
- Escalabilidad
- Optimización
- Integraciones reales avanzadas

---

## 2. Determinación de Onboarding Completo

**Decisión adoptada:** No se utiliza un flag explícito `onboardingComplete`.

El estado de onboarding se infiere a partir de los datos existentes:

### Paciente
Onboarding completo si:
- Existe entidad `Patient`
- `nutritionistId` no es null

### Nutricionista
Onboarding completo si:
- Existe entidad `Nutritionist`

**Motivo:** Reduce estados redundantes, evita inconsistencias y simplifica lógica para el MVP.

---

## 3. Vinculación Paciente – Nutricionista

- Un paciente tiene un solo nutricionista en el MVP
- No existe cambio de nutricionista
- No existe flujo de desvinculación

**Mecanismo:**
- El nutricionista genera un código único
- El paciente lo ingresa manualmente

**La validación del código:**
- Se realiza solo al enviar el formulario
- No hay validación en tiempo real
- No hay límite de intentos
- Error mostrado: "Código no encontrado. Verifica el código e intenta nuevamente."

---

## 4. Cálculo de Calorías Gastadas (Actividad Física)

**Decisión adoptada:** El cálculo de `estimatedCalories` se realiza en el **frontend**.

- Se trata de un mock determinístico
- Basado en palabras clave simples (ej: caminar, correr, gimnasio)

**Backend:**
- Acepta el valor calculado
- Lo persiste sin recalcular

**Motivo:** Reduce complejidad, acelera implementación y es suficiente para demo.

---

## 5. Registro de Peso

- Un paciente puede registrar solo un peso por día
- Esta es una regla de negocio, no una restricción de base de datos

**Validación:**
- Se realiza en el backend
- Si ya existe un registro para esa fecha, se rechaza el nuevo

---

## 6. Fotos de Comidas

- Se permiten múltiples fotos por día
- Las fotos:
  - Solo se almacenan
  - No se procesan automáticamente
  - No se analizan por IA en el MVP

**Uso:**
- El nutricionista revisa las fotos
- Ingresa manualmente las calorías correspondientes

---

## 7. Calorías Consumidas (CalorieEntry)

Las calorías consumidas:
- Solo pueden ser creadas o modificadas por el nutricionista

**El campo `source`:**
- Se mantiene solo como `NUTRITIONIST`
- No existe `SYSTEM` en el MVP

**Comportamiento:**
- Si existe una entrada para una fecha:
  - Se actualiza `calories` y `updatedAt`
  - Se mantiene `source` original
- Si no existe:
  - Se crea una nueva entrada con `source = NUTRITIONIST`

---

## 8. Recomendaciones

Existen dos tipos:
- Generadas automáticamente (IA / mock)
- Escritas por el nutricionista (prioridad mayor)

**Orden de visualización:**
- Más recientes primero (`date` descendente)
- Si misma fecha:
  - `createdAt` descendente
  - Nutricionista antes que IA

**Campo `date`:**
- Se utiliza datetime completo (ISO)
- Permite ordenamiento preciso por hora

---

## 9. Campos Técnicos

Campos como `createdAt` y `updatedAt`:
- Existen en backend
- No se muestran en la UI
- Se consideran campos técnicos internos

---

## 10. Alcance Congelado del MVP

Explícitamente **NO se incluye** en este MVP:

- Wearables
- Google Fit
- IA nutricional real
- Procesamiento automático de imágenes
- Cambio de nutricionista
- Múltiples roles por usuario
- Administración
- Notificaciones
- Historial clínico avanzado

---

## 11. Estado del Proyecto

✅ **El modelo conceptual está cerrado**

✅ **Las decisiones críticas están resueltas**

✅ **No existen bloqueos conceptuales**

👉 **El proyecto está listo para pasar a la definición de API (endpoints y payloads).**

---

## Referencias

Estas decisiones están reflejadas y documentadas en:
- `01_mvp_definition.md` - Sección 14
- `02_user_flows.md` - Flujos actualizados
- `03_minimal_data_model.md` - Modelo de datos actualizado
- `04_action_contracts.md` - Contratos actualizados
- `05_frontend_backend_responsibilities.md` - Responsabilidades actualizadas
- `06_consistency_review.md` - Sección "Decisiones Confirmadas"

---

**Fecha de confirmación:** 2024
**Estado:** ✅ Cerrado y listo para implementación de API

