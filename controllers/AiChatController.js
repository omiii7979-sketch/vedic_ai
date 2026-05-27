const { GoogleGenerativeAI } = require("@google/generative-ai");

const axios = require("axios");
const AstroProfile = require("../models/AstroProfile");
const { extractKeywords } = require("../utils/keywordExtractor");
const { buildAstroContext } = require("../utils/buildAstroContext");

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);

// Initialize Groq (fallback when Gemini is rate-limited / overloaded)
const Groq = require("groq-sdk");
const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY,
});

// Classify Gemini errors. Transient (rate limit, overloaded) → fallback silently.
// Auth (invalid key) → fallback BUT log loudly so dev knows to fix the key.
const TRANSIENT_PATTERNS = ["429", "503", "quota", "unavailable", "RESOURCE_EXHAUSTED", "overloaded", "high demand"];
const AUTH_PATTERNS      = ["API_KEY_INVALID", "API key not valid", "401", "403", "PERMISSION_DENIED"];

const classifyGeminiError = (err) => {
    const msg = (err?.message || "");
    if (AUTH_PATTERNS.some((p) => msg.includes(p))) return "auth";
    if (TRANSIENT_PATTERNS.some((p) => msg.toLowerCase().includes(p.toLowerCase()))) return "transient";
    return "unknown";
};

// ── AI CHAT CONTROLLER ────────────────────────────────────

const fs = require("fs");
const path = require("path");

