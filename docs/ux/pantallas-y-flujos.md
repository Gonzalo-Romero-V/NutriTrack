# NutriTrack - Mapa Completo de Pantallas y Flujos UX

## Guía de Uso de Este Documento

Este documento define **exclusivamente** la experiencia de usuario, navegación y flujos de la aplicación. No incluye detalles técnicos de backend, base de datos o implementación.

**Principios de diseño aplicados:**
- Estilo moderno y elegante (coherente con la landing page)
- Tipografía: Poppins (300, 400, 500, 600, 700)
- Color primario: #57b1a5 (primary-500)
- Diseño limpio, espaciado generoso, componentes claros
- Navegación intuitiva y flujos directos

---

## 1. Flujos Principales por Rol

### 1.1 Flujo Completo: Usuario Nuevo → Paciente Activo

```
Landing Page (/)
  └─> Click "Comenzar ahora" o "Inicio de sesión"
  
Login con Google (/auth/signin)
  └─> Redirección a Google OAuth
  └─> Autorización con Google
  
Callback (/auth/callback)
  └─> NextAuth procesa autenticación
  └─> Usuario nuevo detectado
  
Selección de Rol (/onboarding/seleccion-rol)
  └─> Usuario elige "Paciente"
  
Onboarding Paciente - Paso 1 (/onboarding/paciente)
  └─> Formulario: Datos personales
  └─> Validación y guardado
  
Onboarding Paciente - Paso 2 (/onboarding/paciente?step=2)
  └─> Formulario: Código de nutricionista
  └─> Validación y vinculación
  
Dashboard Paciente (/dashboard)
  └─> Vista principal con métricas y gráficos
```

### 1.2 Flujo Completo: Usuario Nuevo → Nutricionista Activo

```
Landing Page (/)
  └─> Click "Comenzar ahora" o "Inicio de sesión"
  
Login con Google (/auth/signin)
  └─> Redirección a Google OAuth
  
Callback (/auth/callback)
  └─> Usuario nuevo detectado
  
Selección de Rol (/onboarding/seleccion-rol)
  └─> Usuario elige "Nutricionista"
  
Onboarding Nutricionista (/onboarding/nutricionista)
  └─> Visualización de código único generado
  └─> Confirmación y continuar
  
Dashboard Nutricionista (/dashboard)
  └─> Lista de pacientes vinculados
```

### 1.3 Flujo: Usuario Existente (Re-login)

```
Login con Google (/auth/signin)
  └─> Usuario autenticado previamente
  
Redirección automática según estado:
  - Sin rol → /onboarding/seleccion-rol
  - Con rol, sin onboarding → /onboarding/[rol]
  - Completo → /dashboard
```

---

## 2. Pantallas Detalladas por Rol

## ROL: PACIENTE

### 2.1 Landing Page (/)
**Estado:** Público (sin autenticación requerida)

**Diseño:**
- Header con logo NutriTrack (isologotipo-primary)
- Navegación: Documentación, Nosotros
- Botones: "Inicio de sesión" (ghost), "Comenzar ahora" (primary)
- Hero section centrado con título grande
- Footer con links informativos

**Acciones disponibles:**
- Click "Comenzar ahora" → `/auth/signin`
- Click "Inicio de sesión" → `/auth/signin`
- Click "Saber más" → `/docs` (si existe)

**Estilo visual:**
- Fondo blanco limpio
- Título con `text-primary-500` para "NutriTrack"
- Espaciado generoso (py-20 sm:py-32)
- Botones con iconos de Lucide React

---

### 2.2 Autenticación con Google (/auth/signin)
**Estado:** Público

**Diseño:**
- Layout centrado, similar a landing pero más simple
- Logo NutriTrack pequeño arriba
- Título: "Inicia sesión en NutriTrack"
- Subtítulo: "Continúa con tu cuenta de Google"
- Botón grande: "Continuar con Google" (con icono de Google)
- Link pequeño: "Volver al inicio"

**Flujo de interacción:**
1. Usuario hace click en "Continuar con Google"
2. Redirección a Google OAuth (manejado por NextAuth)
3. Usuario autoriza en Google
4. Callback automático a `/auth/callback`
5. Redirección según estado del usuario

