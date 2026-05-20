const { OAuth2Client } = require("google-auth-library");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

/**
 * @desc    Verify Google ID Token and login/signup user
 * @route   POST /api/auth/google
 * @access  Public
 */
const googleLogin = async (req, res) => {
  const { idToken } = req.body;

  if (!idToken) {
    return res.status(400).json({ message: "ID Token is required" });
  }

  try {
    // 1. Verify the Google ID Token
    const ticket = await client.verifyIdToken({
      idToken: idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const { sub: googleId, email, name, picture } = payload;

    if (!email) {
      return res.status(400).json({ message: "Google account must have an email" });
    }

    // 2. Find or create user
    // First, check by googleId
    let user = await User.findOne({ googleId });

    if (!user) {
      // If not found by googleId, check by email (maybe they signed up manually before)
      user = await User.findOne({ email });

      if (user) {
        // Link googleId to existing email account
        user.googleId = googleId;
        user.avatar = picture || user.avatar;
        await user.save({ validateBeforeSave: false });
      } else {
        // Register new user via Google
        user = await User.create({
          fullName: name,
          email: email,
          googleId: googleId,
          avatar: picture,
          isVerified: true, // Google accounts are pre-verified
        });
      }
    }

    // 3. Return user data and token
    if (user) {
      res.status(200).json({
        _id: user._id,
        name: user.fullName,
        email: user.email,
        avatar: user.avatar,
        token: generateToken(user._id),
      });
    } else {
      res.status(400).json({ message: "Invalid user data" });
    }
  } catch (error) {
    console.error("Google Auth Error:", error.message);
    res.status(401).json({ message: "Invalid Google Token" });
  }
};

module.exports = { googleLogin };
