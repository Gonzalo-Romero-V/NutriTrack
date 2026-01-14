# API REST - NutriTrack

## Base URL

```
Production: https://api.nutritrack.com/v1
Development: http://localhost:3000/api/v1
```

## Autenticación

La mayoría de endpoints requieren autenticación mediante Bearer Token en el header:

```
Authorization: Bearer <access_token>
```

Los tokens se obtienen mediante el flujo OAuth 2.0 con Google (ver [Autenticación](authentication.md)).

## Códigos de Estado HTTP

- `200 OK`: Request exitoso
- `201 Created`: Recurso creado exitosamente
- `400 Bad Request`: Error en la petición (validación fallida)
- `401 Unauthorized`: No autenticado o token inválido
- `403 Forbidden`: Autenticado pero sin permisos
- `404 Not Found`: Recurso no encontrado
- `500 Internal Server Error`: Error del servidor

## Endpoints

### Autenticación

#### POST `/auth/google`
Inicia el flujo de autenticación con Google OAuth.

**Request:**
```json
{
  "code": "authorization_code_from_google"
}
```

**Response (200):**
```json
{
  "access_token": "jwt_token",
  "refresh_token": "refresh_token",
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "role": "patient",
    "google_id": "google_user_id"
  }
}
```

**Errores:**
- `400`: Código inválido o expirado
- `500`: Error al procesar autenticación

---

#### POST `/auth/refresh`
Renueva el access token usando el refresh token.

**Request:**
```json
{
  "refresh_token": "refresh_token"
}
```

**Response (200):**
```json
{
  "access_token": "new_jwt_token"
}
```

**Errores:**
- `401`: Refresh token inválido o expirado

---

### Usuario

#### GET `/users/me`
Obtiene información del usuario autenticado.

**Autenticación:** Requerida

**Response (200):**
```json
{
  "id": "user_id",
  "email": "user@example.com",
  "role": "patient",
  "created_at": "2024-01-01T00:00:00Z",
  "profile": {
    "name": "John Doe",
    "age": 30
  }
}
```

**Errores:**
- `401`: No autenticado

---

### Métricas de Salud

#### GET `/metrics`
Obtiene métricas de salud del usuario autenticado.

**Autenticación:** Requerida

**Query Parameters:**
- `start_date` (opcional): Fecha inicio (ISO 8601)
- `end_date` (opcional): Fecha fin (ISO 8601)
- `type` (opcional): Tipo de métrica (`steps`, `calories`, `weight`, `heart_rate`)

**Response (200):**
```json
{
  "metrics": [
    {
      "id": "metric_id",
      "type": "steps",
      "value": 8500,
      "unit": "count",
      "date": "2024-01-15T00:00:00Z",
      "source": "google_fit"
    }
  ],
  "summary": {
    "total_steps": 8500,
    "total_calories": 2100,
    "average_weight": 75.5
  }
}
```

**Errores:**
- `401`: No autenticado
- `400`: Parámetros inválidos

---

#### POST `/metrics/sync`
Fuerza sincronización de métricas desde Google Fit.

**Autenticación:** Requerida

**Response (200):**
```json
{
  "synced": true,
  "metrics_added": 15,
  "last_sync": "2024-01-15T10:30:00Z"
}
```

**Errores:**
- `401`: No autenticado
- `403`: Sin permisos de Google Fit
- `500`: Error al sincronizar

---

### Indicadores

#### GET `/indicators`
Obtiene indicadores calculados del usuario.

**Autenticación:** Requerida

**Query Parameters:**
- `period` (opcional): Período (`day`, `week`, `month`, `year`)

**Response (200):**
```json
{
  "indicators": [
    {
      "name": "daily_steps_average",
      "value": 8200,
      "unit": "steps",
      "period": "week",
      "trend": "increasing"
    },
    {
      "name": "calorie_deficit",
      "value": -300,
      "unit": "calories",
      "period": "day",
      "trend": "stable"
    }
  ]
}
```

**Errores:**
- `401`: No autenticado

---

### Recomendaciones

#### GET `/recommendations`
Obtiene recomendaciones generadas para el usuario.

**Autenticación:** Requerida

**Query Parameters:**
- `limit` (opcional): Número de recomendaciones (default: 10)
- `type` (opcional): Tipo de recomendación (`nutrition`, `exercise`, `general`)

**Response (200):**
```json
{
  "recommendations": [
    {
      "id": "rec_id",
      "type": "nutrition",
      "title": "Aumenta tu consumo de agua",
      "content": "Basado en tu actividad física...",
      "generated_at": "2024-01-15T10:00:00Z",
      "priority": "high"
    }
  ]
}
```

**Errores:**
- `401`: No autenticado

---

#### POST `/recommendations/generate`
Genera una nueva recomendación usando IA.

**Autenticación:** Requerida

**Request:**
```json
{
  "context": "Quiero mejorar mi alimentación",
  "focus_areas": ["nutrition", "hydration"]
}
```

**Response (201):**
```json
{
  "id": "rec_id",
  "type": "nutrition",
  "title": "Recomendación personalizada",
  "content": "Basado en tus métricas...",
  "generated_at": "2024-01-15T10:00:00Z"
}
```

**Errores:**
- `401`: No autenticado
- `400`: Contexto inválido
- `429`: Rate limit excedido
- `500`: Error al generar recomendación

---

### Relaciones Paciente-Nutricionista (Futuro - MVP no implementa)

#### GET `/patients`
Obtiene lista de pacientes del nutricionista autenticado.

**Autenticación:** Requerida (solo nutricionistas)

**Response (200):**
```json
{
  "patients": [
    {
      "id": "patient_id",
      "email": "patient@example.com",
      "name": "Patient Name",
      "last_sync": "2024-01-15T08:00:00Z"
    }
  ]
}
```

**Errores:**
- `401`: No autenticado
- `403`: No es nutricionista

---

## Rate Limiting

- Endpoints públicos: 10 requests/minuto
- Endpoints autenticados: 100 requests/minuto
- Endpoints de generación IA: 5 requests/hora

## Versionado

La API usa versionado en la URL: `/api/v1/...`

Cambios breaking se manejarán en versiones futuras (`/api/v2/...`).

## Paginación

Endpoints que retornan listas soportan paginación:

**Query Parameters:**
- `page`: Número de página (default: 1)
- `limit`: Items por página (default: 20, max: 100)

**Response incluye:**
```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "total_pages": 5
  }
}
```

## Filtrado y Ordenamiento

Endpoints de listas soportan:

**Query Parameters:**
- `sort`: Campo para ordenar (`created_at`, `date`, etc.)
- `order`: Dirección (`asc`, `desc`)

## Formato de Fechas

Todas las fechas se manejan en formato ISO 8601:
- `2024-01-15T10:30:00Z` (UTC)
- `2024-01-15` (solo fecha)

## Manejo de Errores

Todas las respuestas de error siguen este formato:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Mensaje descriptivo del error",
    "details": {}
  }
}
```

## Webhooks (Futuro)

Para sincronización automática de datos, se pueden implementar webhooks de Google Fit (no en MVP).

