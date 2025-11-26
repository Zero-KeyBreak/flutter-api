// controllers/dataTopupController.js
const DataTopup = require("../models/dataTopupModel");

// Tạo nạp data (trừ tiền + tạo transaction + lưu data_topups)
exports.createDataTopup = async (req, res) => {
  try {
    const result = await DataTopup.create(req.body);
    return res.status(201).json(result);
  } catch (error) {
    console.error("createDataTopup error:", error);
    return res.status(400).json({ message: error.message });
  }
};

// Lịch sử nạp data theo user
exports.getDataTopupHistory = async (req, res) => {
  try {
    const userId = req.params.userId;
    const rows = await DataTopup.history(userId);
    return res.status(200).json({ success: true, history: rows });
  } catch (error) {
    console.error("getDataTopupHistory error:", error);
    return res.status(500).json({ message: error.message });
  }
};