**Estados de redirección:**
- Usuario nuevo → `/onboarding/seleccion-rol`
- Usuario con rol pero sin onboarding → `/onboarding/paciente` o `/onboarding/nutricionista`
- Usuario completo → `/dashboard`

---

### 2.3 Selección de Rol (/onboarding/seleccion-rol)
**Estado:** Autenticado, sin rol asignado

**Diseño:**
- Layout centrado con máximo ancho
- Título: "¿Cómo quieres usar NutriTrack?"
- Subtítulo: "Selecciona tu rol para continuar"
- Dos cards grandes lado a lado (responsive: stack en móvil)

**Card "Paciente":**
- Icono: User o Heart (Lucide)
- Título: "Soy Paciente"
- Descripción: "Registra tus datos nutricionales y recibe recomendaciones personalizadas"
- Botón: "Seleccionar" (outline)
- Hover: Borde primary-500, fondo primary-50

**Card "Nutricionista":**
- Icono: UserCheck o Stethoscope (Lucide)
- Título: "Soy Nutricionista"
- Descripción: "Supervisa y guía a tus pacientes en su seguimiento nutricional"
- Botón: "Seleccionar" (outline)
- Hover: Borde primary-500, fondo primary-50

**Acciones:**
- Click en card o botón → Asigna rol y redirige a `/onboarding/paciente` o `/onboarding/nutricionista`

**Estilo visual:**
- Cards con sombra suave, bordes redondeados
- Espaciado generoso entre cards
- Transiciones suaves en hover

---

### 2.4 Onboarding Paciente - Paso 1: Datos Personales (/onboarding/paciente?step=1)
**Estado:** Autenticado, rol PACIENTE

**Diseño:**
- Layout centrado con formulario
- Indicador de progreso: "Paso 1 de 2" (barra de progreso visual)
- Título: "Cuéntanos sobre ti"
- Subtítulo: "Necesitamos algunos datos básicos para comenzar"

**Formulario (React Hook Form + Zod):**
1. **Nombres** (text input, requerido)
   - Label: "Nombres completos"
   - Placeholder: "Ej: María González"
   - Validación: Mínimo 2 caracteres

2. **Edad** (number input, requerido)
   - Label: "Edad"
   - Placeholder: "Ej: 28"
   - Validación: Entre 1 y 120 años

3. **Sexo** (select/radio, requerido)
   - Label: "Sexo"
   - Opciones: Masculino, Femenino, Otro
   - Componente: Radix Select o Radio Group

4. **Talla** (number input, requerido)
   - Label: "Talla (cm)"
   - Placeholder: "Ej: 165"
   - Validación: Entre 50 y 250 cm
   - Ayuda: "Tu altura en centímetros"

5. **Peso inicial** (number input, requerido)
   - Label: "Peso inicial (kg)"
   - Placeholder: "Ej: 70.5"
   - Validación: Entre 20 y 300 kg
   - Ayuda: "Tu peso actual en kilogramos"

**Botones:**
- "Siguiente" (primary, a la derecha)
- Validación en tiempo real con mensajes de error claros

**Estilo visual:**
- Inputs con bordes sutiles, focus con ring primary-500
- Mensajes de error en rojo (error-500)
- Espaciado consistente entre campos

---

### 2.5 Onboarding Paciente - Paso 2: Código Nutricionista (/onboarding/paciente?step=2)
**Estado:** Autenticado, rol PACIENTE, datos personales completados

**Diseño:**
- Layout centrado
- Indicador de progreso: "Paso 2 de 2"
- Título: "Vincula con tu nutricionista"
- Subtítulo: "Ingresa el código único que te proporcionó tu nutricionista"

**Formulario:**
- **Código de nutricionista** (text input, requerido)
  - Label: "Código único"
  - Placeholder: "NTR-XXXXXX"
  - Validación: Formato NTR- seguido de 6 caracteres alfanuméricos
  - Ayuda: "Solicita este código a tu nutricionista. Tiene el formato NTR-XXXXXX"
  - Icono de ayuda con tooltip

