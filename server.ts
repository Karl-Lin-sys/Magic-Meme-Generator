import { localApiOnly } from './local-api-guard.mjs';
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

async function startServer() {
  const app = express();
app.use('/api', localApiOnly(() => PORT));
  const PORT = 3000;

  // Increase payload limit for base64 images
  app.use(express.json({ limit: "50mb" }));

  // Proxy image to bypass Canvas CORS issues and convert to base64
  app.post("/api/proxy-image", async (req, res) => {
    try {
      const { url } = req.body;
      if (!url) {
        return res.status(400).json({ error: "URL is required" });
      }
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.statusText}`);
      }
      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const mimeType = response.headers.get("content-type") || "image/jpeg";
      const base64 = buffer.toString("base64");
      
      res.json({ base64: `data:${mimeType};base64,${base64}`, mimeType });
    } catch (error: any) {
      console.error("Proxy Error:", error);
      res.status(500).json({ error: "Failed to proxy image" });
    }
  });

  // Generate meme captions based on image context
  app.post("/api/generate-captions", async (req, res) => {
    try {
      const { imageBase64, mimeType } = req.body;
      if (!imageBase64 || !mimeType) {
        return res.status(400).json({ error: "Missing image data" });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "GEMINI_API_KEY is not configured" });
      }

      const ai = new GoogleGenAI({ apiKey });

      // Clean the base64 string
      const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, "");

      const prompt = `You are a viral internet meme creator. Analyze this image carefully to grasp its context, emotion, and potential humor.
Generate exactly 5 distinct, funny, and relevant meme caption pairs for this image. 
Ensure the captions fit typical internet humor styles (witty, relatable, slightly sarcastic, or classic meme formats).

Output ONLY pure JSON in the following format, with no markdown formatting or extra text:
{
  "captions": [
    { "top": "Text for the top", "bottom": "Text for the bottom" },
    { "top": "", "bottom": "Sometimes just bottom text is funnier" }
  ]
}`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          {
            role: "user",
            parts: [
              { text: prompt },
              { inlineData: { data: cleanBase64, mimeType } }
            ]
          }
        ],
        config: {
          responseMimeType: "application/json",
          temperature: 0.9,
        }
      });

      const jsonText = response.text;
      if (!jsonText) {
         throw new Error("No response from Gemini");
      }

      let result;
      try {
         result = JSON.parse(jsonText);
      } catch(e) {
         // Fallback if model wraps in markdown despite instructions
         const match = jsonText.match(/```(?:json)?\n([\s\S]*)\n```/);
         if (match) {
             result = JSON.parse(match[1]);
         } else {
             throw new Error("Failed to parse AI response as JSON.");
           }
      }

      if (!result.captions || !Array.isArray(result.captions)) {
        throw new Error("Invalid format received from AI.");
      }

      res.json(result);
    } catch (error: any) {
      console.error("Gemini API Error:", error);
      res.status(500).json({ error: error.message || "Failed to generate captions" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "127.0.0.1", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
