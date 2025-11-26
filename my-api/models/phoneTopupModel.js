// models/phoneTopupModel.js
const pool = require("../config/db");

const PhoneTopup = {
  // Lấy tất cả giao dịch nạp điện thoại
  getAll: async (req, res) => {
    try {
      const [rows] = await pool.query(`
        SELECT 
          topup_id,
          transaction_id,
          user_id,
          phone_number,
          provider,
          amount,
          status,
          created_at
        FROM phone_topups 
        ORDER BY created_at DESC
      `);
      return res.status(200).json(rows);
    } catch (error) {
      console.error("Error fetching phone topups:", error);
      return res.status(500).json({ message: error.message });
    }
  },

  // Lấy theo ID
  getById: async (req, res) => {
    try {
      const [rows] = await pool.query(
        `SELECT 
          topup_id, transaction_id, user_id,  
          phone_number, provider, amount, status, created_at
         FROM phone_topups 
         WHERE topup_id = ?`,
        [req.params.id]
      );

      if (rows.length === 0) {
        return res.status(404).json({ message: "Phone topup not found" });
      }

      return res.status(200).json(rows[0]);
    } catch (error) {
      return res.status(500).json({ message: error.message });
    }
  },

  // ✅ Tạo topup: TRỪ TIỀN + GHI TRANSACTIONS + GHI PHONE_TOPUPS
  create: async (req, res) => {
    const conn = await pool.getConnection();
    try {
      const { user_id, phone_number, provider, amount, status } = req.body;

      if (!user_id || !phone_number || !provider || amount == null) {
        return res.status(400).json({ message: "Missing required fields" });
      }

      // Chuẩn hóa số tiền
      const numericAmount = Number(
        typeof amount === "string" ? amount.replace(/[\.,]/g, "") : amount
      );
      if (isNaN(numericAmount) || numericAmount <= 0) {
        return res.status(400).json({ message: "Invalid amount" });
      }

      await conn.beginTransaction();

      // 1️⃣ Lấy thông tin user
      const [userRows] = await conn.query(
        "SELECT * FROM users WHERE user_id = ?",
        [user_id]
      );
      if (userRows.length === 0) {
        throw new Error("User not found");
      }

      const user = userRows[0];
      const before = Number(user.balance || 0);

      if (before < numericAmount) {
        throw new Error("Insufficient balance");
      }

      const after = before - numericAmount;

      // 2️⃣ Cập nhật số dư user
      await conn.query(
        "UPDATE users SET balance = ? WHERE user_id = ?",
        [after, user_id]
      );

      // 3️⃣ Ghi vào bảng transactions
      //  - amount lưu DƯƠNG (check amount > 0 OK)
      //  - transaction_type = 'PAYMENT' để history hiểu là tiền ra
      //  - transfer_method dùng 'INTERNAL' (đã có trong DB, tránh lỗi truncate)
      const desc = `Nạp tiền điện thoại ${provider} - ${phone_number}`;

      const [txResult] = await conn.query(
        `
        INSERT INTO transactions (
          user_id,
          from_account,
          available_balance_before,
          transfer_method,
          to_account,
          to_phone,
          to_card_number,
          bank_code,
          amount,
          transaction_type,
          description,
          status,
          balance_after,
          reference_code,
          qr_id,
          wallet_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          user_id,
          user.stk,
          before,
          "INTERNAL",          // ✅ GIỮ NGUYÊN GIÁ TRỊ HỢP LỆ
          null,
          phone_number,
          null,
          null,
          numericAmount,       // ✅ dương
          "PAYMENT",           // ✅ historyByUser sẽ hiểu là 'out'
          desc,
          "SUCCESS",
          after,
          null,
          null,
          null,
        ]
      );

      const transactionId = txResult.insertId;

      // 4️⃣ Ghi vào phone_topups, có transaction_id
      const [topupResult] = await conn.query(
        `
        INSERT INTO phone_topups (
          transaction_id,
          user_id,
          phone_number,
          provider,
          amount,
          status
        ) VALUES (?, ?, ?, ?, ?, ?)
        `,
        [
          transactionId,
          user_id,
          phone_number,
          provider,
          numericAmount,
          status || "SUCCESS",
        ]
      );

      await conn.commit();

      return res.status(201).json({
        message: "Phone topup created successfully",
        topup_id: topupResult.insertId,
        transaction_id: transactionId,
        balance_after: after,
      });
    } catch (error) {
      await conn.rollback();
      console.error("Create topup error:", error);
      return res.status(500).json({ message: error.message });
    } finally {
      conn.release();
    }
  },

  // Cập nhật topup (status)
  update: async (req, res) => {
    try {
      const { status } = req.body;

      if (!status) {
        return res.status(400).json({ message: "Missing status field" });
      }

      const [result] = await pool.query(
        `UPDATE phone_topups SET status = ? WHERE topup_id = ?`,
        [status, req.params.id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Phone topup not found" });
      }

      return res
        .status(200)
        .json({ message: "Phone topup updated successfully" });
    } catch (error) {
      return res.status(500).json({ message: error.message });
    }
  },

  // Xóa topup
  delete: async (req, res) => {
    try {
      const [result] = await pool.query(
        "DELETE FROM phone_topups WHERE topup_id = ?",
        [req.params.id]
      );

      if (result.affectedRows === 0) {
        return res
          .status(404)
          .json({ message: "Phone topup not found" });
      }

      return res
        .status(200)
        .json({ message: "Phone topup deleted successfully" });
    } catch (error) {
      return res.status(500).json({ message: error.message });
    }
  },
};

module.exports = PhoneTopup;