**Estados del formulario:**
- Código inválido (formato incorrecto) → Mensaje: "El código debe tener el formato NTR-XXXXXX"
- Código no encontrado → Mensaje: "Este código no existe. Verifica con tu nutricionista"
- Código válido → Vinculación exitosa, redirección a dashboard

**Botones:**
- "Atrás" (ghost, izquierda)
- "Vincular y continuar" (primary, derecha)

**Al completar:**
- Mensaje de éxito: "¡Vinculación exitosa! Redirigiendo..."
- Redirección automática a `/dashboard` después de 1 segundo

---

### 2.6 Dashboard Paciente (/dashboard)
**Estado:** Autenticado, rol PACIENTE, onboarding completo

**Layout:**
- Sidebar izquierdo fijo (navegación)
- Contenido principal con scroll
- Header superior con información del usuario

**Sidebar (navegación principal):**
- Logo NutriTrack pequeño arriba
- Separador
- Items de navegación (iconos + texto):
  1. **Dashboard** (activo) - Icono: LayoutDashboard
  2. **Registrar datos** - Icono: Scale
  3. **Registrar alimentación** - Icono: Camera
  4. **Recomendaciones** - Icono: MessageSquare
  5. **Perfil** - Icono: User
- Separador
- **Cerrar sesión** - Icono: LogOut (abajo)

**Estilo del sidebar:**
- Fondo: neutral-50
- Items activos: fondo primary-50, texto primary-600, borde izquierdo primary-500
- Items hover: fondo neutral-100
- Ancho: ~240px en desktop, colapsable en móvil

**Contenido Principal:**

**Header del contenido:**
- Título: "Dashboard"
- Subtítulo: "Resumen de tu seguimiento nutricional"
- Fecha actual destacada

**Sección 1: Métricas del Día (Grid de 4 cards)**
Cards horizontales con:
- **Calorías ingeridas**
  - Número grande: "1,850" (ejemplo)
  - Unidad: "kcal"
  - Icono: UtensilsCrossed
  - Color: primary-500
  - Subtítulo: "Hoy"

- **Calorías gastadas**
  - Número grande: "450"
  - Unidad: "kcal"
  - Icono: Flame
  - Color: warning-500
  - Subtítulo: "Estimado"

- **Balance calórico**
  - Número grande: "+1,400"
  - Unidad: "kcal"
  - Icono: TrendingUp o TrendingDown
  - Color: success-500 (positivo) o error-500 (negativo)
  - Subtítulo: "Balance del día"

- **IMC actual**
  - Número grande: "24.2"
  - Unidad: "kg/m²"
  - Icono: Activity
  - Color: info-500
  - Badge de estado: "Normal" (success), "Bajo peso" (warning), "Sobrepeso" (warning), "Obesidad" (error)

**Estilo de cards:**
- Fondo blanco, sombra suave
- Bordes redondeados
- Padding generoso
- Números con tipografía bold grande

**Sección 2: Gráficos (Grid de 2 columnas)**
- **Gráfico 1: Evolución de Peso**
  - Título: "Evolución de peso"
  - Tipo: Línea (Recharts)
  - Eje X: Fechas (últimos 30 días o histórico completo)
  - Eje Y: Peso en kg
  - Puntos interactivos con tooltip
  - Color de línea: primary-500

- **Gráfico 2: Balance Calórico**
  - Título: "Balance calórico semanal"
  - Tipo: Línea o área (Recharts)
  - Eje X: Días de la semana (últimos 7 días)
  - Eje Y: Calorías (balance)
  - Línea de referencia en 0
  - Color positivo: success-500, negativo: error-500

**Sección 3: Recomendaciones Recientes**
- Título: "Recomendaciones recientes"
- Link: "Ver todas" (a `/dashboard/recomendaciones`)
- Lista de últimas 3 recomendaciones:
  - Card por recomendación:
    - Badge: "Nutricionista" (primary) o "IA" (neutral)
    - Título de la recomendación
    - Contenido truncado (primeras 2 líneas)
    - Fecha: "Hace 2 días"
    - Botón: "Leer más"

**Acciones disponibles:**
- Click en items del sidebar → Navegación a otras secciones
- Click en "Ver todas" recomendaciones → `/dashboard/recomendaciones`
- Click en card de recomendación → Expandir o ir a detalle

