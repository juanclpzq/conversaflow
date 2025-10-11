// src/services/whatsapp/TwilioService.ts
import twilio from "twilio";

export class TwilioWhatsAppService {
  private client: twilio.Twilio;
  private fromNumber: string;

  constructor() {
    const accountSid = process.env.TWILIO_ACCOUNT_SID!;
    const authToken = process.env.TWILIO_AUTH_TOKEN!;
    this.fromNumber = process.env.TWILIO_WHATSAPP_NUMBER!;

    this.client = twilio(accountSid, authToken);

    console.log("🔧 Twilio Service initialized:");
    console.log(
      "   From Number:",
      this.fromNumber ? "✅ Loaded" : "❌ Missing"
    );
  }

  async sendMessage(to: string, message: string) {
    try {
      // Twilio requiere formato: whatsapp:+521234567890
      const formattedTo = to.startsWith("whatsapp:") ? to : `whatsapp:+${to}`;

      const response = await this.client.messages.create({
        from: this.fromNumber,
        to: formattedTo,
        body: message,
      });

      console.log("✅ Mensaje enviado:", response.sid);
      return response;
    } catch (error: any) {
      console.error("❌ Error enviando mensaje:", error.message);
      throw error;
    }
  }
}
