"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OllamaAIService = void 0;
exports.getAIService = getAIService;
// src/services/ai/OllamaService.ts
const ollama_1 = require("ollama");
const zod_1 = require("zod");
// Esquemas de validación para respuestas AI
const ConversationIntentSchema = zod_1.z.object({
    intent: zod_1.z.enum([
        "booking",
        "inquiry",
        "modification",
        "greeting",
        "pricing",
        "hours",
        "unknown",
    ]),
    response: zod_1.z.string(),
    entities: zod_1.z.object({
        service: zod_1.z
            .enum(["corte_regular", "corte_barba", "corte_premium"])
            .optional(),
        date_preference: zod_1.z.string().optional(),
        time_preference: zod_1.z.string().optional(),
        urgency: zod_1.z.enum(["low", "medium", "high"]).optional(),
    }),
    confidence: zod_1.z.number().min(0).max(1),
    next_action: zod_1.z.enum([
        "continue_conversation",
        "start_booking",
        "provide_info",
        "escalate",
    ]),
    requires_human: zod_1.z.boolean(),
});
class OllamaAIService {
    ollama;
    modelName = "barberia-assistant";
    constructor() {
        this.ollama = new ollama_1.Ollama({
            host: "http://localhost:11434",
        });
    }
    async processMessage(message, context) {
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
        }
        catch (error) {
            console.error("Ollama AI Error:", error);
            return this.getFallbackResponse(message);
        }
    }
    buildIntelligentPrompt(message, context) {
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
    parseAndValidateResponse(response) {
        try {
            // Extraer JSON de la respuesta
            const jsonMatch = response.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error("No JSON found in response");
            }
            const parsed = JSON.parse(jsonMatch[0]);
            // Validar con Zod
            return ConversationIntentSchema.parse(parsed);
        }
        catch (error) {
            console.error("Error parsing AI response:", error);
            console.error("Raw response:", response);
            // Fallback inteligente basado en palabras clave
            return this.createIntelligentFallback(response);
        }
    }
    createIntelligentFallback(response) {
        // Análisis básico de palabras clave para fallback
        const lowerResponse = response.toLowerCase();
        let intent = "unknown";
        let next_action = "continue_conversation";
        if (lowerResponse.includes("cita") ||
            lowerResponse.includes("reserva") ||
            lowerResponse.includes("agendar")) {
            intent = "booking";
            next_action = "start_booking";
        }
        else if (lowerResponse.includes("precio") ||
            lowerResponse.includes("costo") ||
            lowerResponse.includes("cuánto")) {
            intent = "pricing";
            next_action = "provide_info";
        }
        else if (lowerResponse.includes("horario") ||
            lowerResponse.includes("hora") ||
            lowerResponse.includes("abierto")) {
            intent = "hours";
            next_action = "provide_info";
        }
        else if (lowerResponse.includes("hola") ||
            lowerResponse.includes("buenos") ||
            lowerResponse.includes("buenas")) {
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
    getFallbackResponse(message) {
        return {
            intent: "unknown",
            response: "Disculpa, no te entendí bien. ¿Podrías decirme si necesitas agendar una cita, conocer precios, o tienes alguna otra pregunta?",
            entities: {},
            confidence: 0.3,
            next_action: "continue_conversation",
            requires_human: false,
        };
    }
    // Test de conectividad
    async healthCheck() {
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
        }
        catch (error) {
            return {
                connected: false,
                model_available: false,
                error: error.message,
            };
        }
    }
    // Método para entrenar/mejorar respuestas basado en feedback
    async recordFeedback(original_message, ai_response, human_correction, success = true) {
        // En una implementación completa, esto se guardaría para mejorar el modelo
        console.log("Feedback recorded:", {
            message: original_message,
            ai_intent: ai_response.intent,
            success,
            correction: human_correction,
        });
    }
}
exports.OllamaAIService = OllamaAIService;
// Factory para crear instancia singleton
let aiServiceInstance = null;
function getAIService() {
    if (!aiServiceInstance) {
        aiServiceInstance = new OllamaAIService();
    }
    return aiServiceInstance;
}
//# sourceMappingURL=OllamaService.js.map