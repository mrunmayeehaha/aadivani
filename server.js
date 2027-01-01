// server.ts
import express from "express";
import dotenv from "dotenv";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";
dotenv.config({ path: ".env.local" });
dotenv.config();
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var app = express();
var PORT = Number(process.env.PORT || 3001);
var ALLOWED_ORIGIN = process.env.APP_URL || "http://localhost:5173";
var TTS_MODEL = process.env.GEMINI_TTS_MODEL || "gemini-2.5-flash-preview-tts";
var TTS_VOICE = process.env.GEMINI_TTS_VOICE || "Kore";
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});
app.use(express.json({ limit: "64kb" }));
var rateBuckets = /* @__PURE__ */ new Map();
function checkRateLimit(ip) {
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + 6e4 });
    return true;
  }
  if (bucket.count >= 30) return false;
  bucket.count += 1;
  return true;
}
app.get("/api/health", (_req, res) => {
  const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY");
  res.json({
    ok: true,
    service: "linguaroot-api",
    languagesSupported: ["nihali", "tiwa", "juang", "ahirani"],
    geminiTtsConfigured: hasGeminiKey,
    ttsModel: hasGeminiKey ? TTS_MODEL : null,
    allowedOrigin: ALLOWED_ORIGIN
  });
});
app.get("/api/registry", (_req, res) => {
  const regPath = path.join(__dirname, "public", "data", "languages.registry.json");
  if (!fs.existsSync(regPath)) {
    res.status(404).json({ error: "Registry not found." });
    return;
  }
  res.sendFile(regPath);
});
app.post("/api/tts", async (req, res) => {
  const ip = req.ip || "unknown";
  if (!checkRateLimit(ip)) {
    res.status(429).json({ error: "Too many TTS requests. Please wait a minute." });
    return;
  }
  const rawText = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  const languageName = typeof req.body?.language === "string" ? req.body.language.trim() : "Indian language";
  if (!rawText || rawText.length > 220) {
    res.status(400).json({ error: "Text must be between 1 and 220 characters." });
    return;
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    res.status(503).json({
      error: "Gemini TTS is not configured on the server. Using local browser speech synthesis fallback.",
      fallback: "web_speech"
    });
    return;
  }
  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `Read this ${languageName} learning entry clearly and slowly for a beginner learner. Do not add extra explanation: "${rawText}"`;
    const response = await ai.models.generateContent({
      model: TTS_MODEL,
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: TTS_VOICE }
          }
        }
      }
    });
    const inlineData = response.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData;
    if (!inlineData?.data) {
      res.status(502).json({ error: "No audio returned from Gemini TTS.", fallback: "web_speech" });
      return;
    }
    res.json({
      audioBase64: inlineData.data,
      mimeType: inlineData.mimeType || "audio/wav",
      voice: TTS_VOICE,
      model: TTS_MODEL,
      note: "AI-synthesized pronunciation guide \u2014 confirm exact phonetic realization with native speakers."
    });
  } catch (err) {
    console.error("[api/tts] Error:", err instanceof Error ? err.message : err);
    res.status(502).json({ error: "TTS generation failed.", fallback: "web_speech" });
  }
});
var distDir = path.join(__dirname, "dist");
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get("/{*splat}", (_req, res) => {
    res.sendFile(path.join(distDir, "index.html"));
  });
}
app.listen(PORT, () => {
  console.log(`LinguaRoot API running at http://localhost:${PORT}`);
});
