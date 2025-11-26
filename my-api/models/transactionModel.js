// models/transactionModel.js
const pool = require("../config/db");

const Transaction = {
  // ================================
  // Lấy tất cả giao dịch
  // ================================
  getAll: async () => {
    const [rows] = await pool.query(
      "SELECT * FROM transactions ORDER BY created_at DESC"
    );
    return rows;
  },

  // ================================
  // LỊCH SỬ GIAO DỊCH THEO USER ID
  // (trả về amount ĐÃ CÓ DẤU cho Flutter)
  // ================================
  historyByUser: async (userId) => {
    const [rows] = await pool.query(
      `
      SELECT 
        transaction_id AS id,
        created_at AS date,
        description,

        CASE 
          WHEN transaction_type IN ('WITHDRAW', 'PAYMENT', 'TRANSFER') 
            THEN -amount
          ELSE amount
        END AS amount,

        balance_after AS balance,

        CASE 
          WHEN transaction_type IN ('WITHDRAW', 'PAYMENT', 'TRANSFER') 
            THEN 'out'
          ELSE 'in'
        END AS type

      FROM transactions
      WHERE user_id = ?
      ORDER BY created_at DESC
      `,
      [userId]
    );

    return rows;
  },

  // ================================
  // GET BY ID
  // ================================
  getById: async (id) => {
    const [rows] = await pool.query(
      "SELECT * FROM transactions WHERE transaction_id = ?",
      [id]
    );
    if (rows.length === 0) throw new Error("Transaction not found");
    return rows[0];
  },

  // ================================
  // TẠO GIAO DỊCH (TRỪ / CỘNG)
  // ================================
  create: async (body) => {
    const conn = await pool.getConnection();

    try {
      const {
        user_id,
        from_account,
        to_account,
        to_phone,
        to_card_number,
        bank_code,
        amount,
        transfer_method,
        transaction_type, // thường là 'TRANSFER'
        description,
      } = body;

      // --------- Validate cơ bản ----------
      if (!user_id || !from_account || amount == null) {
        throw new Error("Missing required fields");
      }

      const numericAmount = Number(
        typeof amount === "string" ? amount.replace(/,/g, "") : amount
      );
      if (isNaN(numericAmount) || numericAmount <= 0) {
        throw new Error("Invalid amount (must > 0)");
      }

      await conn.beginTransaction();

      // 1. Lấy người gửi
      const [senderRows] = await conn.query(
        "SELECT * FROM users WHERE user_id = ? AND stk = ?",
        [user_id, from_account]
      );
      if (senderRows.length === 0) throw new Error("Sender not found");

      const sender = senderRows[0];
      const beforeSender = Number(sender.balance || 0);

      if (beforeSender < numericAmount) {
        throw new Error("Insufficient balance");
      }

      // 2. Tìm người nhận (nếu có trong hệ thống)
      let receiver = null;

      if (to_account) {
        const [rx] = await conn.query("SELECT * FROM users WHERE stk = ?", [
          to_account,
        ]);
        if (rx.length > 0) receiver = rx[0];
      }

      if (!receiver && to_phone) {
        const [rx] = await conn.query("SELECT * FROM users WHERE phone = ?", [
          to_phone,
        ]);
        if (rx.length > 0) receiver = rx[0];
      }

      // ====== XỬ LÝ NGƯỜI GỬI (TRỪ TIỀN) ======
      const afterSender = beforeSender - numericAmount;

      // 3. Cập nhật số dư người gửi
      await conn.query(
        "UPDATE users SET balance = ? WHERE user_id = ?",
        [afterSender, sender.user_id]
      );

      // 4. LƯU GIAO DỊCH CHO NGƯỜI GỬI
      const [senderResult] = await conn.query(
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
          sender.user_id,
          from_account,
          beforeSender,
          transfer_method || "INTERNAL",
          receiver ? receiver.stk : to_account,
          to_phone,
          to_card_number,
          bank_code || null,
          numericAmount,                  // ✅ lưu dương trong DB
          transaction_type || "TRANSFER", // thường là TRANSFER
          description || "",
          "SUCCESS",
          afterSender,
          null,
          null,
          null,
        ]
      );

      // ====== XỬ LÝ NGƯỜI NHẬN (CỘNG TIỀN) ======
      if (receiver) {
        const beforeReceiver = Number(receiver.balance || 0);
        const afterReceiver = beforeReceiver + numericAmount;

        // 5. Cập nhật số dư người nhận
        await conn.query(
          "UPDATE users SET balance = ? WHERE user_id = ?",
          [afterReceiver, receiver.user_id]
        );

        // 6. Lưu giao dịch CHO NGƯỜI NHẬN
        //    transaction_type = 'DEPOSIT' ⇒ historyByUser sẽ trả amount DƯƠNG
        await conn.query(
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
            receiver.user_id,
            sender.stk,                 // từ tài khoản người gửi
            beforeReceiver,
            transfer_method || "INTERNAL",
            receiver.stk,
            receiver.phone,
            null,
            bank_code || null,
            numericAmount,              // vẫn dương
            "DEPOSIT",                  // 🔥 quan trọng
            description || "Nhận tiền chuyển khoản",
            "SUCCESS",
            afterReceiver,
            null,
            null,
            null,
          ]
        );
      }

      await conn.commit();

      return {
        success: true,
        transaction_id: senderResult.insertId,
        balance_after: afterSender,
      };
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  },
};

module.exports = Transaction;
