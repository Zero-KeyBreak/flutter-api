// models/userModel.js
const pool = require("../config/db");
const bcrypt = require("bcrypt");

const User = {
  getUser: async (req, res) => {
    try {
      const [rows] = await pool.query(
        "SELECT user_id, username, stk, cccd, balance, phone FROM users"
      );
      return res.status(200).json(rows);
    } catch (error) {
      return res.status(500).json({ message: error.message });
    }
  },

  getById: async (req, res) => {
    try {
      const [rows] = await pool.query(
        "SELECT user_id, username, stk, cccd, balance, phone FROM users WHERE user_id = ?",
        [req.params.id]
      );

      if (rows.length === 0)
        return res.status(404).json({ message: "User not found" });

      return res.status(200).json(rows[0]);
    } catch (error) {
      return res.status(500).json({ message: error.message });
    }
  },

  // 🔍 tìm theo stk / phone (dùng cho chuyển tiền)
  searchUser: async (req, res) => {
    try {
      const keyword = req.query.keyword;

      if (!keyword) {
        return res.status(400).json({ message: "Missing keyword" });
      }

      const [rows] = await pool.query(
        "SELECT user_id, username, stk, cccd, balance, phone FROM users WHERE stk = ? OR phone = ?",
        [keyword, keyword]
      );

      if (rows.length === 0) {
        return res.status(404).json({ message: "User not found" });
      }

      return res.status(200).json(rows[0]);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: error.message });
    }
  },

  postUser: async (req, res) => {
    try {
      const { username, stk, phone, password, cccd } = req.body;

      if (!username || !stk || !phone || !password || !cccd)
        return res.status(400).json({ message: "Missing fields" });

      const hashPassword = await bcrypt.hash(password, 10);

      const [result] = await pool.query(
        "INSERT INTO users (username, stk, phone, password, cccd) VALUES (?, ?, ?, ?, ?)",
        [username, stk, phone, hashPassword, cccd]
      );

      return res.status(201).json({
        message: "User created",
        user_id: result.insertId,
      });
    } catch (error) {
      return res.status(500).json({ message: error.message });
    }
  },

  updateUser: async (req, res) => {
    try {
      const { username, phone, cccd } = req.body;
      const id = req.params.id;

      const [result] = await pool.query(
        "UPDATE users SET username = ?, phone = ?, cccd = ? WHERE user_id = ?",
        [username, phone, cccd, id]
      );

      if (result.affectedRows === 0)
        return res.status(404).json({ message: "User not found" });

      return res.status(200).json({ message: "User updated" });
    } catch (error) {
      return res.status(500).json({ message: error.message });
    }
  },

  deleteUser: async (req, res) => {
    try {
      const id = req.params.id;

      const [result] = await pool.query(
        "DELETE FROM users WHERE user_id = ?",
        [id]
      );

      if (result.affectedRows === 0)
        return res.status(404).json({ message: "User not found" });

      return res.status(200).json({ message: "User deleted" });
    } catch (error) {
      return res.status(500).json({ message: error.message });
    }
  },

  // ⭐ THÊM: ĐỔI MẬT KHẨU
  // Body FE gửi: { old_password: "...", new_password: "..." }
  updatePassword: async (req, res) => {
    try {
      const userId = req.params.id;

      // hỗ trợ cả old_password/new_password hoặc oldPassword/newPassword
      const {
        old_password,
        new_password,
        oldPassword,
        newPassword,
      } = req.body;

      const currentPassword = old_password || oldPassword;
      const nextPassword = new_password || newPassword;

      if (!currentPassword || !nextPassword) {
        return res
          .status(400)
          .json({ message: "Missing old_password or new_password" });
      }

      // 1. Lấy user + password hash
      const [rows] = await pool.query(
        "SELECT password FROM users WHERE user_id = ?",
        [userId]
      );

      if (rows.length === 0) {
        return res.status(404).json({ message: "User not found" });
      }

      const user = rows[0];

      // 2. So sánh mật khẩu cũ
      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) {
        return res.status(400).json({ message: "Mật khẩu cũ không đúng" });
      }

      // 3. Hash mật khẩu mới
      const hashed = await bcrypt.hash(nextPassword, 10);

      // 4. Cập nhật
      const [result] = await pool.query(
        "UPDATE users SET password = ? WHERE user_id = ?",
        [hashed, userId]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "User not found" });
      }

      return res.status(200).json({ message: "Password updated successfully" });
    } catch (error) {
      console.error("updatePassword error:", error);
      return res.status(500).json({ message: error.message });
    }
  },
};

module.exports = User;
