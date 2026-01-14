# API Contracts - NutriTrack MVP

**Contratos de API basados exclusivamente en la GUI implementada y flujos definidos**

---

## Convenciones

- **Autenticación**: Bearer Token en header `Authorization: Bearer <token>`
- **Base URL**: `/api/v1` (o según configuración)
- **Formato**: JSON en request y response
- **Códigos HTTP**: 200 OK, 201 Created, 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 500 Internal Server Error

---

## 1. Autenticación / Sesión

### 1.1 POST `/api/v1/auth/google`

Inicia sesión con Google OAuth. Crea usuario si no existe.

**Quién puede llamarlo:** Público (no autenticado)

**Request Body:**
```json
{
  "email": "user@example.com",
  "name": "John Doe"
}
```

**Response Body (200) - Usuario nuevo:**
```json
{
  "token": "jwt_token_here",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "John Doe",
    "role": null,
    "patientData": null,
    "nutritionistData": null
  }
}
```

**Response Body (200) - Si usuario tiene Patient:**
```json
{
  "token": "jwt_token_here",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "PATIENT",
    "patientData": {
      "id": "uuid",
      "name": "John Doe",
      "age": 30,
      "gender": "MALE",
      "height": 175,
      "initialWeight": 80,
      "nutritionistId": "uuid",
      "nutritionistCode": "NTR-ABC123"
    },
    "nutritionistData": null
  }
}
```

**Response Body (200) - Si usuario tiene Nutritionist:**
```json
{
  "token": "jwt_token_here",
  "user": {
    "id": "uuid",
    "email": "nutritionist@example.com",
    "name": "Dr. Smith",
    "role": "NUTRITIONIST",
    "patientData": null,
    "nutritionistData": {
      "id": "uuid",
      "code": "NTR-ABC123"
    }
  }
}
```

**Errores posibles:**
- `400`: Email inválido o faltante
- `500`: Error al crear/obtener usuario

**Notas:**
- Si usuario no existe, se crea con `role = null`
- Si usuario existe, se retorna usuario existente con todos sus datos relacionados
- Token JWT debe incluir `userId` y `email`
- Frontend debe inferir estado de onboarding de `user.patientData` o `user.nutritionistData`
- `nutritionistCode` en `patientData` es informativo para display en UI (solo si `nutritionistId` existe)
- Si `nutritionistId` es `null`, entonces `nutritionistCode` también será `null`

---

### 1.2 GET `/api/v1/auth/me`

Obtiene información del usuario autenticado actual.

**Quién puede llamarlo:** Authenticated (cualquier usuario autenticado)

**Request Body:** Ninguno

**Response Body (200):**
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "name": "John Doe",
  "role": "PATIENT",
  "patientData": {
    "id": "uuid",
    "name": "John Doe",
    "age": 30,
    "gender": "MALE",
    "height": 175,
    "initialWeight": 80,
    "nutritionistId": "uuid",
    "nutritionistCode": "NTR-ABC123"
  },
  "nutritionistData": null
}
```

**Response Body (200) - Nutricionista:**
```json
{
  "id": "uuid",
  "email": "nutritionist@example.com",
  "name": "Dr. Smith",
  "role": "NUTRITIONIST",
  "patientData": null,
  "nutritionistData": {
    "id": "uuid",
    "code": "NTR-ABC123"
  }
}
```

**Errores posibles:**
- `401`: No autenticado o token inválido
- `404`: Usuario no encontrado

**Notas:**
- Incluye datos relacionados según el rol (`patientData` o `nutritionistData`)
- Si `role = null`, ambos `patientData` y `nutritionistData` son `null`
- `nutritionistCode` en `patientData` es informativo para display en UI (pantalla de perfil)
- Si `nutritionistId` es `null`, entonces `nutritionistCode` también será `null`

---

### 1.3 POST `/api/v1/auth/logout`

Cierra sesión del usuario actual.

**Quién puede llamarlo:** Authenticated (cualquier usuario autenticado)

**Request Body:** Ninguno

**Response Body (200):**
```json
{
  "message": "Sesión cerrada correctamente"
}
```

**Errores posibles:**
- `401`: No autenticado

**Notas:**
- Invalida token en backend (si se mantiene blacklist)
- Frontend debe limpiar token de almacenamiento local

---

## 2. Onboarding

### 2.1 PATCH `/api/v1/users/me/role`

Selecciona rol del usuario (PATIENT o NUTRITIONIST).

**Quién puede llamarlo:** Authenticated (usuario con `role = null`)

**Request Body:**
```json
{
  "role": "PATIENT"
}
```
o
```json
{
  "role": "NUTRITIONIST"
}
```

**Response Body (200):**
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "role": "PATIENT",
  "patientData": null,
  "nutritionistData": null
}
```

