
import { GoogleGenAI } from "@google/genai";
import { BACKGROUNDS, MODEL_TYPES, LIGHTING } from "../constants";
import { SuitData } from "../types";

export const generateSuitImages = async (suitData: SuitData) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const results = [];
  
  for (let i = 0; i < 3; i++) {
    const bg = BACKGROUNDS[Math.floor(Math.random() * BACKGROUNDS.length)];
    const model = MODEL_TYPES[Math.floor(Math.random() * MODEL_TYPES.length)];
    
    const prompt = `A full-body shot of a ${model} wearing a beautifully stitched Punjabi suit. 
    The suit consists of a shirt, a dupatta, and a Patiala salwar.
    CRITICAL: Use the exact color, material, and embroidery design from the provided fabric images. 
    - Shirt fabric reference: See first image.
    - Dupatta fabric reference: See second image.
    - Salwar fabric reference: See third image (if provided, otherwise match color of shirt).
    The salwar MUST be a traditional voluminous Patiala Salwar.
    Setting: ${bg}.
    Lighting: ${LIGHTING}.
    High resolution, fashion magazine quality, professional lookbook style.`;

    const parts = [];
    if (suitData.shirtImage) parts.push({ inlineData: { data: suitData.shirtImage.split(',')[1], mimeType: 'image/png' } });
    if (suitData.dupattaImage) parts.push({ inlineData: { data: suitData.dupattaImage.split(',')[1], mimeType: 'image/png' } });
    if (suitData.salwarImage) parts.push({ inlineData: { data: suitData.salwarImage.split(',')[1], mimeType: 'image/png' } });
    parts.push({ text: prompt });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        results.push({
          id: `gen-${i}-${Date.now()}`,
          url: `data:image/png;base64,${part.inlineData.data}`,
          prompt
        });
      }
    }
  }
  
  return results;
};

export const editSuitImage = async (originalImageBase64: string, editInstruction: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        { inlineData: { data: originalImageBase64.split(',')[1], mimeType: 'image/png' } },
        { text: `Modify the suit in this image according to these instructions: ${editInstruction}. Keep the model and background consistent.` },
      ],
    },
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("Failed to edit image");
};
