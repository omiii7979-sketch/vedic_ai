const express = require("express");
const router = express.Router();
const {
  calculateMatch,
  saveMatch,
  getHistory,
  getMatchById,
  deleteMatch,
} = require("../controllers/KundaliMatchController");
const { protect } = require("../middleware/authMiddleware");

// POST  /api/kundali-match/calculate  → run guna milan algorithm
router.post("/calculate", protect, calculateMatch);

// POST  /api/kundali-match/save       → persist result to DB
router.post("/save", protect, saveMatch);

// GET   /api/kundali-match/history    → all saved matches for user
router.get("/history", protect, getHistory);

// GET   /api/kundali-match/:id        → single match full detail
router.get("/:id", protect, getMatchById);

// DELETE /api/kundali-match/:id       → remove a saved match
router.delete("/:id", protect, deleteMatch);

module.exports = router;
