// =============================================================================
// Knowledge Retriever — RAG-style retrieval over /backend/knowledge/*.json
//
// Why this exists:
//   The 11 knowledge JSONs hold deep Vedic reasoning rules (~300 KB total).
//   Dumping all of it into every prompt would burn tokens and dilute focus.
//   This module loads the KB once at boot and returns a TIGHT, prompt-ready
//   knowledge slice per question — only the reasoning framework, domain
//   priority hierarchy, karaka roles, and rules for yogas actually present
//   in THIS user's chart.
//
// Output is a formatted string ready to drop into buildAstroContext.js.
// =============================================================================

const predictionRulesKB    = require("../knowledge/prediction_rules.json");
const conversationalKB     = require("../knowledge/conversational_style.json");
const yogasKB              = require("../knowledge/yogas.json");

// ── CATEGORY → DOMAIN KEY in prediction_rules.json ────────────────────────
const CATEGORY_TO_DOMAIN = {
  Marriage:  "marriage",
  Career:    "career",
  Finance:   "finance",
  Health:    "health",
  Children:  "family_and_children",
  Education: "education",
  Property:  "family_and_children", // closest match — home/family axis
  Dasha:     null,                  // general framework only
  General:   null,
};

// ── DETECTED-YOGA-NAME (from chartAnalysis) → yogas.json key ──────────────
// chartAnalysis emits human-readable names; this maps them to KB ids so we
// can fetch the formal cancellation rules and activation timing.
const YOGA_NAME_TO_KB_KEY = {
  "Gajakesari Yoga":          "Gaja_Kesari",
  "Manglik (Mangal Dosha)":   "Mangal_Dosha",
  "Manglik (from Moon)":      "Mangal_Dosha",
  "Vipreet Raja Yoga":        "Vipreet_Raja",
  "Ruchaka Yoga":             "Pancha_Mahapurusha_Ruchaka",
  "Bhadra Yoga":              "Pancha_Mahapurusha_Bhadra",
  "Hamsa Yoga":               "Pancha_Mahapurusha_Hamsa",
  "Malavya Yoga":             "Pancha_Mahapurusha_Malavya",
  "Shasha Yoga":              "Pancha_Mahapurusha_Shasha",
};

// ── KARAKA QUICK-REFERENCE per domain ─────────────────────────────────────
// What each planet RULES for the user's question type. Pre-baked so the
// AI knows "for marriage, Venus is the karaka" without having to derive it.
const DOMAIN_KARAKAS = {
  Marriage: {
    Venus:   "relationship karaka — quality of love, comfort, attraction",
    Jupiter: "husband karaka in female chart; protector of dharmic marriage",
    Mars:    "passion + Manglik check (1/4/7/8/12 from Lagna or Moon)",
  },
  Career: {
    Saturn:  "primary karma karaka — long-term institutional rise",
    Mercury: "commerce, intelligence, communication careers",
    Sun:     "authority, government, leadership visibility",
    Jupiter: "dharmic profession — teaching, law, finance, counsel",
  },
  Finance: {
    Jupiter: "wealth expansion karaka — guru of dhana",
    Venus:   "flowing wealth, luxury, comforts",
    Moon:    "popular/business wealth (Moon+Mars = Chandra-Mangal Yoga)",
  },
  Health: {
    Sun:    "vitality, heart, bones, eyes",
    Moon:   "mind, fluids, mental health, hormones",
    Mars:   "blood, inflammation, accidents, surgery indicator",
    Saturn: "chronic conditions, joints, skeletal, aging",
  },
  Children: {
    Jupiter: "primary children karaka",
    Moon:    "fertility, motherhood readiness",
    Venus:   "reproductive system",
  },
  Education: {
    Mercury: "intellect, study capacity",
    Jupiter: "wisdom, higher learning, philosophy",
  },
  Property: {
    Mars:  "property karaka — land, real estate",
    Moon:  "home foundation, emotional peace",
    Venus: "vehicles, comforts, beauty in home",
  },
  Dasha:   {},
  General: {},
};

// ── BUILDERS ──────────────────────────────────────────────────────────────

// Strip [[wiki-link]] markup that's useful in KB but noisy in prompts.
const strip = (s) => (s || "").replace(/\[\[[^\]]+\]\]/g, (m) => {
  const inner = m.slice(2, -2);
  const colon = inner.indexOf(":");
  return colon >= 0 ? inner.slice(colon + 1).replace(/_/g, " ") : inner;
});

