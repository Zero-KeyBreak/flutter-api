// models/userwalletModel.js
const pool = require("../config/db");

const UserWallet = {
  // Lấy tất cả ví đã liên kết
  getAll: async () => {
    const [rows] = await pool.query(`
      SELECT 
        user_wallet_id,
        user_id,
        wallet_id,
        linked_phone,
        account_name,
        linked_at,
        status
      FROM user_wallets
      ORDER BY linked_at DESC
    `);
    return rows;
  },

  // Lấy ví theo ID
  getById: async (id) => {
    const [rows] = await pool.query(
      `
      SELECT 
        user_wallet_id,
        user_id,
        wallet_id,
        linked_phone,
        account_name,
        linked_at,
        status
      FROM user_wallets
      WHERE user_wallet_id = ?
      `,
      [id]
    );

    return rows[0];
  },

  // Tạo liên kết ví mới
  create: async (data) => {
    const { user_id, wallet_id, linked_phone, account_name, status } = data;

    const [result] = await pool.query(
      `
      INSERT INTO user_wallets (
        user_id, wallet_id, linked_phone, account_name, status
      )
      VALUES (?, ?, ?, ?, ?)
    `,
      [user_id, wallet_id, linked_phone, account_name || null, status || "LINKED"]
    );

    return {
      id: result.insertId,
      ...data,
    };
  },

  // Update
  update: async (id, data) => {
    const { status, account_name, linked_phone } = data;

    const [result] = await pool.query(
      `
      UPDATE user_wallets
      SET status = ?, account_name = ?, linked_phone = ?
      WHERE user_wallet_id = ?
    `,
      [status, account_name, linked_phone, id]
    );

    return result.affectedRows;
  },

  // Xóa liên kết
  delete: async (id) => {
    const [result] = await pool.query(
      "DELETE FROM user_wallets WHERE user_wallet_id = ?",
      [id]
    );

    return result.affectedRows;
  },
};

module.exports = UserWallet;
