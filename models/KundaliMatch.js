const mongoose = require("mongoose");

const gunaSchema = new mongoose.Schema({
  name: { type: String },
  score: { type: Number },
  max: { type: Number },
  status: { type: String },
  description: { type: String },
  aspect: { type: String },
}, { _id: false });

const manglikDetailSchema = new mongoose.Schema({
  is_manglik: { type: Boolean, default: false },
  severity: { type: String },
  mars_house_from_lagna: { type: Number },
  mars_house_from_moon: { type: Number },
  mars_house_from_venus: { type: Number },
  manglik_from_lagna: { type: Boolean },
  manglik_from_moon: { type: Boolean },
  manglik_from_venus: { type: Boolean },
  cancellation_factors: [{ type: String }],
  description: { type: String },
  mars_rashi: { type: String },
  mars_sidereal_longitude: { type: Number },
}, { _id: false });

const kundaliMatchSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },

  // Boy (logged-in user)
  boyName: { type: String, required: true },
  boyNakshatra: { type: String, default: "N/A" },
  boyNakshatraIdx: { type: Number },

  // Girl (partner)
  girlName: { type: String, required: true },
  girlDob: { type: String },
  girlTob: { type: String },
  girlPob: { type: String },
  girlNakshatra: { type: String, default: "N/A" },
  girlNakshatraIdx: { type: Number },
  girlCountryCode: { type: String, default: "IN" },

  // Result — existing fields
  score: { type: Number, required: true },
  maxScore: { type: Number, default: 36 },
  resultText: { type: String },
  gunas: [gunaSchema],
  doshas: {
    manglik: { type: String, default: "No" },
    nadiDosh: { type: Boolean, default: false },
  },
  strengths: [{ type: String }],
  challenges: [{ type: String }],

  // ── NEW fields from astrology-api.io ──
  percentage: { type: Number },
  verdict: { type: String },
  verdictDetail: { type: String },

  groomDetails: {
    nakshatra: { type: String },
    nakshatra_lord: { type: String },
    moon_sign: { type: String },
    gana: { type: String },
    nadi: { type: String },
  },
  brideDetails: {
    nakshatra: { type: String },
    nakshatra_lord: { type: String },
    moon_sign: { type: String },
    gana: { type: String },
    nadi: { type: String },
  },
  manglikAnalysis: {
    groom: { type: manglikDetailSchema },
    bride: { type: manglikDetailSchema },
    compatible: { type: Boolean, default: false },
    note: { type: String },
  },
  apiDoshas: [{ type: mongoose.Schema.Types.Mixed }],

}, { timestamps: true });

module.exports = mongoose.model("KundaliMatch", kundaliMatchSchema);