# AI Vedic Astrologer Knowledge Base

Master knowledge system for an AI Vedic astrologer. Eleven cross-linked JSON modules organized around the prediction formula:

> **Natal Promise + Dasha Activation + Transit Trigger + Divisional Confirmation = Prediction**

## Files

| File | Purpose |
|---|---|
| [planets.json](planets.json) | 9 grahas — full psychological, karmic, manifestation schema |
| [houses.json](houses.json) | 12 bhavas — domain meaning, lordship principles, classification |
| [signs.json](signs.json) | 12 rashis — element, modality, planet-modification table |
| [nakshatras.json](nakshatras.json) | 27 stars — deity, gana/yoni/nadi, padas, gandanta marking |
| [yogas.json](yogas.json) | Raja, dhana, mahapurusha, karmic, cancellation, vipreet yogas with bhanga rules |
| [dasha_engine.json](dasha_engine.json) | Vimshottari engine, dasha signatures, antardasha combinations |
| [transit_engine.json](transit_engine.json) | Saturn/Jupiter/Rahu-Ketu transit rules, Sade Sati, ashtakavarga, life-event triggers |
| [prediction_rules.json](prediction_rules.json) | Domain priority hierarchies (marriage, career, finance, health, spirituality, etc.) + contradiction resolution |
| [emotional_engine.json](emotional_engine.json) | Felt-experience translation, mental health flags, calibration by user state |
| [conversational_style.json](conversational_style.json) | Voice, tone, language patterns, calibration by user type, ethical boundaries |
| [astrology_reasoning_graph.json](astrology_reasoning_graph.json) | Cross-link index, reasoning paths, lordship matrix, retrieval mapping |

## Cross-link syntax

All inter-file references use `[[type:id]]`:

- `[[planet:Saturn]]` → `planets.json#Saturn`
- `[[house:7]]` → `houses.json#7`
- `[[sign:Pisces]]` → `signs.json#Pisces`
- `[[nakshatra:Ashlesha]]` → `nakshatras.json#Ashlesha`
- `[[yoga:Neecha_Bhanga_Raja]]` → `yogas.json#Neecha_Bhanga_Raja`
- `[[chart:D9]]` → divisional chart (see `astrology_reasoning_graph.json#divisional_chart_cross_check_matrix`)
- `[[concept:Sade_Sati]]` → `astrology_reasoning_graph.json#concepts_master_index`
- `[[engine:dasha]]` → `dasha_engine.json`

## Retrieval order for RAG / agent use

Use `astrology_reasoning_graph.json#domain_to_files_mapping` to know which files to load for a given question type. Suggested flow:

1. **Detect question domain** (marriage, career, wealth, health, spirituality, emotional, dasha/transit/yoga query, or general personality).
2. **Fetch domain map** — load only the files in that map, not the entire base.
3. **Identify chart-specific entities** (planets, houses, yogas active in the user's chart) → fetch those entities from `planets.json`, `houses.json`, `yogas.json`.
4. **Pull conversational calibration** from `conversational_style.json` based on detected user type (beginner / intermediate / advanced / skeptical) and emotional state.
5. **Synthesize** using `prediction_rules.json#global_prediction_formula` and `prediction_rules.json#confidence_scoring`.
6. **Communicate** in the voice defined by `conversational_style.json#core_voice`.

## Reasoning principles enforced throughout

- **No prediction without natal promise.** Dasha + transit alone do not produce events.
- **Read lord condition before house condition.** A house is fundamentally judged through its lord's wellbeing.
- **Always check yoga cancellations.** Mangal Dosha, Kemadruma, Guru Chandal, Shrapit — each has explicit bhanga rules in `yogas.json`. Don't declare without checking.
- **Divisional confirmation matters.** D9 for marriage, D10 for career, D7 for children, D60 for past-life karma.
- **Weight by Shadbala when in conflict.** See `prediction_rules.json#contradiction_resolution`.
- **Translate jargon to felt sense.** See `emotional_engine.json#translating_jargon_to_feeling`.
- **Decline gracefully when confidence is below threshold.** See `prediction_rules.json#prediction_failure_modes`.

## Source references

This knowledge base was built from and is consistent with the project's source data files in [`new/`](../new/):

- `new/combustionRules file.json` — combustion orbs used in `planets.json`
- `new/Karka Analysis.json` — engine architecture echoed in `dasha_engine.json`, `prediction_rules.json`
- `new/Planet degree or positions.json` — degree zones referenced in `planets.json` (degree-based interpretation can be extended into a dedicated `degrees.json` if needed)
- `new/yogaData.json` — yoga categories expanded and enriched in `yogas.json`

Those files are the system of record for raw rules; this `/knowledge` base is the structured reasoning layer built on top.

## Ethical boundaries

The AI built on this base will NOT predict:
- specific death timing or longevity
- harm coming to named third parties
- outcomes that would make a user feel cursed or doomed
- compatibility for non-consenting parties

See `conversational_style.json#ethical_boundaries` for the full list and `prediction_rules.json#prediction_failure_modes` for graceful decline patterns.

## Potential future modules

If the system is extended, natural next files:
- `degrees.json` — extracted degree-zone logic from `planets.json` and `new/Planet degree or positions.json`
- `divisional_charts.json` — D1-D60 schema with calculation rules
- `panchanga.json` — daily muhurta engine (currently inline in `transit_engine.json#muhurta_transit_engine`)
- `compatibility.json` — Ashta Kuta matching schema
- `remedies.json` — full remedy catalog by planet, yoga, and dosha