---

### 2.7 Registrar Datos (/dashboard/registrar-datos)
**Estado:** Autenticado, rol PACIENTE

**Layout:**
- Mismo sidebar que dashboard
- Contenido principal centrado

**Contenido:**
- Título: "Registrar datos"
- Subtítulo: "Actualiza tu peso y talla"

**Formulario (React Hook Form + Zod):**
1. **Peso** (number input, requerido)
   - Label: "Peso (kg)"
   - Placeholder: "Ej: 72.5"
   - Validación: Entre 20 y 300 kg
   - Ayuda: "Tu peso actual"

2. **Talla** (number input, opcional)
   - Label: "Talla (cm)"
   - Placeholder: "Ej: 165"
   - Validación: Entre 50 y 250 cm
   - Ayuda: "Opcional. Solo si ha cambiado"

3. **Fecha** (date picker, requerido)
   - Label: "Fecha"
   - Default: Hoy
   - Validación: No puede ser fecha futura
   - Componente: Input type="date" o date picker personalizado

**Botones:**
- "Cancelar" (ghost, izquierda) → Redirige a `/dashboard`
- "Guardar" (primary, derecha) → Guarda y muestra mensaje de éxito

**Al guardar:**
- Mensaje de éxito: "Datos guardados correctamente"
- Opción: "Ver en dashboard" o permanecer en la página

**Historial (opcional, sección inferior):**
- Título: "Registros anteriores"
- Tabla o lista con últimos 5 registros:
  - Fecha | Peso | Talla | Acciones
  - Botón "Editar" (si se implementa en MVP)

---

### 2.8 Registrar Alimentación (/dashboard/registrar-alimentacion)
**Estado:** Autenticado, rol PACIENTE

**Layout:**
- Mismo sidebar que dashboard
- Contenido principal con dos secciones

**Sección 1: Subir Fotos de Comidas**
- Título: "Fotos de comidas"
- Subtítulo: "Sube fotos de tus comidas del día"

**Componente de subida:**
- Área de drag & drop grande
- O botón "Seleccionar fotos"
- Texto: "Arrastra fotos aquí o haz click para seleccionar"
- Formatos aceptados: JPG, PNG (máx 5MB cada una)
- Múltiples fotos permitidas

**Preview de fotos seleccionadas:**
- Grid de miniaturas
- Cada miniatura tiene:
  - Imagen preview
  - Botón "Eliminar" (X) en esquina
  - Nombre del archivo truncado

**Botón:**
- "Subir fotos" (primary) → Sube todas las fotos seleccionadas
- Mensaje: "Puedes subir varias fotos del mismo día"

**Al subir:**
- Loading state durante subida
- Mensaje de éxito: "X fotos subidas correctamente"
- Las fotos quedan asociadas a la fecha de hoy

**Sección 2: Actividad Física**
- Título: "Actividad física del día"
- Subtítulo: "Describe tu actividad física para estimar calorías gastadas"

**Textarea:**
- Label: "Descripción de actividad física"
- Placeholder: "Ej: Caminé 30 minutos por el parque, luego fui al gimnasio y hice pesas durante 45 minutos"
- Rows: 4
- Validación: Opcional, pero recomendado

**Ayuda:**
- Texto pequeño: "El sistema estimará automáticamente las calorías gastadas basándose en palabras clave como 'caminar', 'correr', 'gimnasio', etc."

**Botón:**
- "Guardar actividad" (primary) → Guarda descripción y estima calorías

**Al guardar:**
- Mensaje de éxito con estimación: "Actividad guardada. Calorías estimadas: 450 kcal"
- Opción: "Ver en dashboard"

---

### 2.9 Recomendaciones (/dashboard/recomendaciones)
**Estado:** Autenticado, rol PACIENTE

**Layout:**
- Mismo sidebar que dashboard
- Contenido principal con lista

**Header:**
- Título: "Recomendaciones"
- Subtítulo: "Sugerencias de tu nutricionista y asistidas por IA"

**Filtros (opcional, barra superior):**
- Botones: "Todas", "Nutricionista", "IA"
- Filtro activo destacado

