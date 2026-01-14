# Esquema de Base de Datos - NutriTrack

## Modelo de Datos

### Diagrama ER (Entity Relationship)

```mermaid
erDiagram
    USERS ||--o{ PATIENTS : "has"
    USERS ||--o{ NUTRITIONISTS : "has"
    PATIENTS ||--o{ PATIENT_NUTRITIONIST : "assigned_to"
    NUTRITIONISTS ||--o{ PATIENT_NUTRITIONIST : "manages"
    PATIENTS ||--o{ HEALTH_METRICS : "has"
    PATIENTS ||--o{ RECOMMENDATIONS : "receives"

    USERS {
        uuid id PK
        string google_id UK
        string email UK
        enum role
        text google_access_token
        text google_refresh_token
        timestamp token_expires_at
        timestamp created_at
        timestamp updated_at
    }

    PATIENTS {
        uuid id PK
        uuid user_id FK
        string name
        date date_of_birth
        enum gender
        decimal height_cm
        timestamp created_at
        timestamp updated_at
    }

    NUTRITIONISTS {
        uuid id PK
        uuid user_id FK
        string name
        string license_number
        timestamp created_at
        timestamp updated_at
    }

    PATIENT_NUTRITIONIST {
        uuid id PK
        uuid patient_id FK
        uuid nutritionist_id FK
        timestamp assigned_at
        boolean is_active
        timestamp created_at
    }

    HEALTH_METRICS {
        uuid id PK
        uuid patient_id FK
        enum metric_type
        decimal value
        string unit
        date metric_date
        string source
        json raw_data
        timestamp created_at
        timestamp updated_at
    }

    RECOMMENDATIONS {
        uuid id PK
        uuid patient_id FK
        enum recommendation_type
        string title
        text content
        enum priority
        json context_data
        timestamp generated_at
        timestamp created_at
    }
```

## Tablas Detalladas

### users

Tabla principal de usuarios del sistema.

| Campo | Tipo | Constraints | Descripción |
|-------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY, DEFAULT uuid_generate_v4() | Identificador único |
| `google_id` | VARCHAR(255) | UNIQUE, NOT NULL | ID de Google OAuth |
| `email` | VARCHAR(255) | UNIQUE, NOT NULL | Email del usuario |
| `role` | ENUM | NOT NULL, DEFAULT 'patient' | Rol: 'patient' o 'nutritionist' |
| `google_access_token` | TEXT | NULL | Token de acceso a Google Fit (encriptado) |
| `google_refresh_token` | TEXT | NULL | Token de refresh (encriptado) |
| `token_expires_at` | TIMESTAMP | NULL | Fecha de expiración del access token |
| `created_at` | TIMESTAMP | NOT NULL, DEFAULT NOW() | Fecha de creación |
| `updated_at` | TIMESTAMP | NOT NULL, DEFAULT NOW() | Fecha de última actualización |

**Índices:**
- `idx_users_google_id` en `google_id`
- `idx_users_email` en `email`
- `idx_users_role` en `role`

### patients

Información específica de pacientes.

| Campo | Tipo | Constraints | Descripción |
|-------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY, DEFAULT uuid_generate_v4() | Identificador único |
| `user_id` | UUID | FOREIGN KEY (users.id), NOT NULL, UNIQUE | Referencia al usuario |
| `name` | VARCHAR(255) | NULL | Nombre completo |
| `date_of_birth` | DATE | NULL | Fecha de nacimiento |
| `gender` | ENUM | NULL | 'male', 'female', 'other' |
| `height_cm` | DECIMAL(5,2) | NULL | Altura en centímetros |
| `created_at` | TIMESTAMP | NOT NULL, DEFAULT NOW() | Fecha de creación |
| `updated_at` | TIMESTAMP | NOT NULL, DEFAULT NOW() | Fecha de última actualización |

**Relaciones:**
- `user_id` → `users.id` (ON DELETE CASCADE)

**Índices:**
- `idx_patients_user_id` en `user_id`

### nutritionists

Información específica de nutricionistas.

| Campo | Tipo | Constraints | Descripción |
|-------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY, DEFAULT uuid_generate_v4() | Identificador único |
| `user_id` | UUID | FOREIGN KEY (users.id), NOT NULL, UNIQUE | Referencia al usuario |
| `name` | VARCHAR(255) | NULL | Nombre completo |
| `license_number` | VARCHAR(100) | NULL | Número de licencia profesional |
| `created_at` | TIMESTAMP | NOT NULL, DEFAULT NOW() | Fecha de creación |
| `updated_at` | TIMESTAMP | NOT NULL, DEFAULT NOW() | Fecha de última actualización |

**Relaciones:**
- `user_id` → `users.id` (ON DELETE CASCADE)

**Índices:**
- `idx_nutritionists_user_id` en `user_id`

### patient_nutritionist

Tabla de relación muchos a muchos entre pacientes y nutricionistas.

