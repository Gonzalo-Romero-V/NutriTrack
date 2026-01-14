# Servicios Backend - NutriTrack

## Visión General

Los servicios del backend encapsulan la lógica de integración con APIs externas y la lógica de negocio centralizada. Están organizados para ser reutilizables y fáciles de testear.

## Google Fit Service

### Propósito
Abstrae la integración con Google Fit API, manejando la obtención, normalización y sincronización de datos de salud.

### Ubicación
`services/googleFitService.ts`

### Funciones Principales

#### `getHealthMetrics(userId, startDate, endDate)`
Obtiene métricas de salud desde Google Fit para un usuario.

**Parámetros:**
- `userId`: ID del usuario
- `startDate`: Fecha inicio (Date)
- `endDate`: Fecha fin (Date)

**Retorna:**
```typescript
{
  steps: Array<{date: Date, value: number}>,
  calories: Array<{date: Date, value: number}>,
  weight: Array<{date: Date, value: number}>,
  heartRate: Array<{date: Date, value: number}>
}
```

**Flujo:**
1. Obtiene access_token del usuario desde BD
2. Verifica si token está próximo a expirar → refresca si es necesario
3. Hace requests a Google Fit API para cada tipo de métrica
4. Normaliza datos a formato interno
5. Retorna datos normalizados

#### `syncUserMetrics(userId)`
Sincroniza todas las métricas de un usuario desde Google Fit y las guarda en BD.

**Parámetros:**
- `userId`: ID del usuario

**Retorna:**
```typescript
{
  synced: boolean,
  metricsAdded: number,
  lastSync: Date
}
```

**Flujo:**
1. Obtiene métricas desde Google Fit
2. Compara con última sincronización
3. Inserta solo métricas nuevas
4. Actualiza timestamp de última sincronización

#### `refreshAccessToken(userId)`
Refresca el access token de Google cuando está próximo a expirar.

**Parámetros:**
- `userId`: ID del usuario

**Retorna:**
```typescript
{
  success: boolean,
  newExpiresAt: Date
}
```

### Normalización de Datos

Google Fit retorna datos en formato específico. El servicio los normaliza a formato interno:

**Google Fit Format:**
```json
{
  "dataSourceId": "...",
  "point": [{
    "startTimeNanos": "1234567890000000000",
    "endTimeNanos": "1234567890000000000",
    "value": [{"intVal": 8500}]
  }]
}
```

**Formato Interno:**
```json
{
  "type": "steps",
  "value": 8500,
  "date": "2024-01-15T00:00:00Z",
  "unit": "count"
}
```

### Manejo de Errores

- **401 Unauthorized**: Token expirado → intenta refresh
- **403 Forbidden**: Sin permisos → marca usuario para re-autorización
- **429 Rate Limit**: Espera y reintenta con backoff exponencial
- **500 Server Error**: Log error, retorna error genérico

### Rate Limiting

Google Fit API tiene límites:
- 360 requests/user/day para datos agregados
- El servicio implementa caching para evitar requests innecesarios

## OpenAI Service

### Propósito
Integra con OpenAI API para generar recomendaciones personalizadas basadas en métricas de salud del usuario.

### Ubicación
`services/openAIService.ts`

### Funciones Principales

#### `generateRecommendation(userId, context, focusAreas)`
Genera una recomendación personalizada usando IA.

**Parámetros:**
- `userId`: ID del usuario
- `context`: Contexto adicional (opcional)
- `focusAreas`: Áreas de enfoque (`['nutrition', 'exercise']`)

**Retorna:**
```typescript
{
  title: string,
  content: string,
  type: 'nutrition' | 'exercise' | 'general',
  priority: 'low' | 'medium' | 'high'
}
```

**Flujo:**
1. Obtiene métricas recientes del usuario desde BD
2. Construye prompt según reglas de negocio
3. Llama a OpenAI API (GPT-4 o GPT-3.5-turbo)
4. Parsea respuesta
5. Guarda recomendación en BD
6. Retorna recomendación

### Construcción de Prompts

El servicio construye prompts estructurados:

```
Eres un asistente nutricional. Basado en las siguientes métricas del usuario:

Pasos diarios promedio: 8200
Calorías quemadas promedio: 2100
Peso actual: 75.5 kg
Tendencia de peso: estable

Y el contexto: "Quiero mejorar mi alimentación"

Genera una recomendación personalizada enfocada en: nutrición, hidratación

La recomendación debe ser:
- Específica y accionable
- Basada en datos reales
- Positiva y motivadora
- Máximo 200 palabras
```

### Reglas de Negocio para Prompts

- **Métricas bajas**: Enfoque en motivación y pequeños pasos
- **Métricas altas**: Enfoque en optimización y mantenimiento
- **Tendencias negativas**: Enfoque en corrección y apoyo
- **Tendencias positivas**: Enfoque en refuerzo y continuación

