// src/api/routes/whatsapp.ts
import express from "express";

const router = express.Router();

router.use(express.urlencoded({ extended: false }));

router.post("/webhook", async (req, res) => {
  try {
    const from = req.body.From; // whatsapp:+5216671518408
    const messageText = req.body.Body; // que venden

    console.log(`📩 Mensaje de ${from}: ${messageText}`);

    if (!from || !messageText) {
      return res.sendStatus(400);
    }

    // Responde rápido a Twilio
    res.sendStatus(200);

    // Importación dinámica
    const { TwilioWhatsAppService } = await import(
      "../../services/whatsapp/TwilioService.js"
    );
    const { getAIService } = await import("../../services/ai/OllamaService.js");

    const twilioService = new TwilioWhatsAppService();
    const aiService = getAIService();

    // Procesar con IA
    const aiResponse = await aiService.processMessage(messageText, {
      customer_id: from,
      business_id: "cafeteria-001",
      previous_messages: [],
    });

    console.log(`🤖 Intent: ${aiResponse.intent}`);
    console.log(`💬 Respuesta: ${aiResponse.response}`);

    // Enviar respuesta por WhatsApp
    await twilioService.sendMessage(from, aiResponse.response);
  } catch (error) {
    console.error("❌ Error procesando webhook:", error);
  }
});

export default router;
