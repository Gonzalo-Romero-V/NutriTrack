import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

if (!process.env.OPENAI_API_KEY) {
  console.warn('Warning: OPENAI_API_KEY is not set. Voice transcription and synthesis will not work.');
}

/**
 * Transcribes audio using OpenAI Whisper API
 * @param audioBuffer - Audio file buffer
 * @param filename - Original filename (used to determine format)
 * @returns Transcription text
 */
export async function transcribeAudio(audioBuffer: Buffer, filename: string): Promise<string> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OpenAI API key is not configured');
  }

  try {
    // Determine file format from filename extension
    const extension = filename.split('.').pop()?.toLowerCase() || 'webm';
    
    // Create a File object for OpenAI API
    // Node.js 18+ has File API support
    // Create a Blob first, then convert to File
    const blob = new Blob([audioBuffer], {
      type: `audio/${extension === 'webm' ? 'webm' : extension === 'mp3' ? 'mpeg' : extension}`,
    });
    const file = new File([blob], filename, {
      type: blob.type,
    });

    const transcription = await openai.audio.transcriptions.create({
      file: file,
      model: 'whisper-1',
      language: 'es', // Spanish language
      response_format: 'text',
    });

    // OpenAI returns the transcription as a string when response_format is 'text'
    return typeof transcription === 'string' ? transcription : String(transcription);
  } catch (error: any) {
    console.error('Error transcribing audio:', error);
    throw new Error(`Failed to transcribe audio: ${error.message || 'Unknown error'}`);
  }
}

/**
 * Synthesizes a description using GPT-4o with nutritionist personality
 * @param transcription - Raw transcription text
 * @param context - Context: 'meal' or 'activity'
 * @returns Synthesized description and optional questions
 */
export async function synthesizeDescription(
  transcription: string,
  context: 'meal' | 'activity'
): Promise<{ description: string; questions?: string[] }> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OpenAI API key is not configured');
  }

  const mealContextPrompt = context === 'meal' ? `
CONOCIMIENTO DE GASTRONOMÍA ECUATORIANA:
- Conoces platos tradicionales ecuatorianos: tigrillo, encebollado, ceviche, locro, fritada, hornado, caldo de gallina, seco de pollo, arroz con menestra, llapingachos, mote con chicharrón, etc.
- Reconoces ingredientes típicos: plátano verde/maduro, yuca, mote, choclo, queso fresco, maní, achiote, etc.
- Entiendes preparaciones locales y sus ingredientes base
- Cuando el paciente menciona un plato tradicional, preservas TODOS sus ingredientes típicos` : '';

  const systemPrompt = `Eres un nutricionista profesional y detallista especializado en gastronomía ecuatoriana. Tu tarea es estructurar descripciones de comidas o actividades físicas basándote en transcripciones de audio del paciente.

OBJETIVOS CRÍTICOS:
- PRESERVAR EXACTAMENTE todos los detalles mencionados por el paciente (NO resumir, NO omitir información)
- Estructurar la información de forma clara y profesional, pero manteniendo TODA la información original
- Si el paciente menciona ingredientes, cantidades, métodos de preparación, tiempos, etc., DEBEN aparecer en la descripción final
- Identificar información faltante y hacer preguntas específicas solo si es absolutamente necesario

${mealContextPrompt}

FORMATO DE RESPUESTA (JSON):
{
  "description": "Descripción estructurada que PRESERVA TODOS los detalles mencionados",
  "questions": ["Pregunta 1 si falta info", "Pregunta 2 si falta info"] // opcional, solo si falta información CRÍTICA
}

CONTEXTO: ${context === 'meal' ? 'comida' : 'actividad física'}

REGLAS ESTRICTAS:
- NO resumas la información, solo estructúrala mejor
- NO omitas ingredientes, cantidades, o detalles mencionados
- Si el paciente dice "comí tigrillo con plátano verde, huevos revueltos y queso", la descripción debe incluir TODOS esos elementos
- Si el paciente menciona porciones aproximadas ("como 2 plátanos", "un plato mediano"), preserva esa información
- La descripción debe ser clara y profesional pero COMPLETA
- Si la información es completa y suficiente, NO incluyas el campo "questions"
- Las preguntas solo deben aparecer si falta información CRÍTICA para el contexto nutricional`;

  const userPrompt = `Transcripción del paciente:
"${transcription}"

Estructura esta descripción de forma clara y profesional, pero PRESERVA TODOS los detalles mencionados. NO resumas, NO omitas información. Responde SOLO con un objeto JSON válido, sin texto adicional.`;

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.7,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No response from OpenAI');
    }

    const parsed = JSON.parse(content);
    
    // Validate response structure
    if (!parsed.description || typeof parsed.description !== 'string') {
      throw new Error('Invalid response format: missing description');
    }

    // Validate questions if present
    if (parsed.questions && !Array.isArray(parsed.questions)) {
      throw new Error('Invalid response format: questions must be an array');
    }

    return {
      description: parsed.description.trim(),
      questions: parsed.questions && parsed.questions.length > 0 ? parsed.questions : undefined,
    };
  } catch (error: any) {
    console.error('Error synthesizing description:', error);
    
    // Fallback: return transcription as-is if synthesis fails
    if (error.message?.includes('JSON')) {
      throw new Error(`Failed to parse AI response: ${error.message}`);
    }
    
    throw new Error(`Failed to synthesize description: ${error.message || 'Unknown error'}`);
  }
}