**Lista de recomendaciones:**
- Ordenadas por fecha (más recientes primero)
- Card expandible por recomendación:

**Card de recomendación:**
- Header:
  - Badge: "Nutricionista" (primary-500) o "IA" (neutral-500)
  - Fecha: "Hace 2 días" o fecha completa
  - Icono de tipo según origen
- Título: Título de la recomendación (bold)
- Contenido: Texto completo (expandible si es muy largo)
- Footer:
  - Botón "Marcar como leída" (si no está leída)
  - Indicador visual si está leída

**Estados:**
- No leída: Borde izquierdo primary-500, fondo ligeramente destacado
- Leída: Estilo normal

**Estados vacíos:**
- Si no hay recomendaciones: Mensaje centrado "Aún no tienes recomendaciones. Tu nutricionista te enviará recomendaciones personalizadas."

---

### 2.10 Perfil (/dashboard/perfil)
**Estado:** Autenticado, rol PACIENTE

**Layout:**
- Mismo sidebar que dashboard
- Contenido principal con formulario

**Header:**
- Título: "Mi perfil"
- Subtítulo: "Información personal"

**Formulario (solo lectura o editable según MVP):**
- **Nombres** (text, solo lectura)
- **Email** (text, solo lectura, viene de Google)
- **Edad** (number, solo lectura)
- **Sexo** (text, solo lectura)
- **Talla** (number, solo lectura)
- **Peso inicial** (number, solo lectura)
- **Nutricionista vinculado** (text, solo lectura)
  - Muestra: "Nutricionista: [Nombre]" o código si no hay nombre

**Botones:**
- "Editar" (si se permite edición en MVP) → Convierte campos a editables
- "Guardar cambios" (si está en modo edición)

**Nota MVP:** En el MVP inicial, el perfil puede ser solo lectura. La edición se puede agregar después.

---

## ROL: NUTRICIONISTA

### 3.1 Onboarding Nutricionista (/onboarding/nutricionista)
**Estado:** Autenticado, rol NUTRITIONIST

**Diseño:**
- Layout centrado
- Título: "¡Bienvenido a NutriTrack!"
- Subtítulo: "Tu código único de vinculación"

**Código único destacado:**
- Caja grande con fondo primary-50
- Código en tipografía monospace grande: `NTR-A9F2KQ` (ejemplo)
- Tamaño de fuente: text-4xl o mayor
- Color: primary-700
- Borde: primary-200

**Acciones:**
- Botón "Copiar código" (primary) → Copia al clipboard, muestra toast "Código copiado"
- Botón secundario "Descargar código" (opcional, genera imagen o PDF)

**Mensaje informativo:**
- Texto: "Comparte este código con tus pacientes para que se vinculen contigo. Cada paciente necesitará ingresar este código durante su registro."
- Icono de información

**Botón principal:**
- "Continuar al Dashboard" (primary, grande) → Redirige a `/dashboard`

**Al completar:**
- El código queda asociado al nutricionista
- Redirección a dashboard

---

### 3.2 Dashboard Nutricionista (/dashboard)
**Estado:** Autenticado, rol NUTRITIONIST, onboarding completo

**Layout:**
- Header superior fijo con código único siempre visible
- Contenido principal con lista de pacientes

**Header superior:**
- Logo NutriTrack a la izquierda
- Código único a la derecha:
  - Texto: "Mi código:"
  - Código: `NTR-A9F2KQ` (monospace, primary-600)
  - Botón pequeño "Copiar" (icono Copy)
- Botón "Cerrar sesión" (ghost, esquina derecha)

**Contenido Principal:**

**Header del contenido:**
- Título: "Mis pacientes"
- Subtítulo: "Pacientes vinculados a tu código"
- Contador: "X pacientes" (badge)

**Lista de pacientes:**
- Grid de cards (responsive: 1 col móvil, 2-3 cols desktop)

**Card de paciente:**
- Header:
  - Nombre del paciente (bold, text-lg)
  - Badge de estado: "Activo" (success) o "Inactivo" (neutral)
- Información básica:
  - Edad, Sexo (texto pequeño)
  - IMC actual (número destacado)
  - Última actualización: "Última actividad: hace 2 días"
