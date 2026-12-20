
const db = require("../config/db");

// Place Order API
const placeOrder = async (req, res) => {
    let connection;

    try {
        // Get logged-in user's ID
        const userId = req.user.userId;

        // Get database connection
        connection = await db.getConnection();

        // Start transaction
        await connection.beginTransaction();

        // 1. Fetch user's cart items and dish details
        const [cartItems] = await connection.query(
            `SELECT
                c.dish_id,
                d.dish_name,
                c.quantity,
                d.price,
                d.is_available,
                (c.quantity * d.price) AS subtotal
             FROM cart_items c
             JOIN dishes d ON c.dish_id = d.dish_id
             WHERE c.user_id = ?
             FOR UPDATE`,
            [userId]
        );

        // 2. Check whether cart is empty
        if (cartItems.length === 0) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "Your cart is empty!"
            });
        }

        // 3. Check dish availability
        const unavailableDish = cartItems.find(
            item => !item.is_available
        );

        if (unavailableDish) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: `${unavailableDish.dish_name} is currently unavailable`
            });
        }

        // 4. Calculate total amount
        const [totalResult] = await connection.query(
            `SELECT SUM(c.quantity * d.price) AS total_amount
             FROM cart_items c
             JOIN dishes d ON c.dish_id = d.dish_id
             WHERE c.user_id = ?`,
            [userId]
        );

        const totalAmount = totalResult[0].total_amount;

        // 5. Insert order into orders table
        const [orderResult] = await connection.query(
            `INSERT INTO orders (user_id, total_amount)
             VALUES (?, ?)`,
            [userId, totalAmount]
        );

        const orderId = orderResult.insertId;

        // 6. Insert individual dishes into order_items
        for (const item of cartItems) {
            await connection.query(
                `INSERT INTO order_items
                (order_id, dish_id, dish_name, quantity, unit_price, subtotal)
                VALUES (?, ?, ?, ?, ?, ?)`,
                [
                    orderId,
                    item.dish_id,
                    item.dish_name,
                    item.quantity,
                    item.price,
                    item.subtotal
                ]
            );
        }

        // 7. Clear user's cart
        await connection.query(
            `DELETE FROM cart_items WHERE user_id = ?`,
            [userId]
        );

        // 8. Save all database changes
        await connection.commit();

        // 9. Send success response
        return res.status(201).json({
            success: true,
            message: "Order placed successfully!",
            orderId: orderId,
            totalAmount: totalAmount,
            items: cartItems
        });

    } catch (error) {

        // Undo database changes if something fails
        if (connection) {
            await connection.rollback();
        }

        console.error("Place Order Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to place order"
        });

    } finally {

        // Release database connection
        if (connection) {
            connection.release();
        }
    }
};


const getOrderHistory = async (req, res) => {
    try {
        // Get logged-in user's ID
        const userId = req.user.userId;

        // Fetch orders, order items and dish images
        const [rows] = await db.query(
            `SELECT
                o.order_id,
                o.total_amount,
                o.status,
                o.created_at,
                oi.order_item_id,
                oi.dish_id,
                oi.dish_name,
                oi.quantity,
                oi.unit_price,
                oi.subtotal,
                d.image_url
             FROM orders o
             LEFT JOIN order_items oi
             ON o.order_id = oi.order_id
             LEFT JOIN dishes d
             ON oi.dish_id = d.dish_id
             WHERE o.user_id = ?
             ORDER BY o.created_at DESC`,
            [userId]
        );

        // Organize items under their respective orders
        const ordersMap = {};

        rows.forEach(row => {
            if (!ordersMap[row.order_id]) {
                ordersMap[row.order_id] = {
                    order_id: row.order_id,
                    total_amount: row.total_amount,
                    status: row.status,
                    created_at: row.created_at,
                    items: []
                };
            }

            if (row.order_item_id !== null) {
                ordersMap[row.order_id].items.push({
                    order_item_id: row.order_item_id,
                    dish_id: row.dish_id,
                    dish_name: row.dish_name,
                    quantity: row.quantity,
                    unit_price: row.unit_price,
                    subtotal: row.subtotal,
                    image_url: row.image_url
                });
            }
        });

        // Convert object into array
        const orders = Object.values(ordersMap);

        return res.status(200).json({
            success: true,
            message: "Order history fetched successfully!",
            orders: orders
        });

    } catch (error) {
        console.error("Order History Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch order history"
        });
    }
};


const getOrderDetails = async (req, res) => {
    try {
        // Get logged-in user's ID
        const userId = req.user.userId;

        // Get order ID from URL
        const orderId = Number(req.params.orderId);

        // Validate order ID
        if (!Number.isInteger(orderId) || orderId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });
        }

        // Fetch order and its items
        const [rows] = await db.query(
            `SELECT
                o.order_id,
                o.user_id,
                o.total_amount,
                o.status,
                o.created_at,
                oi.order_item_id,
                oi.dish_id,
                oi.dish_name,
                oi.quantity,
                oi.unit_price,
                oi.subtotal
             FROM orders o
             LEFT JOIN order_items oi
             ON o.order_id = oi.order_id
             WHERE o.order_id = ?
             AND o.user_id = ?`,
            [orderId, userId]
        );

        // Check whether order exists
        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        // Organize order information
        const order = {
            order_id: rows[0].order_id,
            total_amount: rows[0].total_amount,
            status: rows[0].status,
            created_at: rows[0].created_at,
            items: []
        };

        // Add individual dishes
        rows.forEach(row => {
            if (row.order_item_id !== null) {
                order.items.push({
                    order_item_id: row.order_item_id,
                    dish_id: row.dish_id,
                    dish_name: row.dish_name,
                    quantity: row.quantity,
                    unit_price: row.unit_price,
                    subtotal: row.subtotal
                });
            }
        });

        return res.status(200).json({
            success: true,
            message: "Order details fetched successfully!",
            order: order
        });

    } catch (error) {
        console.error("Get Order Details Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch order details"
        });
    }
};


// Cancel an order
const cancelOrder = async (req, res) => {
    try {
        const { orderId } = req.params;
        const userId = req.user.userId;

        // Check whether the order belongs to this user
        const [orders] = await db.query(
            "SELECT status FROM orders WHERE order_id = ? AND user_id = ?",
            [orderId, userId]
        );

        if (orders.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Order not found!"
            });
        }

        // Only Placed orders can be cancelled
        if (orders[0].status !== "Placed") {
            return res.status(400).json({
                success: false,
                message: "Only placed orders can be cancelled!"
            });
        }

        // Update order status in MySQL
        await db.query(
            "UPDATE orders SET status = 'Cancelled' WHERE order_id = ? AND user_id = ?",
            [orderId, userId]
        );

        return res.status(200).json({
            success: true,
            message: "Order cancelled successfully!"
        });

    } catch (error) {
        console.error("Cancel Order Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to cancel order."
        });
    }
};

module.exports = {
    placeOrder,
    getOrderHistory,
    getOrderDetails,
    cancelOrder
};
