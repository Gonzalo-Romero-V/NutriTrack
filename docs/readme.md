# NutriTrack - Documentación Técnica

## Descripción del Proyecto

NutriTrack es una aplicación web que integra datos de salud desde wearables (relojes, bandas, celulares) a través de Google Fit, permitiendo a pacientes y nutricionistas visualizar métricas de salud y recibir recomendaciones personalizadas generadas por IA.

## Estructura de la Documentación

Esta documentación está organizada jerárquicamente para facilitar la consulta durante el desarrollo:

### 📋 Estado Actual del Sistema (Overview)
- **[Reglas de Negocio Fundamentales](overview/reglas-negocio.md)** - Reglas de dominio que rigen todo el sistema (BASE CONCEPTUAL)
- **[Frontend - Estado Actual](overview/frontend.md)** - Estado actual del frontend: stack, estructura, funcionalidades implementadas, correspondencia con endpoints
- **[Backend - Estado Actual](overview/backend.md)** - Estado actual del backend: 19 endpoints, middleware, reglas de negocio, correspondencia con datos
- **[Datos - Estado Actual](overview/datos.md)** - Estado actual del modelo de datos: 7 entidades, relaciones, constraints, correspondencia con endpoints

> **Nota:** Los documentos en `overview/` consolidan el estado actual del sistema basándose en el código implementado. Se actualizan en paralelo con los cambios del sistema. **Las reglas de negocio** son la base conceptual sobre la cual se construye todo lo demás. La documentación ha sido verificada exhaustivamente y está 100% consistente con el código implementado, lista para la fase de expansión.

### 📐 Arquitectura General
- **[Arquitectura General](architecture/overview.md)** - Diagramas de arquitectura, flujos de datos y componentes
- **[Stack Tecnológico](architecture/technologies.md)** - Tecnologías y versiones utilizadas

### ⚙️ Backend
- **[Arquitectura Backend](backend/overview.md)** - Estructura modular y organización del código
- **[API REST](backend/api.md)** - Endpoints y especificaciones
- **[Autenticación](backend/authentication.md)** - OAuth 2.0, Google Fit, gestión de tokens
- **[Servicios](backend/services.md)** - Google Fit, OpenAI, Business Logic

### 🎨 Frontend
- **[Arquitectura Frontend](frontend/overview.md)** - Stack tecnológico, estructura y estilos

### 🗄️ Base de Datos
- **[Esquema de Datos](database/schema.md)** - Modelo de datos, entidades y relaciones
- **[Migraciones](database/migrations.md)** - Estrategia de migraciones y seeds

## Navegación Rápida

### Para entender la arquitectura completa
1. Comienza con [Arquitectura General](architecture/overview.md)
2. Revisa el [Stack Tecnológico](architecture/technologies.md)
3. Explora cada capa según necesidad

### Para desarrollo específico
- **Backend**: Consulta [Backend Overview](backend/overview.md) → [API](backend/api.md) → [Servicios](backend/services.md)
- **Frontend**: Consulta [Frontend Overview](frontend/overview.md)
- **Base de Datos**: Consulta [Esquema](database/schema.md) → [Migraciones](database/migrations.md)

## Convenciones de Documentación

- Todos los diagramas están en formato Mermaid integrados en los archivos Markdown
- La documentación sigue una estructura jerárquica: General → Específico
- Cada archivo es autocontenido pero referencia otros cuando es necesario