**Response Body (200) - Si es NUTRITIONIST:**
```json
{
  "id": "uuid",
  "email": "nutritionist@example.com",
  "role": "NUTRITIONIST",
  "patientData": null,
  "nutritionistData": {
    "id": "uuid",
    "code": "NTR-ABC123"
  }
}
```

**Errores posibles:**
- `400`: Rol inválido (debe ser PATIENT o NUTRITIONIST)
- `400`: Usuario ya tiene rol asignado
- `401`: No autenticado
- `500`: Error al crear Nutritionist (si role = NUTRITIONIST)

**Notas:**
- Si `role = NUTRITIONIST`, se crea automáticamente entidad `Nutritionist` con código único generado
- Código sigue formato `NTR-XXXXXX` (6 caracteres alfanuméricos)
- Si `role = PATIENT`, solo se actualiza `User.role`, no se crea `Patient` aún

---

### 2.2 POST `/api/v1/patients`

Crea perfil de paciente (Paso 1 del onboarding).

**Quién puede llamarlo:** Authenticated (usuario con `role = PATIENT`)

**Request Body:**
```json
{
  "name": "John Doe",
  "age": 30,
  "gender": "MALE",
  "height": 175,
  "initialWeight": 80
}
```

**Response Body (201):**
```json
{
  "id": "uuid",
  "userId": "uuid",
  "name": "John Doe",
  "age": 30,
  "gender": "MALE",
  "height": 175,
  "initialWeight": 80,
  "nutritionistId": null
}
```

**Errores posibles:**
- `400`: Validación fallida (edad fuera de rango 1-120, talla fuera de rango 50-250, peso fuera de rango 20-300)
- `400`: Usuario ya tiene Patient creado
- `400`: Usuario no tiene rol PATIENT
- `401`: No autenticado
- `500`: Error al crear paciente

**Notas:**
- Valida que usuario tenga `role = PATIENT`
- Valida que usuario no tenga `Patient` existente
- `nutritionistId` queda como `null` hasta vincular en paso 2

---

### 2.3 POST `/api/v1/patients/me/link-nutritionist`

Vincula paciente a nutricionista por código (Paso 2 del onboarding).

**Quién puede llamarlo:** Authenticated (usuario con `role = PATIENT` y `Patient` creado)

**Request Body:**
```json
{
  "code": "NTR-ABC123"
}
```

**Response Body (200):**
```json
{
  "id": "uuid",
  "userId": "uuid",
  "name": "John Doe",
  "age": 30,
  "gender": "MALE",
  "height": 175,
  "initialWeight": 80,
  "nutritionistId": "uuid"
}
```

**Errores posibles:**
- `400`: Código con formato inválido
- `404`: Código no encontrado (no existe nutricionista con ese código)
- `400`: Paciente ya está vinculado a un nutricionista
- `400`: Usuario no tiene Patient creado
- `401`: No autenticado
- `500`: Error al actualizar paciente

**Notas:**
- Validación solo al enviar formulario (no en tiempo real)
- No hay límite de intentos
- Error específico: "Código no encontrado. Verifica el código e intenta nuevamente."
- Una vez vinculado, no se puede cambiar nutricionista en MVP

---

## 3. Dashboard Paciente

### 3.1 GET `/api/v1/patients/me/dashboard`

Obtiene datos agregados para dashboard del paciente.

**Quién puede llamarlo:** Authenticated (usuario con `role = PATIENT`)

**Request Body:** Ninguno

