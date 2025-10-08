// src/services/ai/OllamaService.ts
import { Ollama } from "ollama";
import { z } from "zod";
// Esquemas de validación para respuestas AI
const ConversationIntentSchema = z.object({
    intent: z.enum([
        "reserva_mesa",
        "orden_llevar",
        "delivery",
        "consulta_menu",
        "modificar_reserva",
        "saludo",
        "precios",
        "horarios",
        "desconocido",
    ]),
    response: z.string(),
    entities: z.object({
        service: z
            .enum(["reserva_mesa", "orden_llevar", "delivery", "menu_consulta"])
            .optional(),
        personas: z.number().optional(),
        items_menu: z.array(z.string()).optional(),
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
export class OllamaAIService {
    constructor() {
        this.modelName = "llama3.1:8b";
        this.ollama = new Ollama({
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
        let prompt = `CONTEXTO DE CAFETERÍA:
Servicios: 
- Reserva de mesa (2-8 personas)
- Orden para llevar
- Delivery
- Consulta de menú

Productos destacados:
- Café especialidad ($45-$85)
- Desayunos ($90-$150)
- Comidas ($120-$220)
- Postres ($60-$95)
- Bebidas especiales ($55-$95)

Horarios: Lun-Dom 7am-10pm
Personalidad: Amigable, relajado, servicial

CONVERSACIÓN ACTUAL:`;
        // Agregar contexto de mensajes previos
        if (context.previous_messages.length > 0) {
            prompt += `\nMensajes anteriores: ${context.previous_messages
                .slice(-3)
                .join(" → ")}`;
        }
        // Agregar datos de reserva/orden si existen
        if (context.booking_data) {
            prompt += `\nDatos actuales: ${JSON.stringify(context.booking_data)}`;
        }
        prompt += `\n\nMensaje del cliente: "${message}"

INSTRUCCIONES:
1. Analiza el intent del cliente (reserva mesa, orden, consulta menú)
2. Responde de manera natural y amigable en español
3. Si es reserva de mesa, pregunta: personas, fecha, hora
4. Si es orden/delivery, confirma items del menú
5. Mantén respuestas cortas y cálidas (máximo 2 frases)

RESPONDE EN FORMATO JSON:
{
  "intent": "reserva_mesa|orden_llevar|delivery|consulta_menu|modificar_reserva|saludo|precios|horarios|desconocido",
  "response": "tu respuesta natural en español",
  "entities": {
    "service": "reserva_mesa|orden_llevar|delivery|menu_consulta" o null,
    "personas": número de personas o null,
    "items_menu": ["café americano", "croissant"] o null,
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
        let intent = "desconocido";
        let next_action = "continue_conversation";
        if (lowerResponse.includes("mesa") ||
            lowerResponse.includes("reserva") ||
            lowerResponse.includes("reservar")) {
            intent = "reserva_mesa";
            next_action = "start_booking";
        }
        else if (lowerResponse.includes("llevar") ||
            lowerResponse.includes("para llevar") ||
            lowerResponse.includes("take away")) {
            intent = "orden_llevar";
            next_action = "start_booking";
        }
        else if (lowerResponse.includes("delivery") ||
            lowerResponse.includes("domicilio") ||
            lowerResponse.includes("entregar") ||
            lowerResponse.includes("envío")) {
            intent = "delivery";
            next_action = "start_booking";
        }
        else if (lowerResponse.includes("menú") ||
            lowerResponse.includes("menu") ||
            lowerResponse.includes("qué tienen") ||
            lowerResponse.includes("que tienen") ||
            lowerResponse.includes("opciones")) {
            intent = "consulta_menu";
            next_action = "provide_info";
        }
        else if (lowerResponse.includes("precio") ||
            lowerResponse.includes("costo") ||
            lowerResponse.includes("cuánto") ||
            lowerResponse.includes("cuanto") ||
            lowerResponse.includes("vale")) {
            intent = "precios";
            next_action = "provide_info";
        }
        else if (lowerResponse.includes("horario") ||
            lowerResponse.includes("hora") ||
            lowerResponse.includes("abierto") ||
            lowerResponse.includes("abren") ||
            lowerResponse.includes("cierran")) {
            intent = "horarios";
            next_action = "provide_info";
        }
        else if (lowerResponse.includes("hola") ||
            lowerResponse.includes("buenos") ||
            lowerResponse.includes("buenas") ||
            lowerResponse.includes("saludos")) {
            intent = "saludo";
        }
        else if (lowerResponse.includes("cambiar") ||
            lowerResponse.includes("modificar") ||
            lowerResponse.includes("cancelar") ||
            lowerResponse.includes("mover")) {
            intent = "modificar_reserva";
            next_action = "start_booking";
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
            intent: "desconocido",
            response: "Disculpa, no te entendí bien. ¿Quieres reservar una mesa, hacer un pedido para llevar, o consultar nuestro menú?",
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
                error: error instanceof Error ? error.message : String(error),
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
            timestamp: new Date().toISOString(),
        });
    }
}
// Factory para crear instancia singleton
let aiServiceInstance = null;
export function getAIService() {
    if (!aiServiceInstance) {
        aiServiceInstance = new OllamaAIService();
    }
    return aiServiceInstance;
}
//# sourceMappingURL=OllamaService.js.map