### Manejo de Errores

- **429 Rate Limit**: Espera y reintenta (máximo 3 intentos)
- **400 Bad Request**: Log error, retorna error de validación
- **500 Server Error**: Log error, retorna error genérico
- **Timeout**: Retorna error de timeout, no bloquea aplicación

### Rate Limiting y Costos

- Límite: 5 recomendaciones/hora por usuario
- Modelo: GPT-3.5-turbo (más económico) para MVP
- Caching: No generar recomendaciones duplicadas para mismo contexto

## Business Logic Service

### Propósito
Contiene la lógica de negocio centralizada: cálculo de indicadores, aplicación de reglas nutricionales, y control de roles.

### Ubicación
`services/businessLogic.ts`

### Funciones Principales

#### `calculateIndicators(userId, period)`
Calcula indicadores derivados de las métricas del usuario.

**Parámetros:**
- `userId`: ID del usuario
- `period`: Período (`'day' | 'week' | 'month' | 'year'`)

**Retorna:**
```typescript
Array<{
  name: string,
  value: number,
  unit: string,
  period: string,
  trend: 'increasing' | 'decreasing' | 'stable'
}>
```

**Indicadores Calculados:**
- `daily_steps_average`: Promedio de pasos diarios
- `calorie_deficit`: Déficit calórico (si aplica)
- `weight_trend`: Tendencia de peso
- `activity_level`: Nivel de actividad (bajo/medio/alto)
- `consistency_score`: Puntuación de consistencia

#### `applyNutritionRules(userId, metrics)`
Aplica reglas nutricionales basadas en métricas.

**Parámetros:**
- `userId`: ID del usuario
- `metrics`: Métricas actuales

**Retorna:**
```typescript
Array<{
  rule: string,
  status: 'met' | 'not_met' | 'warning',
  message: string
}>
```

**Reglas Ejemplo:**
- Pasos diarios >= 8000 → Met
- Calorías quemadas >= 2000 → Met
- Peso dentro de rango saludable → Met

#### `checkPermissions(userId, resource, action)`
Verifica permisos de un usuario sobre un recurso.

**Parámetros:**
- `userId`: ID del usuario
- `resource`: Recurso (`'patient_data' | 'recommendations'`)
- `action`: Acción (`'read' | 'write' | 'delete'`)

**Retorna:**
```typescript
{
  allowed: boolean,
  reason?: string
}
```

**Reglas de Permisos:**
- Paciente: Solo puede leer/escribir sus propios datos
- Nutricionista: Puede leer datos de pacientes asignados

#### `validateRoleAccess(userId, requiredRole)`
Valida que un usuario tenga el rol requerido.

**Parámetros:**
- `userId`: ID del usuario
- `requiredRole`: Rol requerido (`'patient' | 'nutritionist'`)

**Retorna:**
```typescript
{
  valid: boolean,
  userRole: string
}
```

### Cálculo de Tendencias

El servicio calcula tendencias comparando períodos:

```typescript
function calculateTrend(current: number[], previous: number[]): 'increasing' | 'decreasing' | 'stable' {
  const currentAvg = average(current);
  const previousAvg = average(previous);
  const change = ((currentAvg - previousAvg) / previousAvg) * 100;
  
  if (change > 5) return 'increasing';
  if (change < -5) return 'decreasing';
  return 'stable';
}
```

## Integración entre Servicios

Los servicios se integran de la siguiente manera:

```mermaid
flowchart LR
    A[Request] --> B[Business Logic]
    B --> C[Google Fit Service]
    B --> D[OpenAI Service]
    C --> E[Database]
    D --> E
    B --> F[Response]
```

### Flujo Típico: Generar Recomendación

1. **Business Logic** recibe request
2. **Business Logic** llama a **Google Fit Service** para obtener métricas
3. **Business Logic** calcula indicadores
4. **Business Logic** llama a **OpenAI Service** con contexto
5. **OpenAI Service** genera recomendación
6. **Business Logic** guarda recomendación en BD
7. **Business Logic** retorna respuesta

## Testing de Servicios

### Estrategia

- **Unit Tests**: Cada función de servicio por separado
- **Integration Tests**: Servicios con APIs mockeadas
- **E2E Tests**: Flujos completos con servicios reales (staging)

### Mocking

- Google Fit API: Mock con datos de ejemplo
- OpenAI API: Mock con respuestas predefinidas
- Database: Usar base de datos de testing

## Consideraciones MVP

**Implementar:**
- Google Fit Service básico (obtener métricas principales)
- OpenAI Service básico (generar recomendaciones simples)
- Business Logic básico (calcular indicadores principales)

**No implementar:**
- Sincronización automática programada
- Recomendaciones avanzadas con múltiples modelos
- Reglas nutricionales complejas
- Analytics avanzados

