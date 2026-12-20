
const express = require("express");
const router = express.Router();

const {
    getAllDishes
} = require("../controllers/dishesController");

// GET all available dishes
router.get("/all", getAllDishes);

module.exports = router;
