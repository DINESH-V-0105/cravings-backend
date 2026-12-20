
const db = require("../config/db");
const bcrypt = require("bcryptjs");

// USER SIGNUP
const signup = async (req, res) => {
    try {
        // 1. Get data from frontend
        const { firstname, lastname, email, password } = req.body;

        // 2. Check required fields
        if (!firstname || !lastname || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        // 3. Validate email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(email)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email"
            });
        }

        // 4. Check password length
        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters"
            });
        }

        // 5. Check whether email already exists
        const [existingUser] = await db.query(
            "SELECT user_id FROM users WHERE email = ?",
            [email.trim().toLowerCase()]
        );

        if (existingUser.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        // 6. Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // 7. Insert user into database
        const [result] = await db.query(
            `INSERT INTO users
            (firstname, lastname, email, password)
            VALUES (?, ?, ?, ?)`,
            [
                firstname.trim(),
                lastname.trim(),
                email.trim().toLowerCase(),
                hashedPassword
            ]
        );

        // 8. Send success response
        return res.status(201).json({
            success: true,
            message: "Registration successful!",
            userId: result.insertId
        });

    } catch (error) {
        console.error("Signup error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

const jwt = require("jsonwebtoken");

// USER LOGIN
const login = async (req, res) => {
    try {
        // 1. Get email and password
        const { email, password } = req.body;

        // 2. Validate fields
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        // 3. Find user in database
        const [users] = await db.query(
            "SELECT * FROM users WHERE email = ?",
            [email.trim().toLowerCase()]
        );

        // 4. Check whether user exists
        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const user = users[0];

        // 5. Compare passwords
        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // 6. Generate JWT token
        const token = jwt.sign(
            { userId: user.user_id },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
        );

        // 7. Send response
        return res.status(200).json({
            success: true,
            message: "Login successful!",
            token: token,
            user: {
                userId: user.user_id,
                firstname: user.firstname,
                lastname: user.lastname,
                email: user.email
            }
        });

    } catch (error) {
        console.error("Login error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

const getProfile = async (req, res) => {
    try {
        // 1. Get user ID from verified JWT
        const userId = req.user.userId;

        // 2. Find user in MySQL
        const [users] = await db.query(
            `SELECT
                user_id,
                firstname,
                lastname,
                email,
                created_at
             FROM users
             WHERE user_id = ?`,
            [userId]
        );

        // 3. Check whether user exists
        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        // 4. Return user profile
        return res.status(200).json({
            success: true,
            message: "Profile fetched successfully",
            user: users[0]
        });

    } catch (error) {
        console.error("Profile error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};



module.exports = { signup, login, getProfile };
