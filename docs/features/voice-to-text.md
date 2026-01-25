# Funcionalidad de Voz a Texto con IA

## Visión General

Sistema completo de captura de voz para descripciones de comidas y actividades físicas, utilizando OpenAI Whisper para transcripción y GPT-4o para síntesis inteligente con personalidad de nutricionista.

## Arquitectura

```mermaid
sequenceDiagram
    participant U as Usuario
    participant FE as Frontend
    participant BE as Backend
    participant W as Whisper API
    participant GPT as GPT-4o API

    U->>FE: Graba audio (MediaRecorder)
    FE->>BE: POST /transcribe-audio (audio file)
    BE->>W: Transcribe audio
    W-->>BE: Transcripción texto
    BE->>GPT: Sintetiza con prompt nutricionista
    GPT-->>BE: Descripción sintetizada + preguntas opcionales
    BE-->>FE: { transcription, synthesized, questions }
    FE->>U: Muestra transcripción y síntesis
    U->>FE: Acepta o corrige
    FE->>BE: Guarda descripción final
```

## Componentes

### Backend

#### Servicio OpenAI (`backend/src/services/openai.service.ts`)

**`transcribeAudio(audioBuffer: Buffer, filename: string): Promise<string>`**
- Usa OpenAI Whisper API (`whisper-1`)
- Acepta audio en formato webm/mp3/wav/ogg/m4a
- Retorna transcripción en texto plano
- Idioma: Español

**`synthesizeDescription(transcription: string, context: 'meal' | 'activity'): Promise<{description: string, questions?: string[]}>`**
- Usa GPT-4o con system prompt de nutricionista especializado en gastronomía ecuatoriana
- Estructura la descripción preservando TODOS los detalles mencionados (NO resume)
- Conocimiento de platos tradicionales ecuatorianos (tigrillo, encebollado, ceviche, locro, etc.)
- Genera preguntas si información es insuficiente
- Retorna descripción estructurada y preguntas opcionales

**`editDescription(description: string, command: string, context: 'meal' | 'activity'): Promise<string>`**
- Usa GPT-4o para interpretar comandos naturales tipo chatbot
- Comandos soportados: "resume", "mejora", "omite [parte]", "agrega [detalle]", etc.
- Preserva información no mencionada en el comando
- Retorna descripción editada según el comando

**`generateNutritionTable(description: string): Promise<NutritionTable>`**
- Usa GPT-4o con conocimiento profundo de gastronomía ecuatoriana
- Desglosa platos tradicionales en ingredientes base
- Estima porciones y calorías por ingrediente
- Identifica macronutrientes (Carbohidrato, Proteína, Grasa, Fibra, Otro)
- Retorna tabla con formato: elemento, porción aproximada, macro, calorías

#### Endpoints

**POST `/api/v1/patients/me/transcribe-audio`**
- Middleware: `authenticate`, `requireRole('PATIENT')`, `audioUpload.single('audio')`
- Recibe archivo de audio (multipart/form-data)
- Valida formato de audio (webm, mp3, wav, ogg, m4a)
- Valida tamaño máximo (10MB)
- Retorna: `{ transcription: string }`

**POST `/api/v1/patients/me/synthesize-description`**
- Middleware: `authenticate`, `requireRole('PATIENT')`
- Body: `{ transcription: string, context: 'meal' | 'activity' }`
- Valida transcripción (máx 2000 caracteres)
- Retorna: `{ description: string, questions?: string[] }`
- **Nota:** El prompt preserva TODOS los detalles sin resumir, con conocimiento de gastronomía ecuatoriana

**POST `/api/v1/patients/me/edit-description`**
- Middleware: `authenticate`, `requireRole('PATIENT')`
- Body: `{ description: string, command: string, context: 'meal' | 'activity' }`
- Valida descripción (máx 2000 caracteres) y comando (máx 500 caracteres)
- Retorna: `{ description: string }`
- **Comandos soportados:** "resume", "mejora", "omite [parte]", "agrega [detalle]", "cambia [parte] por [nueva]", etc.

**GET `/api/v1/patients/:patientId/meal-photos/:photoId/nutrition-table`**
- Middleware: `authenticate`, `requireRole('NUTRITIONIST')`
- Valida que el paciente pertenezca al nutricionista
- Valida que la foto tenga descripción
- Retorna: `{ title: string, items: Array<{element: string, portion: string, macro: string, calories: number}> }`
- **Funcionalidad:** Genera tabla nutricional desglosando platos ecuatorianos en ingredientes con calorías

### Frontend

#### Componente VoiceRecorder (`frontend/components/forms/VoiceRecorder.tsx`)

**Props:**
- `onTranscriptionComplete`: Callback con transcripción, síntesis y preguntas
- `onError`: Callback de errores
- `context`: 'meal' | 'activity'
- `disabled`: Estado deshabilitado

**Funcionalidades:**
- Grabación de audio usando MediaRecorder API
- Indicador visual de grabación (animación)
- Duración de grabación en tiempo real
- Manejo de permisos de micrófono
- Conversión de audio a formato compatible (webm)
- Envío automático a backend para transcripción y síntesis
- Estados: idle, recording, processing, completed, error

