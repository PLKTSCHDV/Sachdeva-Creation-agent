import type { VercelRequest, VercelResponse } from "@vercel/node";
import { GoogleGenerativeAI } from "@google/genai";

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: "Prompt missing" });
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash"
    });

    const result = await model.generateContent([
      {
        role: "user",
        parts: [{ text: prompt }]
      }
    ]);

    // ⚠️ Gemini currently returns text descriptions,
    // NOT base64 images (important limitation)
    res.status(200).json({
      text: result.response.text()
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Image generation failed" });
  }
}
