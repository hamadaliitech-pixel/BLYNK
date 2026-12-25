const { GoogleGenAI } = require("@google/genai");
const GeminiUsage = require("../src/model/GeminiUsage.model");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const DAILY_LIMIT = Number(process.env.GEMINI_DAILY_LIMIT || 50);
const USER_DAILY_LIMIT = Number(process.env.GEMINI_USER_DAILY_LIMIT || 5);

const generateSmartTitle = async ({ pageTitle, description, author, userId }) => {
  try {
    if (!userId) {
      console.warn("Gemini skipped: user ID missing.");
      return null;
    }

    const today = new Date().toISOString().slice(0, 10);
    const userKey = String(userId);

    // Create today's usage document if it doesn't exist
    await GeminiUsage.updateOne(
      { date: today },
      {
        $setOnInsert: {
          date: today,
          calls: 0,
          users: {},
        },
      },
      { upsert: true }
    );

    // Atomically enforce both limits and increment both counters
    const usage = await GeminiUsage.findOneAndUpdate(
      {
        date: today,
        $expr: {
          $and: [
            { $lt: [{ $ifNull: ["$calls", 0] }, DAILY_LIMIT] },
            {
              $lt: [
                { $ifNull: [`$users.${userKey}`, 0] },
                USER_DAILY_LIMIT,
              ],
            },
          ],
        },
      },
      {
        $inc: {
          calls: 1,
          [`users.${userKey}`]: 1,
        },
      },
      { returnDocument: "after" }
    );

    if (!usage) {
      const current = await GeminiUsage.findOne({ date: today });
      const userCalls = current?.users?.get(userKey) || 0;

      console.warn(
        userCalls >= USER_DAILY_LIMIT
          ? "Gemini user daily limit reached."
          : "Gemini global daily limit reached."
      );

      return null;
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `
Create a short, meaningful bookmark title.

Page title: ${pageTitle || ""}
Description: ${description || ""}
Author: ${author || ""}

Rules:
- Maximum 5 words.
- Preserve important names and technical terms.
- Remove promotional wording and unnecessary phrases.
- Never invent information.
- Return only the title.
      `,
    });

    return response.text?.trim().replace(/^["']|["']$/g, "") || null;

  } catch (error) {
    console.error("Gemini title generation failed:", error.message);
    return null;
  }
};

module.exports = generateSmartTitle;