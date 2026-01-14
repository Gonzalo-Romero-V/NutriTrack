# Arquitectura General - NutriTrack

## Visión de Alto Nivel

La aplicación está estructurada en 4 capas principales con servicios externos transversales:

```
Wearables → Google Fit → Backend API → Frontend Web
```

Con servicios externos:
- Google OAuth 2.0
- OpenAI API
- PostgreSQL

## Diagrama de Arquitectura General

```mermaid
flowchart TD
    %% External Data Sources
    W[Wearables<br/>Reloj / Banda / Celular]
    GF[Google Fit<br/>Health Data]

    %% Frontend
    FE[Frontend Web<br/>Next.js + React<br/>shadcn/ui · Radix · Recharts]

    %% Backend
    BE[Backend API<br/>Node.js + Express]

    AUTH[Auth Service<br/>Google OAuth 2.0]
    FIT[Google Fit Service<br/>Data Ingestion]
    BL[Business Logic<br/>Indicadores · Roles · Reglas]
    AI[OpenAI Service<br/>Recomendaciones IA]

    %% Database
    DB[(PostgreSQL)]

    %% Flows
    W --> GF
    GF -->|"OAuth + Fit API"| FIT
    FE -->|"REST / JSON"| BE

    BE --> AUTH
    BE --> FIT
    BE --> BL

    BL --> DB
    BL --> AI

    DB --> BE
    AI --> BE

    BE --> FE
```

## Flujo de Autenticación y Datos

```mermaid
sequenceDiagram
    participant P as Paciente
    participant FE as Frontend Next.js
    participant G as Google OAuth
    participant GF as Google Fit
    participant BE as Backend API
    participant DB as PostgreSQL
    participant AI as OpenAI

    P->>FE: Inicia sesión
    FE->>G: Login Google OAuth
    G-->>FE: Token OAuth
    FE->>BE: Envía token
    BE->>DB: Guarda usuario + tokens

    BE->>GF: Solicita datos de salud
    GF-->>BE: Métricas pasos, calorías, peso

    BE->>DB: Guarda métricas
    BE->>AI: Genera recomendación
    AI-->>BE: Texto recomendado

    BE->>FE: Dashboard + recomendaciones
```

## Componentes y Responsabilidades

### Frontend (Next.js)
- **Autenticación con Google**: Integración con OAuth 2.0
- **Visualización de dashboards**: Gráficos e indicadores de salud
- **Gráficos de indicadores**: Visualización de métricas usando Recharts
- **Mostrar recomendaciones**: Presentación de sugerencias generadas por IA

### Backend (Node.js + Express)
- **Gestión de autenticación y roles**: Control de acceso y permisos
- **Consumo de Google Fit API**: Obtención y sincronización de datos de salud
- **Normalización y persistencia de datos**: Transformación y almacenamiento de métricas
- **Generación de indicadores**: Cálculo de métricas derivadas
- **Orquestación de recomendaciones con IA**: Integración con OpenAI para generar sugerencias personalizadas

### Servicios Externos

#### Google Fit API
- Fuente principal de datos de salud
- Proporciona métricas como pasos, calorías, peso, frecuencia cardíaca
- Requiere autorización OAuth 2.0

#### Google OAuth 2.0
- Autenticación de usuarios
- Autorización para acceso a Google Fit
- Un solo login sirve para ambos propósitos

#### OpenAI API
- Generación de recomendaciones personalizadas
- Backend-only (nunca se consume desde el frontend)
- Prompt controlado por reglas de negocio

### Base de Datos (PostgreSQL)
- **Usuarios y roles**: Gestión de pacientes y nutricionistas
- **Relación paciente ↔ nutricionista**: Tabla de relación muchos a muchos
- **Métricas de salud**: Almacenamiento histórico de datos de Google Fit
- **Recomendaciones generadas**: Historial de recomendaciones de IA

## Roles del Sistema

### Paciente
- Visualiza sus propias métricas de salud
- Recibe recomendaciones personalizadas
- Acceso limitado a su propia información

### Nutricionista
- Visualiza pacientes asignados (futuro - MVP no incluye UI)
- Analiza métricas de pacientes (futuro)
- Gestión de relaciones con pacientes (futuro)

### Relación entre Roles
- Un nutricionista puede tener muchos pacientes
- Un paciente puede tener uno o varios nutricionistas (futuro)
- En el MVP: La relación existe en BD pero la UI del nutricionista puede NO existir aún

## Flujo de Datos End-to-End

### Caso: Paciente entra a ver su dashboard

1. **Login con Google**: Usuario se autentica con OAuth 2.0
2. **OAuth autoriza Google Fit**: El mismo token permite acceso a Google Fit API
3. **Backend guarda tokens**: Almacena access_token y refresh_token en BD
4. **Backend consulta Google Fit**: Obtiene métricas actuales del usuario
5. **Backend normaliza datos**: Transforma datos de Google Fit a formato interno
6. **Backend guarda métricas**: Persiste datos en PostgreSQL
7. **Backend genera indicadores**: Calcula métricas derivadas (promedios, tendencias)
8. **Backend (opcional) llama a OpenAI**: Genera recomendaciones personalizadas
9. **Frontend muestra gráficos + texto**: Presenta dashboard con visualizaciones y recomendaciones

## Qué está "Conectado pero Dormido" (MVP)

Estos componentes existen en la arquitectura pero no se implementan en el MVP inicial:

- ✅ Panel del nutricionista (estructura existe, UI no implementada)
- ✅ Gestión manual de pacientes (tabla existe, endpoints no implementados)
- ✅ Edición de datos (estructura existe, funcionalidad no implementada)
- ✅ Recomendaciones avanzadas (servicio básico existe, features avanzadas no)
- ✅ Seguimiento histórico largo (BD soporta, visualización limitada en MVP)
- ✅ Alertas automáticas (infraestructura existe, triggers no implementados)

**Regla de oro**: Arquitectura completa, funcionalidad mínima. Esto permite escalar sin rehacer cimientos.

## Principios de Diseño

1. **Separación de responsabilidades**: Cada capa tiene un propósito claro
2. **Autenticación unificada**: Google OAuth sirve para login y acceso a Fit
3. **IA backend-only**: Nunca se consume OpenAI desde el frontend por seguridad
4. **Escalabilidad**: Arquitectura permite agregar features sin rehacer base
5. **MVP-first**: Estructura completa pero funcionalidad mínima inicialmente

