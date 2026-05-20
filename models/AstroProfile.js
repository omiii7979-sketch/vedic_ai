const mongoose = require("mongoose");

// DASHAS SCHEMA
const dashaItemSchema = new mongoose.Schema({
  planet: { type: String },
  start_date: { type: String },
  end_date: { type: String },
  duration_years: { type: Number },
  is_current: { type: Boolean, default: false },
  description: { type: String },
  themes: [{ type: String }],
}, { _id: false });

// ANTARDASHAS SCHEMA
const antardashaItemSchema = new mongoose.Schema({
  planet: { type: String },
  start_date: { type: String },
  end_date: { type: String },
  duration_years: { type: Number },
  duration_months: { type: Number },
  is_current: { type: Boolean, default: false },
}, { _id: false });

// ASTRO PROFILE SCHEMA
const astroProfileSchema = new mongoose.Schema(
  {
    // AVATAR
    avatar: {
      type: String,
      default: "",
    },
    // USER
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // NAME
    name: {
      type: String,
      required: true,
      trim: true,
    },
    // GENDER
    gender: {
      type: String,
      enum: ["male", "female", "other"],
    },
    // DOB
    dob: {
      type: Date,
      required: true,
    },
    // TOB
    tob: {
      type: String,
      required: true,
    },
    // POB
    pob: {
      type: String,
      required: true,
    },

    // CHART STYLE
    chartStyle: {
      type: String,
      enum: ["North Indian", "South Indian"],
      default: "North Indian",
    },

    // APP LANGUAGE
    appLanguage: {
      type: String,
      enum: ["English", "Hindi", "Marathi"],
      default: "English",
    },

    // RASHI
    rashi: {
      type: String,
      trim: true,
      default: "N/A",
    },

    // NAKSHATRA
    nakshatra: {
      type: String,
      trim: true,
      default: "N/A",
    },

    // LAGNA
    lagna: {
      type: String,
      trim: true,
      default: "N/A",
    },

    // PLANETS
    planets: {
      sun: { type: String, default: "N/A" },
      moon: { type: String, default: "N/A" },
      mars: { type: String, default: "N/A" },
      mercury: { type: String, default: "N/A" },
      jupiter: { type: String, default: "N/A" },
      venus: { type: String, default: "N/A" },
      saturn: { type: String, default: "N/A" },
      rahu: { type: String, default: "N/A" },
      ketu: { type: String, default: "N/A" },
    },

    // DASHAS
    dasha: {
      currentMahadasha: { type: String, default: "N/A" },
      currentAntardasha: { type: String, default: "N/A" },
      mahadashaEndDate: { type: String, default: "N/A" },
      antardashaEndDate: { type: String, default: "N/A" },
      birthNakshatra: { type: mongoose.Schema.Types.Mixed, default: {} },
      dashaAtBirth: { type: mongoose.Schema.Types.Mixed, default: {} },
      currentPeriodNature: { type: mongoose.Schema.Types.Mixed, default: {} },
      dashaList: [dashaItemSchema],
      antardashaList: [antardashaItemSchema],
    },


    // ── NEW FIELDS FROM API ──

    planetsDetail: {
      type: mongoose.Schema.Types.Mixed,
      default: []
    },

    // ASCENDANT 
    ascendant: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },

    // SUN SIGN 
    sun_sign: {
      type: String,
      default: "N/A"
    },

    // AYANAMSA 
    ayanamsa: {
      type: String,
      default: "N/A"
    },

    // AYANAMSA VALUE
    ayanamsa_value: {
      type: Number,
      default: 0
    },
    // ──CALCULATION INFO ──
    calculation_info: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },

    // ── D CHARTS ──
    divisionalCharts: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    vargottamaPlanets: {
      type: [String],
      default: []
    },
    // Cloudinary URLs for each rendered chart image (D1..D60),
    // keyed by chart code (e.g. { D1: "https://...", D9: "..." }).
    // Populated by Python chart-rendering service after divisional data is fetched.
    chartUrls: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    // AI-generated personalized reports — 5 sections (lagna, marriage, career, health, remedies).
    // Generated on first GET /api/reports or POST /api/reports/regenerate.
    // Cached until user changes birth fields (dob/tob/pob).
    personalizedReports: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    personalizedReportsAt: {
      type: Date,
      default: null
    },

    // ── GOCHAR (TRANSIT) ──
    gochar: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    // Tracks last successful gochar fetch so we don't hit the astrology API
    // on every chat message. Refresh interval = 6h (configured in AiChatController).
    gocharFetchedAt: {
      type: Date,
      default: null
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("AstroProfile", astroProfileSchema);