// src/index.ts
import express from "express";
import { config } from "dotenv";
import { getAIService } from "./services/ai/OllamaService.js";
// Cargar variables de entorno
config();
const app = express();
const PORT = process.env.PORT || 3000;
// Middleware
app.use(express.json());
// Health check endpoint
app.get("/health", (req, res) => {
    res.json({
        status: "ok",
        service: "ConversaFlow Cafetería",
        timestamp: new Date().toISOString(),
    });
});
// AI Service health check
app.get("/api/ai/health", async (req, res) => {
    try {
        const aiService = getAIService();
        const health = await aiService.healthCheck();
        res.json(health);
    }
    catch (error) {
        res.status(500).json({
            connected: false,
            error: error instanceof Error ? error.message : "Unknown error",
        });
    }
});
// Procesar mensaje de WhatsApp
app.post("/api/messages/process", async (req, res) => {
    try {
        const { message, customer_id, business_id } = req.body;
        if (!message || !business_id) {
            return res.status(400).json({
                error: "Missing required fields: message, business_id",
            });
        }
        const aiService = getAIService();
        const result = await aiService.processMessage(message, {
            customer_id,
            business_id,
            previous_messages: [],
        });
        res.json(result);
    }
    catch (error) {
        console.error("Error processing message:", error);
        res.status(500).json({
            error: "Failed to process message",
            details: error instanceof Error ? error.message : "Unknown error",
        });
    }
});
// Iniciar servidor
app.listen(PORT, () => {
    console.log(`🚀 ConversaFlow running on http://localhost:${PORT}`);
    console.log(`📡 Ollama endpoint: http://localhost:11434`);
    console.log(`✅ Health check: http://localhost:${PORT}/health`);
    console.log(`🤖 AI health: http://localhost:${PORT}/api/ai/health`);
});
//# sourceMappingURL=index.js.map