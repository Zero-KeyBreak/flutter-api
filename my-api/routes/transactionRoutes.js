// routes/transactionRoutes.js
const express = require("express");
const router = express.Router();
const controller = require("../controllers/transactionController");

// Tất cả giao dịch
router.get("/transactions", controller.getTransactions);

// Lịch sử giao dịch theo user
router.get("/history/:userId", controller.getHistoryByUser);

// Lấy theo ID
router.get("/transactions/:id", controller.getTransactionById);

// Tạo giao dịch
router.post("/transactions", controller.postTransaction);

module.exports = router;
