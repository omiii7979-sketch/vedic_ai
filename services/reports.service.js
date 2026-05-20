const { GoogleGenerativeAI } = require("@google/generative-ai");
const Groq = require("groq-sdk");

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// ── Strict report shape (matches Reports.js card sections) ──────────
// Used both as the AI's expected JSON output and the fallback skeleton.
const REPORT_SCHEMA = {
  lagnaAnalysis: {
    description: "Based on D1, D9, D10 Charts",
    subheading: "string — e.g. 'Ascendant: Mesh (Aries)'",
    content: "string — 2-3 sentence personalized lagna interpretation",
    characteristics: ["string", "string", "string"],
    scripture: "string — quote from BPHS or similar with personalized angle"
  },
  marriage: {
    description: "Based on D1, D9, D10 charts",
    subheading: "string — e.g. '7th House: <sign> with <planet>'",
    content: "string — 2-3 sentence marriage outlook",
    marriageTiming: "string — favorable age ranges and dasha periods",
    partnerCharacteristics: ["string", "string", "string", "string"],
    compatibility: "string — best matching ascendants"
  },
  career: {
    description: "Based on D1, D9, D10 charts",
    subheading: "string — short title",
    content: "string — career outlook 2-3 sentences",
    characteristics: ["string", "string", "string"],
    scripture: "string"
  },
  health: {
    description: "Based on D1, D9, D10 charts",
    subheading: "string — physical constitution short title",
    content: "string — health outlook 2-3 sentences",
    characteristics: ["string", "string", "string"],
    scripture: "string"
  },
  remedies: {
    description: "Based on D1, D9, D10 charts",
    subheading: "string — auspicious yogas / overall theme",
    content: "string — remedies + active yogas 2-3 sentences",
    characteristics: ["string", "string", "string"],
    scripture: "string"
  }
};

const SYSTEM_PROMPT = `You are an expert Vedic astrologer. Generate a deeply personalized 5-section astrology report based ONLY on the provided birth chart data. Do not give generic answers — every sentence must reference the user's actual planetary positions, dasha, or chart specifics.

OUTPUT FORMAT:
Return a single JSON object with EXACTLY this shape (no markdown, no commentary):

${JSON.stringify(REPORT_SCHEMA, null, 2)}

RULES:
- Every "content" field must mention at least 2 specific chart facts (e.g. "Mars in Capricorn", "Saturn Mahadasha").
- "characteristics" arrays: 3 short trait words (single words or 2-word phrases).
- "marriage.partnerCharacteristics": exactly 4 items.
- "scripture" fields: attribute to BPHS / Phaladeepika / Saravali / Brihat Jataka with a relevant principle.
- All fields are required. No nulls.
- "subheading" must reflect the user's actual ascendant rashi or planet placement.
- Language: simple English. No Sanskrit jargon without explanation.`;

const buildUserPrompt = (profile) => `
USER BIRTH CHART:

Name: ${profile.name || "User"}
DOB: ${profile.dob ? new Date(profile.dob).toDateString() : "N/A"}
TOB: ${profile.tob || "N/A"}
POB: ${profile.pob || "N/A"}

Ascendant (Lagna): ${profile.lagna || "N/A"}
Moon Sign (Rashi): ${profile.rashi || "N/A"}
Nakshatra: ${profile.nakshatra || "N/A"}

Current Mahadasha: ${profile.dasha?.currentMahadasha || "N/A"}
Current Antardasha: ${profile.dasha?.currentAntardasha || "N/A"}

Planetary Positions (sign):
${Object.entries(profile.planets || {}).map(([p, s]) => `  ${p}: ${s}`).join("\n")}

D9 (Navamsa) positions:
${(profile.divisionalCharts?.D9?.positions || []).map(p => `  ${p.planet}: ${p.sign}`).join("\n")}

D10 (Dashamsa) positions:
${(profile.divisionalCharts?.D10?.positions || []).map(p => `  ${p.planet}: ${p.sign}`).join("\n")}

Generate the structured JSON report now.`;

// Validate that AI response has all required sections.
const validateReportShape = (data) => {
  if (!data || typeof data !== "object") return false;
  const sections = ["lagnaAnalysis", "marriage", "career", "health", "remedies"];
  return sections.every((s) => data[s] && typeof data[s] === "object");
};

// Parse possibly-fenced JSON from AI response
const safeParseJson = (text) => {
  if (!text) return null;
  let s = text.trim();
  if (s.startsWith("```")) s = s.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  try { return JSON.parse(s); } catch { return null; }
};

async function generatePersonalizedReports(profile) {
  const userPrompt = buildUserPrompt(profile);
  const fullPrompt = `${SYSTEM_PROMPT}\n\n${userPrompt}`;

  // Try Gemini first (with JSON output mode)
  try {
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      generationConfig: { responseMimeType: "application/json" },
    });
    const result = await model.generateContent(fullPrompt);
    const parsed = safeParseJson(result.response.text());
    if (validateReportShape(parsed)) {
      console.log("✅ Reports generated via Gemini");
      return parsed;
    }
    console.warn("Gemini returned invalid shape, falling back to Groq");
  } catch (geminiErr) {
    console.error("Reports Gemini error:", geminiErr.message);
  }

  // Fallback to Groq
  try {
    const groqResponse = await groq.chat.completions.create({
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      model: "llama-3.3-70b-versatile",
      response_format: { type: "json_object" },
      max_tokens: 4000,
    });
    const parsed = safeParseJson(groqResponse.choices[0]?.message?.content);
    if (validateReportShape(parsed)) {
      console.log("✅ Reports generated via Groq fallback");
      return parsed;
    }
    throw new Error("Groq returned invalid report shape");
  } catch (groqErr) {
    console.error("Reports Groq error:", groqErr.message);
    throw new Error("Both AI services failed to generate reports");
  }
}

module.exports = { generatePersonalizedReports };
