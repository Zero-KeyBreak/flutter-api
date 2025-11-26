// models/dataTopupModel.js
const pool = require("../config/db");

const DataTopup = {
  // =========================
  // TẠO GIAO DỊCH NẠP DATA
  // =========================
  create: async (body) => {
    const conn = await pool.getConnection();

    try {
      const {
        user_id,
        phone_number,
        provider,      // 'VIETTEL' | 'MOBIFONE' | ...
        package_name,  // VD: 'Gói 1 ngày'
        data_amount,   // VD: '8GB'
        price,         // số tiền (string '10,000' hoặc number 10000)
        duration_days, // có thể null
      } = body;

      if (
        !user_id ||
        !phone_number ||
        !provider ||
        !package_name ||
        !data_amount ||
        price == null
      ) {
        throw new Error("Missing required fields");
      }

      // ép giá tiền về number
      const numericPrice = Number(
        typeof price === "string" ? price.replace(/[\.,]/g, "") : price
      );

      if (isNaN(numericPrice) || numericPrice <= 0) {
        throw new Error("Invalid price");
      }

      await conn.beginTransaction();

      // 1) Lấy user
      const [u] = await conn.query(
        "SELECT * FROM users WHERE user_id = ?",
        [user_id]
      );

      if (u.length === 0) throw new Error("User not found");

      const user = u[0];
      const before = Number(user.balance || 0);

      if (before < numericPrice) {
        throw new Error("Insufficient balance");
      }

      const after = before - numericPrice;

      // 2) Trừ tiền user
      await conn.query(
        "UPDATE users SET balance = ? WHERE user_id = ?",
        [after, user_id]
      );

      // 3) Tạo giao dịch trong transactions
      //  💥 LƯU Ý:
      //  - transfer_method: dùng 'INTERNAL' cho chắc chắn hợp lệ ENUM
      //  - transaction_type: dùng 'PAYMENT' (đã có trong ENUM, và đã được tính là OUT trong history)
      const [tx] = await conn.query(
        `
        INSERT INTO transactions (
          user_id,
          from_account,
          available_balance_before,
          transfer_method,
          to_account,
          amount,
          transaction_type,
          description,
          status,
          balance_after
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          user_id,
          user.stk,                          // from_account
          before,                            // available_balance_before
          "INTERNAL",                        // transfer_method (ENUM ok)
          phone_number,                      // to_account = số cần nạp
          numericPrice,                      // amount luôn DƯƠNG
          "PAYMENT",                         // transaction_type (ENUM ok)
          `Nạp data ${provider} - ${package_name} (${data_amount})`, // description
          "SUCCESS",
          after,
        ]
      );

      const transactionId = tx.insertId;

      // 4) Lưu vào data_topups
      const [result] = await conn.query(
        `
        INSERT INTO data_topups (
          transaction_id,
          user_id,
          phone_number,
          provider,
          package_name,
          data_amount,
          price,
          duration_days,
          status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          transactionId,
          user_id,
          phone_number,
          provider,
          package_name,
          data_amount,
          numericPrice,
          duration_days || null,
          "SUCCESS",
        ]
      );

      await conn.commit();

      return {
        success: true,
        data_topup_id: result.insertId,
        transaction_id: transactionId,
        balance_after: after,
      };
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  },

  // =========================
  // LỊCH SỬ NẠP DATA THEO USER
  // =========================
  history: async (userId) => {
    const [rows] = await pool.query(
      `
      SELECT 
        d.data_topup_id,
        d.transaction_id,
        d.phone_number,
        d.provider,
        d.package_name,
        d.data_amount,
        d.price,
        d.duration_days,
        d.status,
        d.created_at,

        t.balance_after,
        t.description
      FROM data_topups d
      LEFT JOIN transactions t
        ON d.transaction_id = t.transaction_id
      WHERE d.user_id = ?
      ORDER BY d.created_at DESC
      `,
      [userId]
    );

    return rows;
  },
};

module.exports = DataTopup;