#### Componente VoiceResult (`frontend/components/forms/VoiceResult.tsx`)

**Props:**
- `transcription`: Transcripción original
- `synthesized`: Descripción sintetizada por IA
- `questions`: Preguntas opcionales de la IA
- `onAccept`: Callback al aceptar síntesis
- `onEdit`: Callback al editar síntesis
- `onReject`: Callback al rechazar

**Funcionalidades:**
- Muestra transcripción original (collapsible)
- Muestra descripción sintetizada por IA (destacada)
- Muestra preguntas si existen (opcional)
- Botones: "Aceptar", "Editar", "Rechazar"
- Textarea editable si usuario elige editar
- **Nuevo:** Campo de comandos para edición iterativa tipo chatbot
- **Nuevo:** Botón "Mejorar con comando" que permite usar comandos naturales
- **Nuevo:** Comandos soportados: "resume", "mejora", "omite [parte]", "agrega [detalle]", etc.
- **Importante:** Se guarda EXACTAMENTE lo que el usuario aprueba (descripción editada o sintetizada)

## Flujo de Usuario

### Para MealPhoto:

1. Usuario sube foto
2. Usuario hace click en botón de micrófono junto a textarea de descripción
3. Sistema solicita permiso de micrófono (si es primera vez)
4. Usuario graba audio describiendo la comida
5. Usuario detiene grabación
6. Frontend envía audio a backend
7. Backend transcribe con Whisper
8. Backend sintetiza con GPT-4o
9. Frontend muestra:
   - Transcripción original (expandible)
   - Descripción sintetizada (destacada)
   - Preguntas de IA si aplica
10. Usuario puede:
    - Aceptar síntesis → se guarda EXACTAMENTE la descripción aprobada
    - Editar síntesis manualmente → textarea editable con síntesis pre-cargada
    - Usar comandos tipo chatbot → "resume", "mejora", "omite [parte]", "agrega [detalle]"
    - Aplicar múltiples comandos iterativamente hasta quedar satisfecho
    - Rechazar → vuelve a textarea vacío
11. Usuario puede seguir escribiendo manualmente si prefiere
12. **Importante:** Lo que se guarda en BD es EXACTAMENTE lo que el usuario aprueba, no una versión resumida

### Para PhysicalActivity:

1. Usuario hace click en botón de micrófono junto a textarea
2. Mismo flujo que MealPhoto pero con contexto 'activity'
3. Descripción sintetizada se enfoca en detalles de actividad física

## Consideraciones Técnicas

### Manejo de Audio

- **Formato:** WebM (nativo de MediaRecorder) o convertir a MP3 si necesario
- **Tamaño máximo:** 10MB por archivo
- **Duración recomendada:** Hasta 2 minutos de audio
- **Calidad:** MediaRecorder con codec opus o vorbis

### Manejo de Errores

- Permisos de micrófono denegados → Mensaje claro al usuario
- Error de transcripción → Mostrar error, permitir reintentar
- Error de síntesis → Mostrar transcripción cruda como fallback
- Timeout de API → Mostrar mensaje, permitir reintentar

### Seguridad

- Validar formato y tamaño de audio en backend
- Rate limiting en endpoints de transcripción (evitar abuso)
- Sanitizar transcripciones antes de mostrar en UI

## Variables de Entorno

**Backend (`.env`):**
```env
OPENAI_API_KEY=sk-...
```

## Integración

### MealPhotoUpload

El componente `MealPhotoUpload` integra `VoiceRecorder` y `VoiceResult` para cada foto:
- Botón de voz junto a cada textarea de descripción
- Resultados de voz mostrados debajo del textarea
- Descripción actualizada cuando usuario acepta síntesis
- Soporte para edición iterativa con comandos

### Formulario de Actividad Física

El formulario en `/dashboard/registrar-alimentacion` integra `VoiceRecorder` y `VoiceResult`:
- Botón de voz junto al textarea de descripción
- Resultados de voz mostrados debajo del textarea
- Descripción actualizada cuando usuario acepta síntesis
- Soporte para edición iterativa con comandos

### Vista del Nutricionista

En `/dashboard/paciente/[id]` (pestaña "Fotos de comidas"):
- Muestra la descripción aprobada por el usuario (ya guardada en BD)
- Botón "Ver resumen nutricional" por cada foto con descripción
- Tabla nutricional generada por IA que desglosa platos ecuatorianos en ingredientes
- Formato de tabla: Elemento, Porción aproximada, Macro, Calorías
- Ejemplo: Si el usuario dice "comí tigrillo", la tabla muestra: plátano verde cocido, huevos, queso, con cantidades y calorías

#### Componente NutritionTable (`frontend/components/dashboard/NutritionTable.tsx`)

**Props:**
- `title`: Título de la tabla
- `items`: Array de elementos nutricionales con elemento, porción, macro y calorías

**Funcionalidades:**
- Renderiza tabla con formato profesional
- Muestra totales de calorías y macros
- Colores diferenciados por macronutriente

## Testing

- Probar grabación en diferentes navegadores (Chrome, Firefox, Safari)
- Probar con diferentes duraciones de audio
- Probar manejo de errores (permisos, API errors)
- Probar flujo completo de aceptar/rechazar/editar síntesis

