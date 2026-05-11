require("dotenv").config();

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../public")));

const upload = multer();
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// ✅ WORKING MODEL
const MODEL = "gemini-2.5-flash";

// 🔥 DETECT FOOD FROM IMAGE
app.post("/detect-food", upload.single("image"), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: "No image provided" });
        }

        console.log("📸 Image received:", req.file.mimetype, req.file.size, "bytes");

        const model = genAI.getGenerativeModel({ model: MODEL });

        const imagePart = {
            inlineData: {
                data: req.file.buffer.toString("base64"),
                mimeType: req.file.mimetype
            }
        };

        const prompt = `
Analyze this food image and return ONLY JSON in this format:

{
  "food": "",
  "ingredients": ["", "", ""],
  "calories": number,
  "protein": number,
  "carbs": number,
  "fats": number,
  "fiber": number,
  "sugar": number,
  "description": ""
}

Rules:
- food = exact dish name
- ingredients = main ingredients list
- calories, protein, carbs, fats, fiber, sugar = estimated values per serving (100g standard)
- description = short health explanation (2 lines max)
- return ONLY JSON (no extra text, no markdown)
`;
        console.log("📸 Sending request to Gemini 2.5 Flash...");
        const result = await model.generateContent([imagePart, prompt]);

        let text = result.response.text()
            .replace(/```json|```/g, "")
            .trim();

        console.log("✅ Gemini raw response:", text);

        let parsed;
        try {
            parsed = JSON.parse(text);
            // 🚫 STOP if not food
            // 🚫 STOP if not food (IMPROVED CHECK)
            const nonFoodWords = ["not", "unknown", "animal", "object", "person", "dog", "cat"];

            const isNonFood = !parsed.food || nonFoodWords.some(word =>
                parsed.food.toLowerCase().includes(word)
            );

            if (isNonFood) {
            return res.json({
                food: "Not a food item",
                confidence: 0,
                calories: 0,
                protein: 0,
                carbs: 0,
                fats: 0,
                fiber: 0,
                sugar: 0,
                ingredients: [],
                description: "❌ This is not a food item. Please upload a food image."
            });
        }
        } catch (e) {
            console.error("❌ JSON Parse Error:", text);
            return res.json({
                food: "Not a food item",
                confidence: 0,
                calories: 0,
                protein: 0,
                carbs: 0,
                fats: 0,
                fiber: 0,
                sugar: 0,
                ingredients: [],
                description: "Could not analyze this image. Please upload a clear food image."
            });
        }

        res.json({
            food: parsed.food || "Unknown Food",
            confidence: 95,
            calories: parsed.calories || 300,
            protein: parsed.protein || 10,
            carbs: parsed.carbs || 40,
            fats: parsed.fats || 15,
            fiber: parsed.fiber || 5,
            sugar: parsed.sugar || 5,
            ingredients: parsed.ingredients || [],
            description: parsed.description || "Healthy food with balanced nutrients."
        });

    } catch (err) {
        console.error("🚨 FULL ERROR:", err.message);
        res.status(500).json({
            error: "Failed to process image",
            details: err.message
        });
    }
});

// 🔥 MANUAL FOOD LOOKUP
app.post("/manual-food", async (req, res) => {
    try {
        const { food } = req.body;

        const model = genAI.getGenerativeModel({ model: MODEL });

        const prompt = `
Give nutritional values for "${food}".
Return ONLY JSON (no markdown, no extra text):
{
  "food": "name",
  "calories": number,
  "protein": number,
  "carbs": number,
  "fats": number,
  "fiber": number,
  "sugar": number,
  "ingredients": ["item1","item2"],
  "description": "short health note"
}`;

        const result = await model.generateContent(prompt);
        const text = result.response.text().replace(/```json|```/g, "").trim();
        console.log("✅ Gemini raw text:", text);
        const parsed = JSON.parse(text);

        res.json(parsed);

    } catch (err) {
        console.error("🚨 MANUAL FOOD ERROR:", err.message);
        res.status(500).json({ error: "Failed manual fetch", details: err.message });
    }
});

// 🔥 HEALTH CHECK
app.post("/health-check", async (req, res) => {
    try {
        const { food, calories, protein, carbs, fats, condition } = req.body;

        const model = genAI.getGenerativeModel({ model: MODEL });

        const prompt = `
User health condition: ${condition}

Food: ${food}
Calories: ${calories}
Protein: ${protein}
Carbs: ${carbs}
Fats: ${fats}

Tell clearly:
1. Is this food safe or not for this condition
2. Give short reason
3. Give 2-3 suggestions (what to reduce or increase)

Return ONLY JSON (no markdown):
{
  "warning": "",
  "suggestions": ["", ""]
}
`;

        const result = await model.generateContent(prompt);

        let text = result.response.text()
            .replace(/```json|```/g, "")
            .trim();

        let parsed;
        try {
            parsed = JSON.parse(text);
        } catch (e) {
            console.error("❌ Health JSON Parse Error:", text);
            return res.json({
                warning: "Could not analyze health impact",
                suggestions: ["Maintain balanced diet"]
            });
        }

        res.json(parsed);

    } catch (err) {
        console.error("🚨 HEALTH API ERROR:", err.message);
        res.status(500).json({
            warning: "Error analyzing health",
            suggestions: ["Try again"]
        });
    }
});

// START SERVER
const PORT = 5000;
app.listen(PORT, () => {
    console.log(`🚀 Nutrimate Server: http://localhost:${PORT}`);
});