**Response Body (200):**
```json
{
  "patient": {
    "id": "uuid",
    "name": "John Doe",
    "age": 30,
    "gender": "MALE",
    "height": 175,
    "initialWeight": 80
  },
  "weightRecords": [
    {
      "id": "uuid",
      "date": "2024-01-15",
      "weight": 79.5,
      "height": null
    }
  ],
  "calorieEntries": [
    {
      "id": "uuid",
      "date": "2024-01-20",
      "calories": 2000,
      "source": "NUTRITIONIST"
    }
  ],
  "physicalActivities": [
    {
      "id": "uuid",
      "date": "2024-01-20",
      "description": "Caminé 30 minutos",
      "estimatedCalories": 150
    }
  ],
  "recommendations": [
    {
      "id": "uuid",
      "date": "2024-01-20T10:30:00Z",
      "title": "Recomendación importante",
      "content": "Contenido de la recomendación",
      "type": "NUTRITIONIST",
      "read": false
    }
  ]
}
```

**Errores posibles:**
- `401`: No autenticado
- `403`: Usuario no tiene rol PATIENT
- `404`: Patient no encontrado

**Notas:**
- Retorna todos los datos necesarios para calcular métricas en frontend
- Frontend calcula: BMI, balance calórico, datos de gráficos
- `weightRecords` ordenados por fecha ascendente
- `recommendations` ordenadas por `date` descendente (más recientes primero)
- Si misma fecha en recomendaciones: Nutricionista antes que IA

---

## 4. Registro de Peso

### 4.1 POST `/api/v1/patients/me/weight-records`

Registra nuevo peso (y opcionalmente talla).

**Quién puede llamarlo:** Authenticated (usuario con `role = PATIENT`)

**Request Body:**
```json
{
  "weight": 79.5,
  "height": 175,
  "date": "2024-01-20"
}
```

**Response Body (201):**
```json
{
  "id": "uuid",
  "patientId": "uuid",
  "date": "2024-01-20",
  "weight": 79.5,
  "height": 175
}
```

**Errores posibles:**
- `400`: Validación fallida (peso fuera de rango 20-300, talla fuera de rango 50-250)
- `400`: Ya existe registro de peso para esta fecha
- `400`: Fecha futura (no permitida)
- `400`: Usuario no tiene Patient creado
- `401`: No autenticado
- `500`: Error al crear registro

**Notas:**
- Solo un registro de peso por día (validación en backend)
- Si ya existe registro para esa fecha, se rechaza con error 400
- `height` es opcional (solo se guarda si se proporciona)
- Si no se proporciona `date`, usar fecha actual del servidor

---

## 5. Registro de Actividad Física

### 5.1 POST `/api/v1/patients/me/physical-activities`

Registra actividad física con descripción y calorías estimadas.

**Quién puede llamarlo:** Authenticated (usuario con `role = PATIENT`)

**Request Body:**
```json
{
  "description": "Caminé 30 minutos por el parque",
  "estimatedCalories": 150,
  "date": "2024-01-20"
}
```

**Response Body (201):**
```json
{
  "id": "uuid",
  "patientId": "uuid",
  "date": "2024-01-20",
  "description": "Caminé 30 minutos por el parque",
  "estimatedCalories": 150
}
```

**Errores posibles:**
- `400`: Descripción vacía o faltante
- `400`: `estimatedCalories` inválido (<= 0 o no numérico)
- `400`: Fecha futura (no permitida)
- `400`: Usuario no tiene Patient creado
- `401`: No autenticado
- `500`: Error al crear actividad

**Notas:**
- `estimatedCalories` se calcula en frontend (mock determinístico) y se envía al backend
- Backend acepta el valor calculado sin recalcular
- Si no se proporciona `date`, usar fecha actual del servidor
- Una actividad por día (en MVP, aunque no hay restricción explícita en backend)

---

## 6. Subida de Fotos de Comida

### 6.1 POST `/api/v1/patients/me/meal-photos`

Sube una o varias fotos de comida.

**Quién puede llamarlo:** Authenticated (usuario con `role = PATIENT`)

