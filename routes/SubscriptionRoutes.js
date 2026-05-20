const express = require("express");
const router = express.Router();
const { getSubscription, upgradePlan } = require("../controllers/subscriptionController");
const { protect } = require("../middleware/authMiddleware");

router.get("/", protect, getSubscription);
router.post("/upgrade", protect, upgradePlan);

module.exports = router;
