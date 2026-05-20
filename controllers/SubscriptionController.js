const Subscription = require("../models/Subscription");

// Plan config
const PLAN_CONFIG = {
  basic: { price: 0, durationMonths: 1 },
  premium: { price: 299, durationMonths: 3 },
  pro: { price: 599, durationMonths: 6 },
};

const calcEndDate = (months) => {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d;
};

// GET /api/subscription - Get current user's subscription (create default if none)
exports.getSubscription = async (req, res) => {
  try {
    let sub = await Subscription.findOne({ user: req.user._id }).populate("user", "fullName email avatar");

    if (!sub) {
      // Auto-create basic plan on first access
      await Subscription.create({
        user: req.user._id,
        plan: "basic",
        status: "active",
        price: 0,
        startDate: new Date(),
        endDate: calcEndDate(PLAN_CONFIG.basic.durationMonths),
      });
      sub = await Subscription.findOne({ user: req.user._id }).populate("user", "fullName email avatar");
    }

    // Auto-expire if endDate passed
    if (sub.status === "active" && sub.endDate && new Date() > sub.endDate && sub.plan !== "basic") {
      sub.status = "expired";
      await sub.save();
    }

    res.status(200).json({ success: true, subscription: sub });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error fetching subscription", error: error.message });
  }
};

// POST /api/subscription/upgrade - Upgrade to premium or pro
exports.upgradePlan = async (req, res) => {
  try {
    const { plan } = req.body;

    if (!["basic", "premium", "pro"].includes(plan)) {
      return res.status(400).json({ success: false, message: "Invalid plan" });
    }

    const config = PLAN_CONFIG[plan];

    const sub = await Subscription.findOneAndUpdate(
      { user: req.user._id },
      {
        plan,
        status: "active",
        price: config.price,
        startDate: new Date(),
        endDate: calcEndDate(config.durationMonths),
      },
      { upsert: true, new: true }
    ).populate("user", "fullName email avatar");

    res.status(200).json({ success: true, message: `Upgraded to ${plan} plan`, subscription: sub });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error upgrading plan", error: error.message });
  }
};
