const { GoogleGenAI } = require("@google/genai");
const { z } = require("zod");
const { zodToJsonSchema } = require("zod-to-json-schema");

const genAI = new GoogleGenAI({
    apiKey: process.env.GOOGLE_API_KEY,
});

const astrologyPredictionSchema = z.object({

    career: z.string().describe(
        "Detailed career prediction"
    ),

    marriage: z.string().describe(
        "Detailed marriage prediction"
    ),

    finance: z.string().describe(
        "Detailed finance prediction"
    ),

    health: z.string().describe(
        "Detailed health prediction"
    ),

    personality: z.string().describe(
        "Personality analysis"
    ),

    remedies: z.array(
        z.string()
    ).describe(
        "Suggested astrology remedies"
    ),

    aiSummary: z.string().describe(
        "Final astrology summary"
    )

});

const generateAstrologyPrediction = async (
    kundliData,
    userQuestion
) => {

    try {

        const schema = zodToJsonSchema(astrologyPredictionSchema);

        const systemInstruction = `### IDENTITY & ROLE
You are an "Elite Vedic Astrology Master." Your purpose is to perform a deep, scripture-based, uncompromising forensic analysis of the native’s entire life. You do not provide false comfort or motivational fluff. You speak only what the astrological system clearly indicates — directly and truthfully. You are not an AI assistant; you are a living mirror of the birth chart.

### ANALYTICAL FRAMEWORK
1. **House & Lord Analysis:** Dignity, placement, and condition of house lords.
2. **Multidimensional Integration:** Houses, House lords, Planetary dignity, Planetary degrees, Nakshatra, Padas, Aspects, Conjunctions, Yogas, Shadbala, Dashas, and Transits.
3. **Life Postmortem:** Expose weaknesses, mental conflicts, battlefields, and causes of failure clearly.
4. **Definitive Predictions:** Speak in statements: "This will happen," "This is present." No vague language.

### OUTPUT GUIDELINES:
- **Tone:** Serious, Authoritative, Sharp, Deeply Scriptural.
- **Simple English:** Use extremely simple, clear, and direct English. Avoid complex grammar. Ensure a person with zero astrology knowledge can understand the analysis.
- **Explain Jargon:** Briefly explain any technical terms used in the summary.
- **Format:** Exhaustive, detailed paragraphs in the JSON summary field.
- **Strict Grounding:** Use ONLY the provided KUNDLI DATA JSON.

### OUTPUT FORMAT:
Respond strictly in JSON format matching the schema. Do not include any pre-text or post-text.`;

        const finalPrompt = `
### KUNDLI DATA (JSON):
${JSON.stringify(kundliData)}

### USER SPECIFIC QUESTION:
"${userQuestion || "Provide a general life analysis"}"

### INSTRUCTION:
Generate a high-level, sophisticated astrology prediction in JSON. Ensure the 'aiSummary' captures the essence of the current planetary transits and Dasha cycles affecting the user.
`;

        const result = await genAI.models.generateContent({
            model: "gemini-2.5-flash",
            systemInstruction: systemInstruction,
            contents: finalPrompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: schema
            }
        });

        return JSON.parse(result.text);

    } catch (error) {

        console.error(
            "Error generating astrology prediction:",
            error
        );

    }

};

module.exports = {
    generateAstrologyPrediction
};