**Request Body:** `multipart/form-data`
```
files: File[] (array de archivos de imagen)
date: "2024-01-20" (opcional, default: hoy)
```

**Response Body (201):**
```json
{
  "photos": [
    {
      "id": "uuid",
      "patientId": "uuid",
      "date": "2024-01-20",
      "url": "/uploads/comidas/uuid-filename.jpg",
      "filename": "filename.jpg"
    }
  ]
}
```

**Errores posibles:**
- `400`: No se proporcionaron archivos
- `400`: Tipo de archivo inválido (solo imágenes permitidas)
- `400`: Archivo muy grande (límite 5MB por archivo)
- `400`: Fecha futura (no permitida)
- `400`: Usuario no tiene Patient creado
- `401`: No autenticado
- `500`: Error al guardar archivos

**Notas:**
- Múltiples fotos pueden subirse en una sola request
- Archivos se guardan físicamente en storage (`/public/uploads/comidas` o similar)
- Se permiten múltiples fotos por día
- `url` es la ruta relativa o absoluta para acceder a la foto

---

## 7. Calorías Consumidas (Nutricionista)

### 7.1 PUT `/api/v1/patients/:patientId/calorie-entries`

Crea o actualiza entrada de calorías para un paciente en una fecha específica.

**Quién puede llamarlo:** Authenticated (usuario con `role = NUTRITIONIST`)

**Request Body:**
```json
{
  "date": "2024-01-20",
  "calories": 2000
}
```

**Response Body (200) - Si se actualiza:**
```json
{
  "id": "uuid",
  "patientId": "uuid",
  "date": "2024-01-20",
  "calories": 2000,
  "source": "NUTRITIONIST"
}
```

**Response Body (201) - Si se crea:**
```json
{
  "id": "uuid",
  "patientId": "uuid",
  "date": "2024-01-20",
  "calories": 2000,
  "source": "NUTRITIONIST"
}
```

**Errores posibles:**
- `400`: `calories` inválido (<= 0 o no numérico)
- `400`: Fecha inválida
- `403`: Paciente no pertenece al nutricionista autenticado
- `404`: Paciente no encontrado
- `401`: No autenticado
- `403`: Usuario no tiene rol NUTRITIONIST
- `500`: Error al crear/actualizar entrada

**Notas:**
- Si existe entrada para esa fecha: actualiza `calories` y `updatedAt`, mantiene `source` original
- Si no existe: crea nueva entrada con `source = NUTRITIONIST`
- Solo nutricionista puede crear/modificar entradas de calorías
- Debe validar que el paciente pertenece al nutricionista autenticado

---

## 8. Recomendaciones

### 8.1 GET `/api/v1/patients/me/recommendations`

Obtiene recomendaciones del paciente autenticado.

**Quién puede llamarlo:** Authenticated (usuario con `role = PATIENT`)

**Request Body:** Ninguno

**Query Parameters (opcionales):**
- `type`: `ALL` | `NUTRITIONIST` | `AI` (filtro por tipo)

**Response Body (200):**
```json
{
  "recommendations": [
    {
      "id": "uuid",
      "patientId": "uuid",
      "date": "2024-01-20T10:30:00Z",
      "title": "Recomendación importante",
      "content": "Contenido de la recomendación",
      "type": "NUTRITIONIST",
      "read": false
    }
  ]
}
```

**Errores posibles:**
- `401`: No autenticado
- `403`: Usuario no tiene rol PATIENT
- `404`: Patient no encontrado

**Notas:**
- Ordenadas por `date` descendente (más recientes primero)
- Si misma fecha: ordenar por `createdAt` descendente, luego tipo (NUTRITIONIST antes que AI)
- Si `type` query param está presente, filtrar por tipo
- Campo `date` es datetime ISO completo para ordenamiento preciso

---

### 8.2 PATCH `/api/v1/patients/me/recommendations/:recommendationId/read`

Marca una recomendación como leída.

**Quién puede llamarlo:** Authenticated (usuario con `role = PATIENT`)

**Request Body:** Ninguno

**Response Body (200):**
```json
{
  "id": "uuid",
  "patientId": "uuid",
  "date": "2024-01-20T10:30:00Z",
  "title": "Recomendación importante",
  "content": "Contenido de la recomendación",
  "type": "NUTRITIONIST",
  "read": true
}
```