exports.aiChat = async (req, res) => {
    const logMsg = `[${new Date().toISOString()}] AI Chat Request: ${JSON.stringify(req.body)}\n`;
    fs.appendFileSync(path.join(__dirname, "../request_log.txt"), logMsg);

    try {
        const { message, history } = req.body;
        const userId = req.user._id;

        // A) Extract keywords from user message
        const { category, level, charts } = extractKeywords(message);
        console.log("Category:", category, "Level:", level, "Charts:", charts);

        // B) Fetch user AstroProfile from MongoDB
        const profile = await AstroProfile.findOne({ user: userId });

        if (!profile) {
            return res.status(404).json({
                success: false,
                message: "Please complete your astro profile first.",
            });
        }


        // ── GOCHAR FETCH (with 6-hour cache) ─────────────────────
        // Transits barely change in a few hours. Cache the gochar result so
        // we don't burn astrology-api quota on every single chat message.
        const GOCHAR_TTL_MS = 6 * 60 * 60 * 1000;   // 6 hours
        const cachedAt = profile.gocharFetchedAt ? new Date(profile.gocharFetchedAt).getTime() : 0;
        const cacheAgeMs = Date.now() - cachedAt;
        const cacheFresh = cachedAt > 0 && cacheAgeMs < GOCHAR_TTL_MS;
        const hasCachedGochar = profile.gochar && Object.keys(profile.gochar).length > 0;

        if (cacheFresh && hasCachedGochar) {
            const ageMin = Math.round(cacheAgeMs / 60000);
            console.log(`Gochar: using cache (${ageMin} min old, quality=${profile.gochar.summary?.overall_quality || "?"})`);
        } else {
            try {
                const dob = new Date(profile.dob);
                const [year, month, day] = [
                    dob.getFullYear(),
                    dob.getMonth() + 1,
                    dob.getDate()
                ];

                let hour = 0, minute = 0;
                const tob = profile.tob;
                if (tob && tob !== "Unknown") {
                    if (tob.includes("AM") || tob.includes("PM")) {
                        const [time, period] = tob.trim().split(" ");
                        let [h, m] = time.split(":").map(Number);
                        if (period === "PM" && h !== 12) h += 12;
                        if (period === "AM" && h === 12) h = 0;
                        hour = h; minute = m;
                    } else {
                        const [h, m] = tob.split(":").map(Number);
                        hour = h; minute = m;
                    }
                }

                const gocharResponse = await axios.post(
                    "https://api.astrology-api.io/api/v3/vedic/transit",
                    {
                        subject: {
                            name: profile.name || "User",
                            birth_data: {
                                year, month, day, hour, minute,
                                city: profile.pob || "Delhi",
                                country_code: profile.calculation_info?.location?.country_code || "IN"
                            }
                        },
                        options: { language: "en" }
                    },
                    {
                        headers: {
                            "Authorization": `Bearer ${process.env.ASTROLOGY_API_TOKEN}`,
                            "Content-Type": "application/json"
                        },
                        timeout: 10000
                    }
                );

                profile.gochar = {
                    transitDate: gocharResponse.data.data.transit_date,
                    natalMoon: gocharResponse.data.data.natal_moon,
                    transits: gocharResponse.data.data.transits,
                    summary: gocharResponse.data.data.summary,
                    ayanamsa: gocharResponse.data.data.ayanamsa,
                };
                profile.gocharFetchedAt = new Date();
                await profile.save();      // persist so next chat hits cache
                console.log(`Gochar: fetched fresh (date=${profile.gochar.transitDate}, quality=${profile.gochar.summary?.overall_quality})`);
            } catch (gocharError) {
                console.error("Live Gochar failed, using DB gochar:", gocharError.message);
                // Falls through using whatever profile.gochar already has
            }
        }

        // C) Build system prompt using profile data + category-specific knowledge
        // The category drives WHICH domain priority hierarchy (marriage/career/...)
        // and which karaka roles get pulled from /knowledge/.
        const systemPrompt = buildAstroContext(profile, level, charts, category);

        // D) Fetch last 5 messages from chat history.
        // Defensive: some callers send `history` as a string or object — coerce to []
        // so .slice/.map don't blow up. Also filter out malformed entries.
        const historyArray = Array.isArray(history) ? history : [];
        const lastFive = historyArray
            .slice(-5)
            .filter(m => m && (m.text || m.content))
            .map(m => ({
                role: m.type === "user" ? "user" : "assistant",
                content: m.text || m.content || "",
            }));

        // Build string prompt for Gemini
        const formattedHistory = lastFive
            .map((msg) => `${msg.role === "user" ? "User" : "Assistant"}: ${msg.content}`)
            .join("\n");

        const finalPrompt = `
[SYSTEM INSTRUCTION]
${systemPrompt}

[CHAT HISTORY]
${formattedHistory}

[USER QUESTION]
${message}
`;

        // ── AI CALLS WITH GROQ FALLBACK ───────────────────────
        // Strategy: try Gemini first. If it returns a transient error
        // (429 quota, 503 overloaded, etc.), automatically fall back to
        // Groq Llama. Only hard-fail if BOTH fail.
        let aiResponse = "";
        let usedFallback = false;

        try {
            console.log("Attempting Gemini (gemini-2.5-flash)...");
            const model = genAI.getGenerativeModel({
                model: "gemini-2.5-flash",
                generationConfig: {
                    maxOutputTokens: 2000,   // ~1400 words ceiling — comfortable headroom
                    temperature: 0.7,
                },
            });
            const result = await model.generateContent(finalPrompt);

            // Inspect Gemini's actual stop reason so we can detect silent truncation.
            const candidate = result.response?.candidates?.[0];
            const finishReason = candidate?.finishReason;
            const blockReason = result.response?.promptFeedback?.blockReason;
            aiResponse = result.response.text() || "";

            console.log(`Gemini: finishReason=${finishReason}, blockReason=${blockReason || "none"}, chars=${aiResponse.length}`);

            // If Gemini stopped early for any reason other than STOP, treat as failure
            // and fall through to Groq fallback (which often produces complete output).
            if (finishReason && finishReason !== "STOP") {
                throw new Error(`Gemini truncated: finishReason=${finishReason}`);
            }
            if (blockReason) {
                throw new Error(`Gemini blocked: ${blockReason}`);
            }
            if (!aiResponse || aiResponse.length < 50) {
                throw new Error(`Gemini returned suspiciously short response (${aiResponse.length} chars)`);
            }
        } catch (geminiError) {
            const kind = classifyGeminiError(geminiError);
            if (kind === "auth") {
                console.error("🚨 GEMINI AUTH FAILURE — fix GOOGLE_API_KEY in .env:", geminiError.message);
            } else {
                console.error(`Gemini ${kind} error:`, geminiError.message);
            }

            // Always try Groq fallback — keeps the user-facing chat working
            // even when Gemini is rate-limited, overloaded, or mis-keyed.
            console.log("→ trying Groq fallback...");
            try {
                const groqMessages = [
                    { role: "system", content: systemPrompt },
                    ...lastFive,
                    { role: "user", content: message },
                ];
                const groqResponse = await groq.chat.completions.create({
                    messages: groqMessages,
                    model: "llama-3.3-70b-versatile",
                    max_tokens: 1000,        // match Gemini ceiling
                    temperature: 0.75,
                });
                aiResponse = groqResponse.choices[0]?.message?.content || "";
                usedFallback = true;
                console.log("✅ Groq fallback succeeded");
            } catch (groqError) {
                console.error("Groq fallback also failed:", groqError.message);
                throw new Error("Both AI services are currently unavailable. Please try again in a few minutes.");
            }
        }

        if (!aiResponse) {
            throw new Error("Could not generate a response from AI.");
        }

        // STEP 4 - Response should include category
        return res.status(200).json({
            success: true,
            message: aiResponse,
            category: category,
            fallback: usedFallback
        });

    } catch (error) {
        console.error("AI Chat Controller Final Error:", error);

        let clientMessage = "AI chat failed. Please try again.";
        if (error.message.includes("unavailable") || error.message.includes("quota")) {
            clientMessage = "We're experiencing high traffic. Please try again in a moment.";
        }

        res.status(error.status || 500).json({
            success: false,
            message: clientMessage,
            error: error.message,
        });
    }
};