- Métricas rápidas (mini cards o badges):
  - Balance calórico hoy: "+1,400 kcal"
  - Peso actual: "72.5 kg"
- Acciones:
  - Botón "Ver detalle" (primary) → `/dashboard/paciente/[id]`
  - Botón "Ver recomendaciones" (ghost, opcional)

**Estados vacíos:**
- Si no hay pacientes: Mensaje centrado "Aún no tienes pacientes vinculados. Comparte tu código único para que los pacientes se registren contigo."

**Estilo visual:**
- Cards con sombra suave, hover con elevación
- Colores consistentes con el sistema de diseño
- Espaciado generoso

---

### 3.3 Vista Detalle Paciente (/dashboard/paciente/[id])
**Estado:** Autenticado, rol NUTRITIONIST

**Layout:**
- Header con breadcrumb: "Mis pacientes > [Nombre del paciente]"
- Contenido con tabs o secciones scrollables

**Navegación:**
- Botón "← Volver a pacientes" (ghost, arriba)
- Tabs horizontales (Radix Tabs):
  1. **Resumen** (activo por defecto)
  2. **Fotos de comidas**
  3. **Recomendaciones**

**Tab 1: Resumen**

**Sección: Datos Personales**
- Card con información:
  - Nombre completo
  - Edad, Sexo
  - Talla inicial
  - Peso inicial
  - Fecha de vinculación

**Sección: Métricas Actuales**
- Grid de 3 cards:
  - **IMC actual**: 24.2 kg/m² (con badge de estado)
  - **Peso actual**: 72.5 kg
  - **Balance calórico hoy**: +1,400 kcal

**Sección: Gráficos**
- **Gráfico 1: Evolución de Peso**
  - Línea de tiempo con puntos de peso
  - Tooltips interactivos
  - Rango de fechas seleccionable (últimos 7/30/90 días o todo)

- **Gráfico 2: Balance Calórico**
  - Línea o área con balance diario
  - Línea de referencia en 0
  - Últimos 7-14 días

**Tab 2: Fotos de Comidas**

**Organización:**
- Agrupadas por fecha (más recientes primero)
- Cada día es una sección expandible

**Sección por día:**
- Header:
  - Fecha: "15 de Enero, 2024"
  - Contador: "3 fotos"
- Grid de fotos:
  - Miniaturas clickeables (abren modal o lightbox)
  - Cada foto tiene overlay con número si hay varias
- Formulario de calorías:
  - Input: "Calorías estimadas (kcal)"
  - Placeholder: "Ej: 650"
  - Validación: Número positivo
  - Botón "Guardar calorías" (primary)
  - Mensaje de ayuda: "Ingresa el total estimado de calorías de todas las comidas del día"

**Estados:**
- Si ya hay calorías guardadas: Muestra el número guardado, permite editar
- Si no hay calorías: Campo vacío, botón "Guardar"
- Al guardar: Mensaje de éxito, actualización inmediata

**Tab 3: Recomendaciones**

**Sección: Recomendaciones Existentes**
- Lista de recomendaciones (del nutricionista y/o IA)
- Cada recomendación muestra:
  - Badge: "Tu recomendación" (primary) o "IA" (neutral)
  - Título
  - Contenido completo
  - Fecha
  - Botón "Editar" (si es del nutricionista)

**Sección: Nueva Recomendación**
- Título: "Escribir nueva recomendación"
- Formulario:
  - **Título** (text input, requerido)
    - Placeholder: "Ej: Ajuste en consumo de proteínas"
  - **Contenido** (textarea, requerido)
    - Placeholder: "Escribe tu recomendación personalizada para el paciente..."
    - Rows: 6
  - Checkbox (opcional): "Generar sugerencia con IA basada en datos del paciente"
    - Si está marcado, muestra preview de sugerencia IA antes de guardar
- Botón "Guardar recomendación" (primary)

**Al guardar:**
- Mensaje de éxito
- La recomendación aparece en la lista
- El paciente la verá en su dashboard

---

### 3.4 Perfil Nutricionista (/dashboard/perfil)
**Estado:** Autenticado, rol NUTRITIONIST