**Errores posibles:**
- `401`: No autenticado
- `403`: Usuario no tiene rol PATIENT
- `404`: Recomendación no encontrada
- `403`: Recomendación no pertenece al paciente autenticado

**Notas:**
- Solo el paciente puede marcar sus propias recomendaciones como leídas
- Actualiza campo `read` a `true`

---

## 9. Dashboard Nutricionista

### 9.1 GET `/api/v1/nutritionists/me/patients`

Obtiene lista de pacientes vinculados al nutricionista con datos básicos y métricas actuales.

**Quién puede llamarlo:** Authenticated (usuario con `role = NUTRITIONIST`)

**Request Body:** Ninguno

**Response Body (200):**
```json
{
  "patients": [
    {
      "id": "uuid",
      "name": "John Doe",
      "age": 30,
      "gender": "MALE",
      "height": 175,
      "initialWeight": 80,
      "currentWeight": 79.5,
      "currentBMI": 25.96,
      "todayCalorieBalance": 200,
      "lastActivityDate": "2024-01-20"
    }
  ]
}
```

**Errores posibles:**
- `401`: No autenticado
- `403`: Usuario no tiene rol NUTRITIONIST
- `404`: Nutritionist no encontrado

**Notas:**
- `currentWeight`: último registro de peso o `initialWeight` si no hay registros
- `currentBMI`: calculado en backend usando `currentWeight` y `height` (campo derivado, no persistido en BD)
- `todayCalorieBalance`: balance calórico del día actual (calorías consumidas - gastadas)
- `lastActivityDate`: fecha de la última actividad física registrada
- Retorna array vacío si no hay pacientes vinculados
- **Decisión técnica MVP:** `currentBMI` se calcula únicamente en backend para este endpoint agregado. No se persiste en base de datos ni se expone en otros endpoints.

---

## 10. Detalle de Paciente (Nutricionista)

### 10.1 GET `/api/v1/patients/:patientId`

Obtiene detalle completo de un paciente (vista nutricionista).

**Quién puede llamarlo:** Authenticated (usuario con `role = NUTRITIONIST`)

**Request Body:** Ninguno

**Response Body (200):**
```json
{
  "patient": {
    "id": "uuid",
    "name": "John Doe",
    "age": 30,
    "gender": "MALE",
    "height": 175,
    "initialWeight": 80
  },
  "weightRecords": [
    {
      "id": "uuid",
      "date": "2024-01-15",
      "weight": 79.5,
      "height": null
    }
  ],
  "calorieEntries": [
    {
      "id": "uuid",
      "date": "2024-01-20",
      "calories": 2000,
      "source": "NUTRITIONIST"
    }
  ],
  "physicalActivities": [
    {
      "id": "uuid",
      "date": "2024-01-20",
      "description": "Caminé 30 minutos",
      "estimatedCalories": 150
    }
  ],
  "mealPhotos": [
    {
      "id": "uuid",
      "date": "2024-01-20",
      "url": "/uploads/comidas/uuid-filename.jpg",
      "filename": "filename.jpg"
    }
  ],
  "recommendations": [
    {
      "id": "uuid",
      "date": "2024-01-20T10:30:00Z",
      "title": "Recomendación importante",
      "content": "Contenido de la recomendación",
      "type": "NUTRITIONIST",
      "read": false
    }
  ]
}
```

**Errores posibles:**
- `401`: No autenticado
- `403`: Usuario no tiene rol NUTRITIONIST
- `403`: Paciente no pertenece al nutricionista autenticado
- `404`: Paciente no encontrado

**Notas:**
- Retorna todos los datos históricos del paciente
- `weightRecords` ordenados por fecha ascendente
- `mealPhotos` ordenadas por fecha descendente (más recientes primero)
- `recommendations` ordenadas por `date` descendente
- Debe validar que el paciente pertenece al nutricionista autenticado

---

### 10.2 POST `/api/v1/patients/:patientId/recommendations`

Crea una nueva recomendación para un paciente.

