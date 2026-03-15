import { Injectable } from '@angular/core';
import { GoogleGenAI, Type } from "@google/genai";

@Injectable({
  providedIn: 'root'
})
export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env['API_KEY'] || '' });
  }

  async analyzeFrame(base64Image: string): Promise<{ separation: number, reason: string }> {
    try {
      const model = this.ai.models;
      
      const response = await model.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: 'image/jpeg',
                data: base64Image
              }
            },
            {
              text: `Analyze this video frame for depth composition. 
                     Recommend a stereoscopic separation value between 0.005 (close-ups/flat) and 0.030 (landscapes/deep).
                     Positive values only. 
                     Return a JSON object with 'separation' (number) and 'reason' (short string explanation).`
            }
          ]
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              separation: { type: Type.NUMBER, description: "Recommended separation value" },
              reason: { type: Type.STRING, description: "Reasoning for the setting" }
            }
          }
        }
      });

      const text = response.text;
      if (!text) return { separation: 0.01, reason: "AI analysis failed, using default." };
      
      return JSON.parse(text);
    } catch (e) {
      console.error("Gemini Error:", e);
      return { separation: 0.01, reason: "Error connecting to AI." };
    }
  }
}
