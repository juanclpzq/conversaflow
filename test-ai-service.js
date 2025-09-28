const { OllamaAIService } = require("./src/services/ai/OllamaService.js");

async function testAIService() {
  const ai = new OllamaAIService();

  // Health check
  console.log("🔍 Verificando conectividad...");
  const health = await ai.healthCheck();
  console.log("Estado:", health);

  if (!health.connected) {
    console.error("❌ No se puede conectar a Ollama");
    return;
  }

  // Test de mensajes
  const testMessages = [
    { msg: "Hola", context: { business_id: "test", previous_messages: [] } },
    {
      msg: "Necesito una cita",
      context: { business_id: "test", previous_messages: ["Hola"] },
    },
    {
      msg: "¿Cuánto cuesta un corte?",
      context: { business_id: "test", previous_messages: [] },
    },
    {
      msg: "Para mañana en la tarde",
      context: {
        business_id: "test",
        previous_messages: ["Necesito una cita"],
        booking_data: { service: "corte_regular" },
      },
    },
  ];

  for (const test of testMessages) {
    console.log(`\n👤 Cliente: ${test.msg}`);

    const result = await ai.processMessage(test.msg, test.context);

    console.log(
      `🤖 Intent: ${result.intent} (confianza: ${result.confidence})`
    );
    console.log(`💬 Respuesta: ${result.response}`);
    console.log(`🎯 Siguiente acción: ${result.next_action}`);

    if (Object.keys(result.entities).length > 0) {
      console.log(`📊 Entidades: ${JSON.stringify(result.entities)}`);
    }
  }
}

testAIService().catch(console.error);
