const express = require("express");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const OpenAI = require("openai");
require("dotenv").config();

const app = express();
const upload = multer({ limits: { fileSize: 8 * 1024 * 1024 } });

app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

const aiEnabled = Boolean(process.env.OPENAI_API_KEY);
const client = aiEnabled ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

function mockImageFromPrompt(prompt) {
  const safe = encodeURIComponent(prompt.slice(0, 80));
  return `https://placehold.co/1024x1024/png?text=${safe}`;
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, aiEnabled });
});

app.post("/api/text/enhance", async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({ error: "Prompt is required." });
    }

    if (!aiEnabled) {
      return res.json({
        tone: "neutral",
        intent: "Generate a high-quality creative image from user idea",
        enhancedPrompt:
          `Create a cinematic, highly detailed image based on this idea: "${prompt}". ` +
          "Include coherent composition, rich lighting, realistic textures, and a clear focal subject.",
        provider: "mock",
      });
    }

    const response = await client.responses.create({
      model: "gpt-4.1-mini",
      input: [
        {
          role: "system",
          content:
            "You are a prompt engineer. Return JSON only with keys: tone, intent, enhancedPrompt.",
        },
        {
          role: "user",
          content: `Analyze and improve this image prompt: ${prompt}`,
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "prompt_enhancement",
          schema: {
            type: "object",
            properties: {
              tone: { type: "string" },
              intent: { type: "string" },
              enhancedPrompt: { type: "string" },
            },
            required: ["tone", "intent", "enhancedPrompt"],
            additionalProperties: false,
          },
        },
      },
    });

    const parsed = JSON.parse(response.output_text);
    res.json({ ...parsed, provider: "openai" });
  } catch (error) {
    res.status(500).json({ error: "Enhancement failed", details: error.message });
  }
});

app.post("/api/text/generate-image", async (req, res) => {
  try {
    const { approvedPrompt } = req.body;
    if (!approvedPrompt || typeof approvedPrompt !== "string") {
      return res.status(400).json({ error: "Approved prompt is required." });
    }

    if (!aiEnabled) {
      return res.json({ imageUrl: mockImageFromPrompt(approvedPrompt), provider: "mock" });
    }

    const image = await client.images.generate({
      model: "gpt-image-1",
      prompt: approvedPrompt,
      size: "1024x1024",
    });

    const b64 = image.data?.[0]?.b64_json;
    if (!b64) {
      return res.status(500).json({ error: "No image data returned." });
    }

    const imageUrl = `data:image/png;base64,${b64}`;
    res.json({ imageUrl, provider: "openai" });
  } catch (error) {
    res.status(500).json({ error: "Image generation failed", details: error.message });
  }
});

app.post("/api/image/analyze", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Image upload is required." });
    }

    const mimeType = req.file.mimetype || "image/png";
    const imageDataUrl = `data:${mimeType};base64,${req.file.buffer.toString("base64")}`;

    if (!aiEnabled) {
      return res.json({
        analysis: {
          objects: ["subject", "background"],
          theme: "editorial",
          style: "natural lighting",
          caption: "Mock analysis: uploaded image with a central subject.",
        },
        provider: "mock",
      });
    }

    const response = await client.responses.create({
      model: "gpt-4.1-mini",
      input: [
        {
          role: "system",
          content:
            "Analyze image and return strict JSON with keys objects (array of strings), theme, style, caption.",
        },
        {
          role: "user",
          content: [
            { type: "input_text", text: "Analyze this image for generation-ready metadata." },
            { type: "input_image", image_url: imageDataUrl },
          ],
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "image_analysis",
          schema: {
            type: "object",
            properties: {
              objects: { type: "array", items: { type: "string" } },
              theme: { type: "string" },
              style: { type: "string" },
              caption: { type: "string" },
            },
            required: ["objects", "theme", "style", "caption"],
            additionalProperties: false,
          },
        },
      },
    });

    const parsed = JSON.parse(response.output_text);
    res.json({ analysis: parsed, provider: "openai" });
  } catch (error) {
    res.status(500).json({ error: "Image analysis failed", details: error.message });
  }
});

app.post("/api/image/variations", upload.single("image"), async (req, res) => {
  try {
    const themeHint = req.body.themeHint || "";
    if (!req.file) {
      return res.status(400).json({ error: "Image upload is required." });
    }

    const mimeType = req.file.mimetype || "image/png";
    const imageDataUrl = `data:${mimeType};base64,${req.file.buffer.toString("base64")}`;

    if (!aiEnabled) {
      return res.json({
        variations: [
          mockImageFromPrompt(`variation one ${themeHint}`),
          mockImageFromPrompt(`variation two ${themeHint}`),
        ],
        provider: "mock",
      });
    }

    const prompt =
      "Create a stylistic variation of this image while preserving the core subject and composition. " +
      `Theme hint: ${themeHint || "none"}.`;

    const variationA = await client.images.generate({
      model: "gpt-image-1",
      prompt,
      image: imageDataUrl,
      size: "1024x1024",
    });

    const variationB = await client.images.generate({
      model: "gpt-image-1",
      prompt: `${prompt} Produce a second distinct variation.`,
      image: imageDataUrl,
      size: "1024x1024",
    });

    const output = [variationA, variationB]
      .map((item) => item.data?.[0]?.b64_json)
      .filter(Boolean)
      .map((b64) => `data:image/png;base64,${b64}`);

    res.json({ variations: output, provider: "openai" });
  } catch (error) {
    res.status(500).json({ error: "Variation generation failed", details: error.message });
  }
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`Pear Media prototype running on http://localhost:${PORT}`);
});
