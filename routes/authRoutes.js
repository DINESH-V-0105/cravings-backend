
const express = require("express");

const router = express.Router();

const {
    signup,
    login,
    getProfile
} = require("../controllers/authController");

const verifyToken = require("../middleware/authMiddleware");

// Signup
router.post("/signup", signup);

// Login
router.post("/login", login);

// Get user profile (Protected)
router.get("/profile", verifyToken, getProfile);

module.exports = router;
