import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

export async function generateARExperience(prompt: string) {
  try {
    const fullPrompt = `
      Actúa como un diseñador de experiencias de Realidad Aumentada para el Gobierno de Campeche.
      Basado en este prompt: "${prompt}", genera una configuración JSON para una escena AR.
      Debes incluir:
      1. "id": un string único aleatorio
      2. "type": (model3d, video, infographic, timeline)
      3. "assetUrl": URL sugerida o placeholder
      4. "animations": lista de animaciones (fade, rotate, floating, scale)
      5. "particles": (true/false)
      6. "narrative": Un texto breve institucional para el locutor virtual.
      7. "dynamicStats": Arreglo de {label, value} si aplica.
      
      Responde ÚNICAMENTE con el objeto JSON válido.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: fullPrompt,
    });

    const text = response.text || "";
    // Basic JSON extraction if model adds markdown
    const jsonStr = text.replace(/```json|```/g, "").trim();
    return JSON.parse(jsonStr);
  } catch (error) {
    console.error("AI Generation Error:", error);
    throw error;
  }
}
