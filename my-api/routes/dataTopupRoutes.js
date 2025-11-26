// routes/dataTopupRoutes.js
const express = require("express");
const router = express.Router();
const DataTopup = require("../controllers/dataTopupController");

// Nạp data (trừ tiền + transaction + data_topups)
router.post("/datatopup", DataTopup.createDataTopup);

// Lịch sử nạp data theo user
router.get("/datatopup/history/:userId", DataTopup.getDataTopupHistory);

module.exports = router;
