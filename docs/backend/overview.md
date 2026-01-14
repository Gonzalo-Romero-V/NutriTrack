# Arquitectura Backend - NutriTrack

## Visión General

El backend está construido con Node.js y Express, organizado en módulos claros que separan responsabilidades. Utiliza TypeScript para type safety y sigue una arquitectura REST API.

## Estructura Modular

El backend se organiza en los siguientes módulos:

```
backend/
├── src/
│   ├── modules/
│   │   ├── auth/           # Autenticación y autorización
│   │   ├── google-fit/     # Integración con Google Fit API
│   │   ├── metrics/        # Cálculo y gestión de métricas
│   │   ├── recommendations/# Generación de recomendaciones
│   │   └── users/          # Gestión de usuarios y roles
│   ├── services/
│   │   ├── googleFitService.ts
│   │   ├── openAIService.ts
│   │   └── businessLogic.ts
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   └── error.middleware.ts
│   ├── routes/
│   │   └── index.ts
│   └── app.ts
```

## Módulos Principales

### 1. Auth Module (`auth/`)
**Responsabilidades:**
- Gestión de autenticación OAuth 2.0 con Google
- Validación de tokens
- Control de acceso basado en roles
- Middleware de autenticación

**Componentes:**
- Estrategia de Passport.js para Google OAuth
- Middleware para verificar tokens
- Helpers para gestión de sesiones

### 2. Google Fit Module (`google-fit/`)
**Responsabilidades:**
- Consumo de Google Fit API
- Sincronización de datos de salud
- Normalización de datos de Google Fit a formato interno
- Gestión de tokens de acceso y refresh

**Componentes:**
- Cliente de Google Fit API
- Servicio de sincronización
- Transformadores de datos

### 3. Metrics Module (`metrics/`)
**Responsabilidades:**
- Cálculo de indicadores derivados
- Agregación de métricas
- Cálculo de promedios y tendencias
- Almacenamiento de métricas procesadas

**Componentes:**
- Calculadores de indicadores
- Agregadores de datos
- Servicios de persistencia

### 4. Recommendations Module (`recommendations/`)
**Responsabilidades:**
- Orquestación de llamadas a OpenAI
- Construcción de prompts basados en reglas
- Almacenamiento de recomendaciones generadas
- Historial de recomendaciones

**Componentes:**
- Servicio de OpenAI
- Builder de prompts
- Gestor de recomendaciones

### 5. Users Module (`users/`)
**Responsabilidades:**
- Gestión de usuarios
- Gestión de roles (paciente/nutricionista)
- Relaciones paciente-nutricionista
- CRUD de usuarios

**Componentes:**
- Controladores de usuarios
- Servicios de roles
- Validadores de permisos

## Servicios Transversales

### Google Fit Service
- **Ubicación**: `services/googleFitService.ts`
- **Propósito**: Abstracción de la API de Google Fit
- **Funciones principales**:
  - Obtener métricas de salud
  - Sincronizar datos periódicamente
  - Manejar refresh de tokens

### OpenAI Service
- **Ubicación**: `services/openAIService.ts`
- **Propósito**: Integración con OpenAI API
- **Funciones principales**:
  - Generar recomendaciones personalizadas
  - Construir prompts según reglas de negocio
  - Manejar rate limiting y errores

### Business Logic Service
- **Ubicación**: `services/businessLogic.ts`
- **Propósito**: Lógica de negocio centralizada
- **Funciones principales**:
  - Cálculo de indicadores de salud
  - Aplicación de reglas nutricionales
  - Control de roles y permisos
  - Validaciones de negocio

## Flujo de Procesamiento de Datos

```mermaid
flowchart LR
    A[Request] --> B[Auth Middleware]
    B --> C[Route Handler]
    C --> D[Service Layer]
    D --> E[Business Logic]
    E --> F[Database]
    E --> G[External APIs]
    F --> H[Response]
    G --> H
```

### Flujo Detallado

1. **Request llega**: Cliente hace petición HTTP
2. **Auth Middleware**: Verifica autenticación y permisos
3. **Route Handler**: Enruta a controlador específico
4. **Service Layer**: Ejecuta lógica de negocio
5. **Business Logic**: Aplica reglas y cálculos
6. **Database/External APIs**: Persiste o consulta datos externos
7. **Response**: Retorna datos al cliente

## Middleware

### Auth Middleware
- Verifica tokens JWT o sesiones
- Valida permisos según rol
- Inyecta información de usuario en request

### Error Middleware
- Captura errores no manejados
- Formatea respuestas de error consistentes
- Logging de errores

## Patrones de Diseño Utilizados

### Service Pattern
- Separación entre controladores y lógica de negocio
- Servicios reutilizables entre módulos

### Repository Pattern (implícito con Prisma)
- Abstracción de acceso a datos
- Facilita testing y cambios de BD

### Middleware Pattern
- Procesamiento transversal de requests
- Autenticación, logging, validación

## Consideraciones de Seguridad

- Tokens nunca expuestos al frontend (excepto en cookies httpOnly)
- Validación de inputs en todos los endpoints
- Rate limiting en endpoints públicos
- Sanitización de datos antes de enviar a OpenAI
- Encriptación de tokens sensibles en BD

## Escalabilidad

- Módulos independientes permiten escalar por separado
- Servicios pueden convertirse en microservicios si es necesario
- Base de datos puede escalar horizontalmente con read replicas
- Caching puede agregarse en capa de servicios

## Testing (Futuro)

- Unit tests por módulo
- Integration tests para servicios
- E2E tests para flujos críticos
- Mocking de APIs externas (Google Fit, OpenAI)

