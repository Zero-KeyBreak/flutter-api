// controllers/transactionController.js
const Transaction = require("../models/transactionModel");

// Lấy tất cả
exports.getTransactions = async (req, res) => {
  try {
    const rows = await Transaction.getAll();
    res.status(200).json(rows);
  } catch (e) {
    console.error("getTransactions error:", e);
    res.status(500).json({ message: e.message });
  }
};

// Lịch sử theo user
exports.getHistoryByUser = async (req, res) => {
  try {
    const rows = await Transaction.historyByUser(req.params.userId);

    res.status(200).json({
      success: true,
      transactions: rows,
    });
  } catch (e) {
    console.error("getHistoryByUser error:", e);
    res.status(500).json({ message: e.message });
  }
};

// Lấy theo ID
exports.getTransactionById = async (req, res) => {
  try {
    const row = await Transaction.getById(req.params.id);
    res.status(200).json(row);
  } catch (e) {
    console.error("getTransactionById error:", e);
    res.status(500).json({ message: e.message });
  }
};

// Tạo giao dịch
exports.postTransaction = async (req, res) => {
  try {
    console.log("POST /transactions body:", req.body);
    const result = await Transaction.create(req.body);
    res.status(201).json(result);
  } catch (e) {
    console.error("postTransaction error:", e);
    res.status(400).json({ message: e.message });
  }
};
