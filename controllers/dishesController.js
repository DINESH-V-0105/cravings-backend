
const db = require("../config/db");

// GET ALL AVAILABLE DISHES
const getAllDishes = async (req, res) => {
    try {

        // 1. Fetch dishes from MySQL
        const [dishes] = await db.query(
            `SELECT
                d.dish_id,
                d.dish_name,
                d.description,
                d.price,
                d.image_url,
                d.rating,
                d.is_available,
                d.created_at,
                c.category_id,
                c.category_name
             FROM dishes d
             INNER JOIN categories c
             ON d.category_id = c.category_id
             WHERE d.is_available = 1
             ORDER BY d.dish_id ASC`
        );

        // 2. Send successful response
        return res.status(200).json({
            success: true,
            message: "Dishes fetched successfully",
            totalDishes: dishes.length,
            dishes: dishes
        });

    } catch (error) {

        // 3. Handle errors
        console.error("Fetch dishes error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch dishes"
        });
    }
};

module.exports = { getAllDishes };