| Campo | Tipo | Constraints | Descripción |
|-------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY, DEFAULT uuid_generate_v4() | Identificador único |
| `patient_id` | UUID | FOREIGN KEY (patients.id), NOT NULL | Referencia al paciente |
| `nutritionist_id` | UUID | FOREIGN KEY (nutritionists.id), NOT NULL | Referencia al nutricionista |
| `assigned_at` | TIMESTAMP | NOT NULL, DEFAULT NOW() | Fecha de asignación |
| `is_active` | BOOLEAN | NOT NULL, DEFAULT true | Si la relación está activa |
| `created_at` | TIMESTAMP | NOT NULL, DEFAULT NOW() | Fecha de creación |

**Relaciones:**
- `patient_id` → `patients.id` (ON DELETE CASCADE)
- `nutritionist_id` → `nutritionists.id` (ON DELETE CASCADE)

**Índices:**
- `idx_patient_nutritionist_patient` en `patient_id`
- `idx_patient_nutritionist_nutritionist` en `nutritionist_id`
- `UNIQUE (patient_id, nutritionist_id)` - Un paciente no puede estar asignado dos veces al mismo nutricionista

### health_metrics

Métricas de salud sincronizadas desde Google Fit.

| Campo | Tipo | Constraints | Descripción |
|-------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY, DEFAULT uuid_generate_v4() | Identificador único |
| `patient_id` | UUID | FOREIGN KEY (patients.id), NOT NULL | Referencia al paciente |
| `metric_type` | ENUM | NOT NULL | Tipo: 'steps', 'calories', 'weight', 'heart_rate' |
| `value` | DECIMAL(10,2) | NOT NULL | Valor de la métrica |
| `unit` | VARCHAR(50) | NOT NULL | Unidad: 'count', 'kcal', 'kg', 'bpm' |
| `metric_date` | DATE | NOT NULL | Fecha de la métrica |
| `source` | VARCHAR(100) | NOT NULL, DEFAULT 'google_fit' | Fuente de los datos |
| `raw_data` | JSONB | NULL | Datos originales de Google Fit |
| `created_at` | TIMESTAMP | NOT NULL, DEFAULT NOW() | Fecha de creación |
| `updated_at` | TIMESTAMP | NOT NULL, DEFAULT NOW() | Fecha de última actualización |

**Relaciones:**
- `patient_id` → `patients.id` (ON DELETE CASCADE)

**Índices:**
- `idx_health_metrics_patient` en `patient_id`
- `idx_health_metrics_type` en `metric_type`
- `idx_health_metrics_date` en `metric_date`
- `idx_health_metrics_patient_type_date` en `(patient_id, metric_type, metric_date)` - Para evitar duplicados

### recommendations

Recomendaciones generadas por IA.

| Campo | Tipo | Constraints | Descripción |
|-------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY, DEFAULT uuid_generate_v4() | Identificador único |
| `patient_id` | UUID | FOREIGN KEY (patients.id), NOT NULL | Referencia al paciente |
| `recommendation_type` | ENUM | NOT NULL | Tipo: 'nutrition', 'exercise', 'general' |
| `title` | VARCHAR(255) | NOT NULL | Título de la recomendación |
| `content` | TEXT | NOT NULL | Contenido de la recomendación |
| `priority` | ENUM | NOT NULL, DEFAULT 'medium' | Prioridad: 'low', 'medium', 'high' |
| `context_data` | JSONB | NULL | Datos de contexto usados para generar |
| `generated_at` | TIMESTAMP | NOT NULL | Fecha de generación |
| `created_at` | TIMESTAMP | NOT NULL, DEFAULT NOW() | Fecha de creación |

**Relaciones:**
- `patient_id` → `patients.id` (ON DELETE CASCADE)

**Índices:**
- `idx_recommendations_patient` en `patient_id`
- `idx_recommendations_type` en `recommendation_type`
- `idx_recommendations_generated` en `generated_at`

## Tipos ENUM

### role (users)
- `patient`
- `nutritionist`

### gender (patients)
- `male`
- `female`
- `other`

### metric_type (health_metrics)
- `steps`
- `calories`
- `weight`
- `heart_rate`

### recommendation_type (recommendations)
- `nutrition`
- `exercise`
- `general`

### priority (recommendations)
- `low`
- `medium`
- `high`

## Relaciones Clave

1. **Usuario → Paciente/Nutricionista**: Relación 1:1 (un usuario es un paciente O un nutricionista)
2. **Paciente ↔ Nutricionista**: Relación muchos a muchos a través de `patient_nutritionist`
3. **Paciente → Métricas**: Relación 1:N (un paciente tiene muchas métricas)
4. **Paciente → Recomendaciones**: Relación 1:N (un paciente tiene muchas recomendaciones)

## Optimizaciones

### Particionamiento (Futuro)
- `health_metrics` puede particionarse por `metric_date` (mensual o anual)

### Archivo de Datos Antiguos (Futuro)
- Mover métricas antiguas (> 1 año) a tabla de archivo
- Mantener solo métricas recientes en tabla principal

### Índices Adicionales (si es necesario)
- Índices compuestos para queries frecuentes
- Índices parciales para datos activos

## Consideraciones de Seguridad

- Tokens encriptados antes de guardar en `users`
- Validación de tipos ENUM en aplicación
- Constraints de foreign keys para integridad referencial
- Timestamps automáticos para auditoría

