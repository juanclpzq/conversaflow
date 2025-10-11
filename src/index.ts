// src/index.ts
import { config } from "dotenv";
import { resolve } from "path";
import express from "express";

config({ path: resolve(process.cwd(), ".env") });

console.log("🔍 Variables cargadas:");
console.log(
  "   TWILIO_ACCOUNT_SID:",
  process.env.TWILIO_ACCOUNT_SID ? "✅" : "❌"
);
console.log(
  "   TWILIO_AUTH_TOKEN:",
  process.env.TWILIO_AUTH_TOKEN ? "✅" : "❌"
);

const app = express();
const PORT = process.env.PORT || 3000;

// CRÍTICO: Parsear JSON Y form-urlencoded
app.use(express.json());
app.use(express.urlencoded({ extended: false })); // ← Para Twilio

// Health checks
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "ConversaFlow Cafetería",
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/ai/health", async (req, res) => {
  try {
    const { getAIService } = await import("./services/ai/OllamaService.js");
    const aiService = getAIService();
    const health = await aiService.healthCheck();
    res.json(health);
  } catch (error) {
    res.status(500).json({
      connected: false,
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Rutas de WhatsApp
app.use("/api/whatsapp", async (req, res, next) => {
  const { default: whatsappRoutes } = await import("./api/routes/whatsapp.js");
  whatsappRoutes(req, res, next);
});

// Procesar mensajes
app.post("/api/messages/process", async (req, res) => {
  try {
    const { message, customer_id, business_id } = req.body;

    if (!message || !business_id) {
      return res.status(400).json({
        error: "Missing required fields: message, business_id",
      });
    }

    const { getAIService } = await import("./services/ai/OllamaService.js");
    const aiService = getAIService();
    const result = await aiService.processMessage(message, {
      customer_id,
      business_id,
      previous_messages: [],
    });

    res.json(result);
  } catch (error) {
    console.error("Error processing message:", error);
    res.status(500).json({
      error: "Failed to process message",
      details: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 ConversaFlow running on http://localhost:${PORT}`);
  console.log(`📡 Ollama endpoint: http://localhost:11434`);
  console.log(`✅ Health check: http://localhost:${PORT}/health`);
  console.log(`🤖 AI health: http://localhost:${PORT}/api/ai/health`);
  console.log(
    `📱 WhatsApp webhook: http://localhost:${PORT}/api/whatsapp/webhook`
  );
});
