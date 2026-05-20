const mongoose = require("mongoose");

const subscriptionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      //   username: String,
      ref: "User",
      required: true,
      unique: true,
    },

    plan: {
      type: String,
      enum: ["basic", "premium", "pro"],
      default: "basic",
    },

    status: {
      type: String,
      enum: ["active", "expired", "cancelled"],
      default: "active",
    },

    price: {
      type: Number,
      default: 0, // Basic: 0, Premium: 299, Pro: 599
    },

    startDate: {
      type: Date,
      default: Date.now,
    },

    endDate: {
      type: Date, // Will be auto-calculated in the controller
      // Basic: +1 month, Premium: +3 months, Pro: +6 months
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Subscription", subscriptionSchema);
