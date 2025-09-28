// src/services/ai/OllamaService.ts
import { Ollama } from "ollama";
import { z } from "zod";

// Esquemas de validación para respuestas AI
const ConversationIntentSchema = z.object({
  intent: z.enum([
    "booking",
    "inquiry",
    "modification",
    "greeting",
    "pricing",
    "hours",
    "unknown",
  ]),
  response: z.string(),
  entities: z.object({
    service: z
      .enum(["corte_regular", "corte_barba", "corte_premium"])
      .optional(),
    date_preference: z.string().optional(),
    time_preference: z.string().optional(),
    urgency: z.enum(["low", "medium", "high"]).optional(),
  }),
  confidence: z.number().min(0).max(1),
  next_action: z.enum([
    "continue_conversation",
    "start_booking",
    "provide_info",
    "escalate",
  ]),
  requires_human: z.boolean(),
});

export type ConversationIntent = z.infer<typeof ConversationIntentSchema>;

interface ConversationContext {
  customer_id?: string;
  business_id: string;
  previous_messages: string[];
  current_step?: string;
  booking_data?: {
    service?: string;
    date?: string;
    time?: string;
  };
}

export class OllamaAIService {
  private ollama: Ollama;
  private modelName = "barberia-assistant";

  constructor() {
    this.ollama = new Ollama({
      host: "http://localhost:11434",
    });
  }

  async processMessage(
    message: string,
    context: ConversationContext
  ): Promise<ConversationIntent> {
    const prompt = this.buildIntelligentPrompt(message, context);

    try {
      const response = await this.ollama.chat({
        model: this.modelName,
        messages: [{ role: "user", content: prompt }],
        stream: false,
        options: {
          temperature: 0.3, // Respuestas más consistentes
          top_p: 0.9,
          num_predict: 256, // Respuestas concisas
        },
      });

      return this.parseAndValidateResponse(response.message.content);
    } catch (error) {
      console.error("Ollama AI Error:", error);
      return this.getFallbackResponse(message);
    }
  }

  private buildIntelligentPrompt(
    message: string,
    context: ConversationContext
  ): string {
    let prompt = `CONTEXTO DE BARBERÍA MEXICANA:
Servicios: Corte regular ($25, 30min), Corte+barba ($35, 45min), Corte premium ($40, 45min)
Horarios: Lun-Vie 9-19h, Sáb 8-18h, Dom cerrado
Personalidad: Amigable, profesional, mexicano

CONVERSACIÓN ACTUAL:`;

    // Agregar contexto de mensajes previos
    if (context.previous_messages.length > 0) {
      prompt += `\nMensajes anteriores: ${context.previous_messages
        .slice(-3)
        .join(" → ")}`;
    }

    // Agregar datos de reserva si existen
    if (context.booking_data) {
      prompt += `\nDatos de reserva: ${JSON.stringify(context.booking_data)}`;
    }

    prompt += `\n\nMensaje del cliente: "${message}"

INSTRUCCIONES:
1. Analiza el intent del cliente
2. Responde de manera natural en español mexicano
3. Si es para reserva, pregunta datos faltantes paso a paso
4. Mantén respuestas cortas y amigables

RESPONDE EN FORMATO JSON:
{
  "intent": "booking|inquiry|modification|greeting|pricing|hours|unknown",
  "response": "tu respuesta natural en español",
  "entities": {
    "service": "corte_regular|corte_barba|corte_premium" o null,
    "date_preference": "fecha mencionada" o null,
    "time_preference": "hora mencionada" o null,
    "urgency": "low|medium|high"
  },
  "confidence": 0.85,
  "next_action": "continue_conversation|start_booking|provide_info|escalate",
  "requires_human": false
}`;

    return prompt;
  }

  private parseAndValidateResponse(response: string): ConversationIntent {
    try {
      // Extraer JSON de la respuesta
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error("No JSON found in response");
      }

      const parsed = JSON.parse(jsonMatch[0]);

      // Validar con Zod
      return ConversationIntentSchema.parse(parsed);
    } catch (error) {
      console.error("Error parsing AI response:", error);
      console.error("Raw response:", response);

      // Fallback inteligente basado en palabras clave
      return this.createIntelligentFallback(response);
    }
  }

  private createIntelligentFallback(response: string): ConversationIntent {
    // Análisis básico de palabras clave para fallback
    const lowerResponse = response.toLowerCase();

    let intent: ConversationIntent["intent"] = "unknown";
    let next_action: ConversationIntent["next_action"] =
      "continue_conversation";

    if (
      lowerResponse.includes("cita") ||
      lowerResponse.includes("reserva") ||
      lowerResponse.includes("agendar")
    ) {
      intent = "booking";
      next_action = "start_booking";
    } else if (
      lowerResponse.includes("precio") ||
      lowerResponse.includes("costo") ||
      lowerResponse.includes("cuánto")
    ) {
      intent = "pricing";
      next_action = "provide_info";
    } else if (
      lowerResponse.includes("horario") ||
      lowerResponse.includes("hora") ||
      lowerResponse.includes("abierto")
    ) {
      intent = "hours";
      next_action = "provide_info";
    } else if (
      lowerResponse.includes("hola") ||
      lowerResponse.includes("buenos") ||
      lowerResponse.includes("buenas")
    ) {
      intent = "greeting";
    }

    return {
      intent,
      response: response.trim() || "¡Hola! ¿En qué puedo ayudarte hoy?",
      entities: {},
      confidence: 0.6, // Baja confianza para fallback
      next_action,
      requires_human: false,
    };
  }

  private getFallbackResponse(message: string): ConversationIntent {
    return {
      intent: "unknown",
      response:
        "Disculpa, no te entendí bien. ¿Podrías decirme si necesitas agendar una cita, conocer precios, o tienes alguna otra pregunta?",
      entities: {},
      confidence: 0.3,
      next_action: "continue_conversation",
      requires_human: false,
    };
  }

  // Test de conectividad
  async healthCheck(): Promise<{
    connected: boolean;
    model_available: boolean;
    error?: string;
  }> {
    try {
      const response = await this.ollama.chat({
        model: this.modelName,
        messages: [
          { role: "user", content: 'Responde "OK" si funciona correctamente' },
        ],
        stream: false,
      });

      return {
        connected: true,
        model_available: response.message.content.includes("OK"),
      };
    } catch (error) {
      return {
        connected: false,
        model_available: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  // Método para entrenar/mejorar respuestas basado en feedback
  async recordFeedback(
    original_message: string,
    ai_response: ConversationIntent,
    human_correction?: string,
    success: boolean = true
  ): Promise<void> {
    // En una implementación completa, esto se guardaría para mejorar el modelo
    console.log("Feedback recorded:", {
      message: original_message,
      ai_intent: ai_response.intent,
      success,
      correction: human_correction,
    });
  }
}

// Factory para crear instancia singleton
let aiServiceInstance: OllamaAIService | null = null;

export function getAIService(): OllamaAIService {
  if (!aiServiceInstance) {
    aiServiceInstance = new OllamaAIService();
  }
  return aiServiceInstance;
}
