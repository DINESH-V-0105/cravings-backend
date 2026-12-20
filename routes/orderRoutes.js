const express = require("express");
const router = express.Router();

const {
    placeOrder,
    getOrderHistory,
    getOrderDetails,
    cancelOrder
} = require("../controllers/orderController");

const verifyToken = require("../middleware/authMiddleware");

// Place Order
router.post("/place", verifyToken, placeOrder);

// Get Order History
router.get("/history", verifyToken, getOrderHistory);

// Cancel Order
router.patch("/:orderId/cancel", verifyToken, cancelOrder);

// Get Single Order Details
router.get("/:orderId", verifyToken, getOrderDetails);

module.exports = router;