**Layout:**
- Similar al perfil de paciente pero más simple

**Contenido:**
- **Email** (solo lectura, viene de Google)
- **Código único** (solo lectura, destacado)
  - Muestra el código con botón "Copiar"
- **Fecha de registro** (solo lectura)

**Información adicional (opcional):**
- Total de pacientes vinculados
- Estadísticas básicas (si se implementan)

---

## 4. Navegación y Estructura de Rutas

### 4.1 Rutas Públicas
```
/                          → Landing Page
/auth/signin              → Login con Google
/auth/callback            → Callback de Google (automático)
```

### 4.2 Rutas Protegidas - Paciente
```
/onboarding/seleccion-rol          → Selección de rol (si no tiene rol)
/onboarding/paciente               → Onboarding paciente (multi-paso)
/dashboard                         → Dashboard principal
/dashboard/registrar-datos         → Registrar peso/talla
/dashboard/registrar-alimentacion  → Subir fotos y actividad física
/dashboard/recomendaciones         → Ver todas las recomendaciones
/dashboard/perfil                  → Perfil del paciente
```

### 4.3 Rutas Protegidas - Nutricionista
```
/onboarding/seleccion-rol        → Selección de rol (si no tiene rol)
/onboarding/nutricionista        → Onboarding nutricionista
/dashboard                        → Lista de pacientes
/dashboard/paciente/[id]          → Detalle de paciente específico
/dashboard/perfil                 → Perfil del nutricionista
```

### 4.4 Protección de Rutas
- Todas las rutas excepto `/` y `/auth/*` requieren autenticación
- Middleware de Next.js verifica:
  1. Usuario autenticado
  2. Rol asignado (para rutas de dashboard)
  3. Onboarding completo (para rutas de dashboard)
- Redirecciones automáticas según estado

---

## 5. Componentes de Navegación

### 5.1 Sidebar (Paciente)
**Estructura:**
```
[Logo NutriTrack pequeño]
─────────────────────────
📊 Dashboard
⚖️ Registrar datos
📷 Registrar alimentación
💬 Recomendaciones
👤 Perfil
─────────────────────────
🚪 Cerrar sesión
```

**Comportamiento:**
- Siempre visible en desktop (ancho fijo ~240px)
- En móvil: Drawer que se abre con botón hamburguesa
- Item activo destacado visualmente
- Hover states suaves

### 5.2 Header (Nutricionista)
**Estructura:**
```
[Logo]                    [Mi código: NTR-XXXXXX] [Copiar] [Cerrar sesión]
```

**Comportamiento:**
- Fijo en la parte superior
- Código siempre visible
- Botón copiar con feedback visual

---

## 6. Estados y Feedback Visual

### 6.1 Estados de Carga
- Spinner o skeleton loaders durante:
  - Carga de datos del dashboard
  - Subida de fotos
  - Guardado de formularios
- Mensajes: "Cargando..." con icono de loading

### 6.2 Mensajes de Éxito
- Toast notifications (temporales, desaparecen automáticamente)
- Mensajes inline en formularios
- Color: success-500, icono de check

### 6.3 Mensajes de Error
- Toast notifications para errores críticos
- Mensajes inline en formularios (debajo del campo)
- Color: error-500, icono de alert
- Mensajes claros y accionables

### 6.4 Estados Vacíos
- Mensajes amigables cuando no hay datos
- Iconos ilustrativos
- Sugerencias de acción cuando aplica

---

## 7. Consistencia Visual y de Diseño

### 7.1 Tipografía
- **Títulos principales**: Poppins Bold (600-700), text-3xl o mayor
- **Títulos de sección**: Poppins SemiBold (600), text-xl o text-2xl
- **Texto cuerpo**: Poppins Regular (400), text-base
- **Texto pequeño**: Poppins Regular (400), text-sm
- **Números destacados**: Poppins Bold (700), text-2xl o mayor

### 7.2 Espaciado
- Padding de secciones: py-8 o py-12
- Gap entre elementos: gap-4 o gap-6
- Margin entre secciones: mb-8 o mb-12
- Padding interno de cards: p-6

