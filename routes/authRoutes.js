const express = require("express");
const router = express.Router();
const { registerUser, loginUser, forgotPassword, resetPassword, verifyOTP, resetPasswordWithOTP } = require("../controllers/authController");
const { googleLogin } = require("../controllers/googleAuthController");

router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/google", googleLogin);
router.post("/forgot-password", forgotPassword);
router.post("/verify-otp", verifyOTP);
router.post("/reset-password-otp", resetPasswordWithOTP);
router.post("/reset-password/:token", resetPassword);

module.exports = router;
