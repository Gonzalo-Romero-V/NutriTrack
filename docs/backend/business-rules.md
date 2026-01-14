# Reglas de Negocio - NutriTrack

## Registro de Peso y Talla

### Regla: Un Registro por Día

**Descripción:** Un paciente solo puede tener un registro de peso y talla por día.

**Implementación:**
- El sistema utiliza un constraint único en la base de datos: `@@unique([patientId, date])` en el modelo `WeightRecord`
- El endpoint `POST /api/v1/patients/me/weight-records` implementa comportamiento de **upsert**:
  - Si existe un registro para la fecha especificada, se actualiza con los nuevos valores
  - Si no existe un registro para la fecha, se crea uno nuevo
- El código de respuesta HTTP es `200` tanto para creación como para actualización

**Flujo en el Frontend:**
1. Usuario selecciona una fecha en el formulario de registro
2. El sistema verifica si existe un registro para esa fecha
3. **Si existe:**
   - Los campos del formulario se llenan con los valores existentes
   - Se muestra un badge "Editando" y mensaje informativo
   - El botón cambia de "Guardar" a "Actualizar"
4. **Si no existe:**
   - Los campos están vacíos
   - El botón dice "Guardar"
5. Al enviar el formulario, el backend hace upsert automáticamente

**Beneficios:**
- Previene inconsistencias en el cálculo del IMC
- Evita duplicados de datos
- Permite corregir errores en registros existentes
- Mejora la experiencia del usuario al mostrar datos existentes

**Validaciones:**
- La fecha no puede ser futura
- El peso debe estar entre 20-300 kg
- La altura debe estar entre 50-250 cm (opcional)

## Otras Reglas de Negocio

### Registro de Actividades Físicas
- Un paciente puede registrar múltiples actividades físicas por día
- Cada actividad debe tener una descripción y calorías estimadas

### Registro de Fotos de Comidas
- Un paciente puede subir múltiples fotos por día
- Las fotos se agrupan por fecha para visualización

### Recomendaciones
- Un nutricionista puede enviar múltiples recomendaciones a un paciente
- Las recomendaciones pueden ser de tipo "NUTRITIONIST" o "AI"
- Las recomendaciones se ordenan por fecha (más recientes primero)

