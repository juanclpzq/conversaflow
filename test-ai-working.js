import { OllamaAIService } from './dist/services/ai/OllamaService.js';

async function testAIService() {
  console.log('🔍 Inicializando AI Service...');
  
  try {
    const ai = new OllamaAIService();
    
    // Health check
    console.log('🔍 Verificando conectividad...');
    const health = await ai.healthCheck();
    console.log('Estado:', health);
    
    if (!health.connected) {
      console.error('❌ No se puede conectar a Ollama');
      console.log('Verifica que "ollama serve" esté corriendo');
      return;
    }

    // Test de mensajes típicos de barbería
    const testMessages = [
      { msg: "Hola", context: { business_id: "test", previous_messages: [] } },
      { msg: "Necesito una cita", context: { business_id: "test", previous_messages: ["Hola"] } },
      { msg: "¿Cuánto cuesta un corte?", context: { business_id: "test", previous_messages: [] } },
      { msg: "Para mañana en la tarde", context: { business_id: "test", previous_messages: ["Necesito una cita"] } }
    ];

    for (const test of testMessages) {
      console.log(`\n👤 Cliente: ${test.msg}`);
      
      const result = await ai.processMessage(test.msg, test.context);
      
      console.log(`🤖 Intent: ${result.intent} (confianza: ${result.confidence})`);
      console.log(`💬 Respuesta: ${result.response}`);
      console.log(`🎯 Siguiente acción: ${result.next_action}`);
      
      if (Object.keys(result.entities).length > 0) {
        console.log(`📊 Entidades: ${JSON.stringify(result.entities)}`);
      }
      
      // Pequeña pausa entre tests
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    console.log('\n✅ Todos los tests completados');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Stack:', error.stack);
  }
}

testAIService();
