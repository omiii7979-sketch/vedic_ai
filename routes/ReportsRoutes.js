const express = require("express");
const router = express.Router();
const { getReports, regenerateReports } = require("../controllers/ReportsController");
const { protect } = require("../middleware/authMiddleware");

router.get("/", protect, getReports);
router.post("/regenerate", protect, regenerateReports);

module.exports = router;