**Quién puede llamarlo:** Authenticated (usuario con `role = NUTRITIONIST`)

**Request Body:**
```json
{
  "title": "Recomendación importante",
  "content": "Contenido de la recomendación"
}
```

**Response Body (201):**
```json
{
  "id": "uuid",
  "patientId": "uuid",
  "date": "2024-01-20T10:30:00Z",
  "title": "Recomendación importante",
  "content": "Contenido de la recomendación",
  "type": "NUTRITIONIST",
  "read": false
}
```

**Errores posibles:**
- `400`: Título vacío o faltante
- `400`: Contenido vacío o faltante
- `403`: Paciente no pertenece al nutricionista autenticado
- `404`: Paciente no encontrado
- `401`: No autenticado
- `403`: Usuario no tiene rol NUTRITIONIST
- `500`: Error al crear recomendación

**Notas:**
- `date` se establece como datetime ISO completo (ahora)
- `type` siempre es `NUTRITIONIST` (creado por nutricionista)
- `read` inicialmente `false`
- Debe validar que el paciente pertenece al nutricionista autenticado

---

## Resumen de Endpoints

### Autenticación (3)
1. `POST /api/v1/auth/google` - Login con Google
2. `GET /api/v1/auth/me` - Obtener usuario actual
3. `POST /api/v1/auth/logout` - Cerrar sesión

### Onboarding (3)
4. `PATCH /api/v1/users/me/role` - Seleccionar rol
5. `POST /api/v1/patients` - Crear perfil paciente
6. `POST /api/v1/patients/me/link-nutritionist` - Vincular nutricionista

### Dashboard Paciente (1)
7. `GET /api/v1/patients/me/dashboard` - Datos agregados dashboard

### Registro de Datos (2)
8. `POST /api/v1/patients/me/weight-records` - Registrar peso
9. `POST /api/v1/patients/me/physical-activities` - Registrar actividad física

### Fotos (1)
10. `POST /api/v1/patients/me/meal-photos` - Subir fotos de comida

### Calorías (1)
11. `PUT /api/v1/patients/:patientId/calorie-entries` - Crear/actualizar calorías

### Recomendaciones (2)
12. `GET /api/v1/patients/me/recommendations` - Obtener recomendaciones
13. `PATCH /api/v1/patients/me/recommendations/:recommendationId/read` - Marcar como leída

### Dashboard Nutricionista (2)
14. `GET /api/v1/nutritionists/me/patients` - Lista de pacientes
15. `GET /api/v1/patients/:patientId` - Detalle de paciente
16. `POST /api/v1/patients/:patientId/recommendations` - Crear recomendación

**Total: 16 endpoints**

---

## Notas Generales

### Validaciones de Negocio

1. **Un peso por día**: Backend valida que no exista registro de peso para la misma fecha antes de crear
2. **Vinculación permanente**: Una vez vinculado paciente a nutricionista, no se puede cambiar en MVP
3. **Permisos**: Nutricionista solo puede acceder a pacientes vinculados a él
4. **Código único**: Código de nutricionista se genera automáticamente y es único

### Cálculos en Frontend

Los siguientes cálculos se realizan en frontend (no en backend):
- BMI: `weight / (height/100)²` (excepto para endpoint `GET /api/v1/nutritionists/me/patients` donde se calcula en backend)
- Balance calórico: `caloriesConsumed - caloriesBurned`
- Datos de gráficos: Transformación de arrays para visualización
- Calorías estimadas de actividad: Mock determinístico basado en palabras clave

### Ordenamiento

- **Recomendaciones**: Por `date` descendente (más recientes primero). Si misma fecha: `createdAt` descendente, luego tipo (NUTRITIONIST antes que AI)
- **WeightRecords**: Por `date` ascendente (más antiguos primero)
- **MealPhotos**: Por `date` descendente (más recientes primero)

### Campos Técnicos

Los siguientes campos existen en backend pero no se muestran en UI:
- `createdAt`: Timestamp de creación
- `updatedAt`: Timestamp de última actualización

Estos campos pueden estar presentes en responses pero el frontend los ignora.

---

**Estado:** ✅ Contratos completos y listos para implementación

