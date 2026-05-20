const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      token = req.headers.authorization.split(" ")[1];
      
      if (!token || token === "null" || token === "undefined") {
        return res.status(401).json({ message: "Not authorized, invalid token format" });
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      req.user = await User.findById(decoded.id).select("-password");

      if (!req.user) {
        console.error(`Auth Error: User with ID ${decoded.id} not found`);
        return res.status(401).json({ message: "Not authorized, user not found" });
      }

      return next(); // Successfully authenticated
    } catch (error) {
      console.error("Token Verification Error:", error.message);
      const message = error.name === "TokenExpiredError" 
        ? "Not authorized, token expired" 
        : "Not authorized, token failed";
      return res.status(401).json({ message });
    }
  }

  if (!token) {
    return res.status(401).json({ message: "Not authorized, no token provided" });
  }
};

module.exports = { protect };