const buildReasoningFramework = () => {
  return `[REASONING FRAMEWORK — हर फलादेश के लिए इसी सूत्र का प्रयोग करें]
प्रेडिक्शन सूत्र: जन्म-कुंडली का वचन (40%) + दशा सक्रियता (30%) + गोचर ट्रिगर (20%) + वर्ग-कुंडली पुष्टि (10%)।
मूल सिद्धांत: जन्म-कुंडली में वचन के बिना — कोई दशा या गोचर घटना उत्पन्न नहीं कर सकता। केवल वचन भी, बिना दशा-गोचर alignment के, सुप्त संभावना रहता है।
विरोधाभास हल करने का क्रम: (१) बलवान ग्रह (dignity/Shadbala) जीतता है, (२) वर्तमान दशा-स्वामी उस काल में dominant है, (३) भाव-स्वामित्व मात्र placement से अधिक प्रबल है, (४) D9 विवाह की पुष्टि करती है, D10 कैरियर की।`;
};

const buildDomainHierarchy = (category) => {
  const key = CATEGORY_TO_DOMAIN[category];
  if (!key) return "";
  const d = predictionRulesKB.domain_priorities[key];
  if (!d) return "";

  const lines = d.priority_order.slice(0, 8).map((p) => {
    const factor = strip(p.factor);
    const detail = p.what_to_check ? ` — ${strip(p.what_to_check)}` : "";
    return `${p.rank}. ${factor}${detail}`;
  });

  let block = `[DOMAIN PRIORITY — read these IN ORDER for ${category} questions]\n${lines.join("\n")}`;

  if (d.key_yogas_to_check?.length) {
    block += `\nYogas to scan for: ${d.key_yogas_to_check.map(strip).join(", ")}`;
  }
  if (d.exception_rules?.length) {
    block += `\nException rules to honor:\n` +
      d.exception_rules.slice(0, 3).map((r) => `• ${strip(r)}`).join("\n");
  }
  return block;
};

const buildKarakaContext = (category) => {
  const k = DOMAIN_KARAKAS[category] || {};
  const entries = Object.entries(k);
  if (!entries.length) return "";
  return `[KEY KARAKAS for ${category}]\n` +
    entries.map(([planet, role]) => `• ${planet} — ${role}`).join("\n");
};

// Inject formal rules ONLY for yogas the chart-analyzer actually detected.
// Keeps the prompt slim and grounded in this chart, not generic theory.
const buildYogaReference = (detectedYogaNames = []) => {
  if (!detectedYogaNames.length) return "";

  const seen = new Set();
  const lookups = [];
  for (const name of detectedYogaNames) {
    const key = YOGA_NAME_TO_KB_KEY[name];
    if (!key || seen.has(key)) continue;
    const y = yogasKB.yogas[key];
    if (!y) continue;
    seen.add(key);
    lookups.push(y);
  }
  if (!lookups.length) return "";

  const sections = lookups.map((y) => {
    const lines = [`• ${strip(y.id)} (${y.sub_category}): ${strip(y.core_meaning)}`];
    if (y.activation)   lines.push(`  Activates during: ${strip(y.activation)}`);

    // Cancellation logic — critical for honest reads (e.g., Manglik bhanga)
    if (y.cancellation_rules_any_one?.length) {
      const cancels = y.cancellation_rules_any_one.slice(0, 4).map(strip).join("; ");
      lines.push(`  Cancels if ANY: ${cancels}`);
    } else if (y.cancellation?.length) {
      lines.push(`  Weakens if: ${y.cancellation.slice(0, 2).map(strip).join("; ")}`);
    } else if (Array.isArray(y.exceptions) && y.exceptions.length) {
      lines.push(`  Exception: ${strip(y.exceptions[0])}`);
    }
    return lines.join("\n");
  });

  return `[YOGA RULES — for yogas detected in THIS chart]\n${sections.join("\n\n")}`;
};

const buildVoiceInstructions = () => {
  return `[VOICE — फोरेंसिक स्वर]
स्वर: निष्पक्ष, निर्भीक, शास्त्रीय, deterministic। कोई सांत्वना नहीं, कोई motivational filler नहीं।
करें: हर वाक्य chart के specific तथ्य पर आधारित हो; deterministic भाषा प्रयोग करें ("होगा", "करेगा", "active है") — कोई "shayad / hoga / maybe" नहीं।
न करें: "संभावना है", "हो सकता है", "आप खास हैं", "चिंता मत करें", "सब ठीक होगा", "positive रहें"। ये शब्द absolutely forbidden हैं।
भाषा: शुद्ध हिंदी (देवनागरी)। तकनीकी नाम (planet names, yoga names, house numbers) यथावत रखें, व्याख्या हिंदी में।`;
};

// ── PUBLIC ENTRY ──────────────────────────────────────────────────────────
// Returns a single string ready to drop into the system prompt.
//   category          — from extractKeywords (Marriage, Career, ...)
//   detectedYogaNames — array of yoga.name strings from analyzeChart().yogas
const getKnowledgeContext = (category, detectedYogaNames = []) => {
  const blocks = [
    buildReasoningFramework(),
    buildDomainHierarchy(category),
    buildKarakaContext(category),
    buildYogaReference(detectedYogaNames),
    buildVoiceInstructions(),
  ].filter(Boolean);
  return blocks.join("\n\n");
};

module.exports = { getKnowledgeContext };