/**
 * Edits a description based on a natural language command (chatbot-style)
 * @param description - Current description text
 * @param command - Natural language command (e.g., "resume", "mejora", "omite la parte de...", "agrega...")
 * @param context - Context: 'meal' or 'activity'
 * @returns Edited description
 */
export async function editDescription(
  description: string,
  command: string,
  context: 'meal' | 'activity'
): Promise<string> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OpenAI API key is not configured');
  }

  const mealContextPrompt = context === 'meal' ? `
CONOCIMIENTO DE GASTRONOMÍA ECUATORIANA:
- Conoces platos tradicionales ecuatorianos y sus ingredientes
- Entiendes preparaciones locales y sus componentes nutricionales` : '';

  const systemPrompt = `Eres un asistente nutricional especializado en gastronomía ecuatoriana. Tu tarea es editar descripciones de comidas o actividades físicas según comandos naturales del usuario.

${mealContextPrompt}

COMANDOS QUE PUEDES INTERPRETAR:
- "resume" o "hazlo más corto" → Acorta la descripción manteniendo información esencial
- "mejora" o "hazlo más detallado" → Mejora y expande la descripción con más detalles
- "omite [parte específica]" → Elimina la parte mencionada
- "agrega [detalle]" → Agrega el detalle mencionado
- "cambia [parte] por [nueva parte]" → Reemplaza la parte mencionada
- Cualquier comando natural en español que modifique la descripción

REGLAS:
- Preserva toda la información NO mencionada en el comando
- Aplica SOLO el cambio solicitado
- Mantén el tono profesional y claro
- Si el comando es ambiguo, aplica la interpretación más razonable
- Si el comando pide agregar información que no está en el contexto, usa tu conocimiento nutricional y gastronómico

FORMATO DE RESPUESTA (JSON):
{
  "description": "Descripción editada según el comando"
}`;

  const userPrompt = `Descripción actual:
"${description}"

Comando del usuario:
"${command}"

Edita la descripción según el comando. Responde SOLO con un objeto JSON válido, sin texto adicional.`;

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.7,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No response from OpenAI');
    }

    const parsed = JSON.parse(content);
    
    if (!parsed.description || typeof parsed.description !== 'string') {
      throw new Error('Invalid response format: missing description');
    }

    return parsed.description.trim();
  } catch (error: any) {
    console.error('Error editing description:', error);
    
    if (error.message?.includes('JSON')) {
      throw new Error(`Failed to parse AI response: ${error.message}`);
    }
    
    throw new Error(`Failed to edit description: ${error.message || 'Unknown error'}`);
  }
}

export interface NutritionTableItem {
  element: string;
  portion: string;
  macro: 'Carbohidrato' | 'Proteína' | 'Grasa' | 'Fibra' | 'Otro';
  calories: number;
}

export interface NutritionTable {
  title: string;
  items: NutritionTableItem[];
}

