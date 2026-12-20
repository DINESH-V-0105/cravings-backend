
const db = require("../config/db");

// GET CART ITEMS
const getCart = async (req, res) => {
    try {
        const userId = req.user.userId;

        const [cartItems] = await db.query(
            `SELECT
                ci.cart_item_id,
                ci.dish_id,
                ci.quantity,
                d.dish_name,
                d.price,
                d.image_url
             FROM cart_items ci
             JOIN dishes d ON ci.dish_id = d.dish_id
             WHERE ci.user_id = ?
             ORDER BY ci.cart_item_id DESC`,
            [userId]
        );

        return res.status(200).json({
            success: true,
            message: "Cart fetched successfully",
            cartItems
        });

    } catch (error) {
        console.error("Get cart error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch cart"
        });
    }
};


// ADD DISH TO CART
const addToCart = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { dish_id, quantity } = req.body;

        if (
            !Number.isInteger(Number(dish_id)) ||
            !Number.isInteger(Number(quantity)) ||
            Number(dish_id) <= 0 ||
            Number(quantity) <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid dish_id and quantity are required"
            });
        }

        const dishId = Number(dish_id);
        const dishQuantity = Number(quantity);

        const [dishes] = await db.query(
            `SELECT dish_id
             FROM dishes
             WHERE dish_id = ? AND is_available = 1`,
            [dishId]
        );

        if (dishes.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Dish not found or unavailable"
            });
        }

        await db.query(
            `INSERT INTO cart_items
                (user_id, dish_id, quantity)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE
                quantity = quantity + VALUES(quantity),
                updated_at = CURRENT_TIMESTAMP`,
            [userId, dishId, dishQuantity]
        );

        return res.status(200).json({
            success: true,
            message: "Dish added to cart successfully"
        });

    } catch (error) {
        console.error("Add to cart error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to add dish to cart"
        });
    }
};


// UPDATE CART QUANTITY
const updateCartItem = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { cart_item_id } = req.params;
        const { quantity } = req.body;

        if (
            !Number.isInteger(Number(cart_item_id)) ||
            Number(cart_item_id) <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid cart item ID"
            });
        }

        if (
            !Number.isInteger(Number(quantity)) ||
            Number(quantity) <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be a positive integer"
            });
        }

        const [result] = await db.query(
            `UPDATE cart_items
             SET quantity = ?,
                 updated_at = CURRENT_TIMESTAMP
             WHERE cart_item_id = ?
             AND user_id = ?`,
            [Number(quantity), Number(cart_item_id), userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Cart item not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Cart quantity updated successfully"
        });

    } catch (error) {
        console.error("Update cart error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update cart"
        });
    }
};


// REMOVE ONE CART ITEM
const removeCartItem = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { cart_item_id } = req.params;

        if (
            !Number.isInteger(Number(cart_item_id)) ||
            Number(cart_item_id) <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid cart item ID"
            });
        }

        const [result] = await db.query(
            `DELETE FROM cart_items
             WHERE cart_item_id = ? AND user_id = ?`,
            [Number(cart_item_id), userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Cart item not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Cart item removed successfully"
        });

    } catch (error) {
        console.error("Remove cart error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};


// CLEAR ENTIRE CART
const clearCart = async (req, res) => {
    try {
        const userId = req.user.userId;

        await db.query(
            `DELETE FROM cart_items
             WHERE user_id = ?`,
            [userId]
        );

        return res.status(200).json({
            success: true,
            message: "Cart cleared successfully"
        });

    } catch (error) {
        console.error("Clear cart error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to clear cart"
        });
    }
};


// EXPORT ALL FUNCTIONS
module.exports = {
    getCart,
    addToCart,
    updateCartItem,
    removeCartItem,
    clearCart
};
