
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const dishesRoutes = require("./routes/dishesRoutes");
const cartRoutes = require("./routes/cartRoutes");
const orderRoutes = require("./routes/orderRoutes");
// 1. Create Express application FIRST
const app = express();

// 2. Middleware
app.use(cors({
    origin: [
        "http://localhost:5173",
        "https://cravings-frontend-omega.vercel.app"
    ]
}));

app.use(express.json());

// 5. Authentication routes
app.use("/api/auth", authRoutes);
app.use("/api/dishes", dishesRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);

// 3. Home route
app.get("/", (req, res) => {
    res.send("Cravings Backend is running!");
});

// 4. Database test route
app.get("/api/db-test", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT DATABASE() AS database_name"
        );

        res.status(200).json({
            success: true,
            message: "MySQL connected successfully!",
            database: rows[0].database_name
        });

    } catch (error) {
        console.error("Database error:", error);

        res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }
});



// 6. Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