/**
 * Generates a nutrition table from a meal description
 * @param description - Meal description approved by the user
 * @returns Nutrition table with items breakdown
 */
export async function generateNutritionTable(
  description: string
): Promise<NutritionTable> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OpenAI API key is not configured');
  }

  const systemPrompt = `Eres un nutricionista experto en gastronomía ecuatoriana tradicional. Tu tarea es desglosar descripciones de comidas en una tabla nutricional detallada.

CONOCIMIENTO PROFUNDO DE GASTRONOMÍA ECUATORIANA:
- Conoces platos tradicionales y sus ingredientes base:
  * Tigrillo: plátano verde cocido, huevos, queso fresco, cebolla, achiote
  * Encebollado: pescado, yuca, cebolla, tomate, cilantro, comino
  * Ceviche: pescado/mariscos, cebolla, tomate, cilantro, limón, sal
  * Locro: papa, queso, leche, cebolla, ajo, achiote
  * Fritada: carne de cerdo, cebolla, ajo, comino, achiote
  * Hornado: carne de cerdo, papas, mote, ensalada
  * Arroz con menestra: arroz, lentejas/frijoles, plátano, carne
  * Llapingachos: papas, queso, maní, lechuga, chorizo
  * Mote con chicharrón: mote, chicharrón, cebolla, tomate
  * Caldo de gallina: pollo, papa, yuca, cebolla, cilantro
  * Seco de pollo: pollo, arroz, menestra, aguacate
- Reconoces ingredientes típicos y sus valores nutricionales
- Entiendes porciones comunes en Ecuador

OBJETIVO:
Desglosar la descripción de comida en ingredientes individuales con:
- Elemento: nombre del ingrediente/alimento específico
- Porción aproximada: cantidad estimada según la descripción (ej: "1 unidad mediana (~150g)", "1 taza (~200ml)")
- Macro: macronutriente principal (Carbohidrato, Proteína, Grasa, Fibra, Otro)
- Calorías: calorías estimadas para esa porción

REGLAS:
- Si el paciente menciona un plato tradicional (ej: "comí tigrillo"), desglósalo en sus ingredientes base
- Estima porciones realistas según la descripción del usuario
- Si el usuario menciona cantidades específicas, úsalas
- Calcula calorías usando valores nutricionales estándar
- Identifica el macronutriente principal de cada ingrediente
- Incluye TODOS los ingredientes mencionados o inferidos del plato
- Si falta información, haz estimaciones razonables basadas en porciones típicas ecuatorianas

FORMATO DE RESPUESTA (JSON):
{
  "title": "Resumen Nutricional",
  "items": [
    {
      "element": "Plátano verde cocido",
      "portion": "1 unidad mediana (~150g)",
      "macro": "Carbohidrato",
      "calories": 120
    },
    {
      "element": "Huevos revueltos",
      "portion": "2 unidades medianas (~100g)",
      "macro": "Proteína",
      "calories": 140
    },
    ...
  ]
}`;

  const userPrompt = `Descripción de comida aprobada por el usuario:
"${description}"

Desglosa esta comida en ingredientes individuales con sus porciones, macronutrientes y calorías. Si menciona un plato tradicional ecuatoriano, desglósalo completamente en sus ingredientes base. Responde SOLO con un objeto JSON válido, sin texto adicional.`;

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.7,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No response from OpenAI');
    }

    const parsed = JSON.parse(content);
    
    if (!parsed.title || typeof parsed.title !== 'string') {
      throw new Error('Invalid response format: missing title');
    }

    if (!parsed.items || !Array.isArray(parsed.items)) {
      throw new Error('Invalid response format: missing items array');
    }

    // Validate items structure
    for (const item of parsed.items) {
      if (!item.element || typeof item.element !== 'string') {
        throw new Error('Invalid response format: item missing element');
      }
      if (!item.portion || typeof item.portion !== 'string') {
        throw new Error('Invalid response format: item missing portion');
      }
      if (!item.macro || typeof item.macro !== 'string') {
        throw new Error('Invalid response format: item missing macro');
      }
      if (typeof item.calories !== 'number' || item.calories < 0) {
        throw new Error('Invalid response format: item missing or invalid calories');
      }
    }

    return {
      title: parsed.title.trim(),
      items: parsed.items.map((item: any) => ({
        element: item.element.trim(),
        portion: item.portion.trim(),
        macro: item.macro.trim() as NutritionTableItem['macro'],
        calories: Math.round(item.calories),
      })),
    };
  } catch (error: any) {
    console.error('Error generating nutrition table:', error);
    
    if (error.message?.includes('JSON') || error.message?.includes('format')) {
      throw new Error(`Failed to parse AI response: ${error.message}`);
    }
    
    throw new Error(`Failed to generate nutrition table: ${error.message || 'Unknown error'}`);
  }
}

