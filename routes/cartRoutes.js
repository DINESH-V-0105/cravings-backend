
const express = require("express");
const router = express.Router();

const {
    getCart,
    addToCart,
    updateCartItem,
    removeCartItem,
    clearCart
} = require("../controllers/cartController");

const verifyToken = require("../middleware/authMiddleware");

// Get cart
router.get("/", verifyToken, getCart);

// Add dish
router.post("/", verifyToken, addToCart);

// Update quantity
router.patch("/:cart_item_id", verifyToken, updateCartItem);

// Clear entire cart
router.delete("/", verifyToken, clearCart);

// Remove individual item
router.delete("/:cart_item_id", verifyToken, removeCartItem);

module.exports = router;
