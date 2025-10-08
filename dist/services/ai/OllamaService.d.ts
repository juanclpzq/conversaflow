import { z } from "zod";
declare const ConversationIntentSchema: z.ZodObject<{
    intent: z.ZodEnum<{
        reserva_mesa: "reserva_mesa";
        orden_llevar: "orden_llevar";
        delivery: "delivery";
        consulta_menu: "consulta_menu";
        modificar_reserva: "modificar_reserva";
        saludo: "saludo";
        precios: "precios";
        horarios: "horarios";
        desconocido: "desconocido";
    }>;
    response: z.ZodString;
    entities: z.ZodObject<{
        service: z.ZodOptional<z.ZodEnum<{
            reserva_mesa: "reserva_mesa";
            orden_llevar: "orden_llevar";
            delivery: "delivery";
            menu_consulta: "menu_consulta";
        }>>;
        personas: z.ZodOptional<z.ZodNumber>;
        items_menu: z.ZodOptional<z.ZodArray<z.ZodString>>;
        date_preference: z.ZodOptional<z.ZodString>;
        time_preference: z.ZodOptional<z.ZodString>;
        urgency: z.ZodOptional<z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>>;
    }, z.core.$strip>;
    confidence: z.ZodNumber;
    next_action: z.ZodEnum<{
        continue_conversation: "continue_conversation";
        start_booking: "start_booking";
        provide_info: "provide_info";
        escalate: "escalate";
    }>;
    requires_human: z.ZodBoolean;
}, z.core.$strip>;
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
        personas?: number;
        items?: string[];
    };
}
export declare class OllamaAIService {
    private ollama;
    private modelName;
    constructor();
    processMessage(message: string, context: ConversationContext): Promise<ConversationIntent>;
    private buildIntelligentPrompt;
    private parseAndValidateResponse;
    private createIntelligentFallback;
    private getFallbackResponse;
    healthCheck(): Promise<{
        connected: boolean;
        model_available: boolean;
        error?: string;
    }>;
    recordFeedback(original_message: string, ai_response: ConversationIntent, human_correction?: string, success?: boolean): Promise<void>;
}
export declare function getAIService(): OllamaAIService;
export {};
//# sourceMappingURL=OllamaService.d.ts.map