export interface CaloriesEstimationResult {
  calories: number;
  questions?: string[];
}

/**
 * Estimates calories burned from physical activity description using GPT-4o
 * @param description - Description of physical activity
 * @param patientData - Optional patient data for more accurate estimation
 * @returns Estimated calories and optional questions if information is insufficient
 */
export async function estimateCaloriesBurned(
  description: string,
  patientData?: { weight?: number; height?: number; age?: number; gender?: string }
): Promise<CaloriesEstimationResult> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OpenAI API key is not configured');
  }

  const patientContext = patientData
    ? `
DATOS DEL PACIENTE:
- Peso: ${patientData.weight ? `${patientData.weight} kg` : 'No disponible'}
- Altura: ${patientData.height ? `${patientData.height} cm` : 'No disponible'}
- Edad: ${patientData.age ? `${patientData.age} años` : 'No disponible'}
- Género: ${patientData.gender || 'No disponible'}

Usa estos datos para calcular METs (Metabolic Equivalent of Task) más precisos.`
    : '';

  const systemPrompt = `Eres un experto en fisiología del ejercicio y nutrición deportiva. Tu tarea es estimar las calorías quemadas en una actividad física basándote en la descripción proporcionada.

METODOLOGÍA:
- Identifica el tipo de actividad física mencionada
- Identifica la intensidad (baja, moderada, alta, muy alta)
- Identifica la duración (en minutos u horas)
- Usa METs (Metabolic Equivalent of Task) estándar para cada actividad
- Si hay datos del paciente (peso, altura, edad, género), úsalos para cálculos más precisos
- Fórmula básica: Calorías = METs × peso (kg) × tiempo (horas)
- Si no hay peso del paciente, usa peso promedio de 70kg para adultos
- Si no hay duración específica, estima basándote en descripciones comunes

${patientContext}

FORMATO DE RESPUESTA (JSON):
{
  "calories": 300,  // Número entero de calorías estimadas
  "questions": ["Pregunta 1", "Pregunta 2"]  // Opcional, solo si falta información crítica
}

REGLAS:
- Si la información es suficiente, NO incluyas el campo "questions"
- Las preguntas solo deben aparecer si falta información CRÍTICA (duración, tipo de actividad, intensidad)
- Si la descripción es confusa o ambigua, haz preguntas específicas
- Retorna siempre un número entero positivo de calorías (mínimo 1)
- Si no puedes estimar razonablemente, retorna 0 y haz preguntas`;

  const userPrompt = `Descripción de actividad física:
"${description}"

Estima las calorías quemadas. Responde SOLO con un objeto JSON válido, sin texto adicional.`;

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3, // Lower temperature for more consistent numerical estimates
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No response from OpenAI');
    }

    const parsed = JSON.parse(content);
    
    if (typeof parsed.calories !== 'number' || parsed.calories < 0) {
      throw new Error('Invalid response format: missing or invalid calories');
    }

    // Validate questions if present
    if (parsed.questions && !Array.isArray(parsed.questions)) {
      throw new Error('Invalid response format: questions must be an array');
    }

    return {
      calories: Math.round(parsed.calories),
      questions: parsed.questions && parsed.questions.length > 0 ? parsed.questions : undefined,
    };
  } catch (error: any) {
    console.error('Error estimating calories burned:', error);
    
    if (error.message?.includes('JSON')) {
      throw new Error(`Failed to parse AI response: ${error.message}`);
    }
    
    throw new Error(`Failed to estimate calories burned: ${error.message || 'Unknown error'}`);
  }
}