### 7.3 Colores
- **Primario**: primary-500 (#57b1a5) para acciones principales
- **Éxito**: success-500 para confirmaciones
- **Advertencia**: warning-500 para alertas
- **Error**: error-500 para errores
- **Neutral**: neutral-500 para texto secundario
- **Fondos**: neutral-50 para fondos sutiles, white para cards

### 7.4 Bordes y Sombras
- Bordes redondeados: rounded-lg (8px) o rounded-xl (12px)
- Sombras suaves: shadow-sm para cards, shadow-md para modales
- Bordes sutiles: border-neutral-200

### 7.5 Iconos
- Librería: Lucide React (ya incluida)
- Tamaño consistente: h-4 w-4 para pequeños, h-5 w-5 para medianos, h-6 w-6 para grandes
- Color: inherit del texto o primary-500 para acciones

---

## 8. Responsive Design

### 8.1 Breakpoints (Tailwind)
- **Móvil**: < 640px (sm)
- **Tablet**: 640px - 1024px (md, lg)
- **Desktop**: > 1024px (xl, 2xl)

### 8.2 Adaptaciones por Dispositivo

**Móvil:**
- Sidebar se convierte en drawer
- Grid de cards: 1 columna
- Métricas del día: stack vertical
- Gráficos: ancho completo, scroll horizontal si es necesario
- Formularios: campos apilados

**Tablet:**
- Sidebar puede ser colapsable
- Grid de cards: 2 columnas
- Métricas: 2x2 grid

**Desktop:**
- Sidebar siempre visible
- Grid de cards: 3-4 columnas
- Métricas: 4 columnas
- Gráficos: 2 columnas lado a lado

---

## 9. Flujos de Interacción Clave

### 9.1 Flujo: Paciente registra datos diarios
```
Dashboard → Click "Registrar datos" → 
Formulario peso/talla → Guardar → 
Mensaje éxito → Volver a dashboard → 
Gráficos actualizados automáticamente
```

### 9.2 Flujo: Paciente sube fotos y actividad
```
Dashboard → Click "Registrar alimentación" → 
Subir fotos (drag & drop) → 
Escribir actividad física → 
Guardar → Mensaje éxito → 
Nutricionista ve fotos en su dashboard
```

### 9.3 Flujo: Nutricionista revisa y completa datos
```
Dashboard → Click paciente → 
Tab "Fotos de comidas" → 
Ver fotos del día → 
Ingresar calorías estimadas → 
Guardar → Calorías aparecen en dashboard del paciente
```

### 9.4 Flujo: Nutricionista escribe recomendación
```
Dashboard → Click paciente → 
Tab "Recomendaciones" → 
Escribir título y contenido → 
(Opcional) Generar sugerencia IA → 
Guardar → Recomendación aparece en dashboard del paciente
```

---

## 10. Consideraciones de UX

### 10.1 Feedback Inmediato
- Validación en tiempo real en formularios
- Mensajes de éxito/error claros
- Estados de carga visibles
- Confirmaciones para acciones importantes

### 10.2 Navegación Clara
- Breadcrumbs donde sea útil
- Botones de "Volver" cuando aplica
- Links claros y descriptivos
- Indicadores visuales de página activa

### 10.3 Accesibilidad
- Labels claros en formularios
- Contraste adecuado de colores
- Navegación por teclado
- Textos alternativos en iconos

### 10.4 Performance Perceptiva
- Skeleton loaders en lugar de pantallas en blanco
- Optimización de imágenes (fotos de comidas)
- Lazy loading de gráficos si es necesario
- Transiciones suaves entre estados

---

## 11. Notas Finales

Este documento define la experiencia completa del usuario en NutriTrack. Todas las pantallas, flujos y interacciones están diseñados para ser:

- **Claros**: Información fácil de entender
- **Directos**: Flujos sin pasos innecesarios
- **Consistentes**: Mismo estilo y comportamiento en toda la app
- **Elegantes**: Diseño moderno y profesional
- **Funcionales**: Cada pantalla cumple un propósito claro

La implementación técnica seguirá estos lineamientos, asegurando que la GUI sea la guía para el backend y la base de datos, no al revés.
