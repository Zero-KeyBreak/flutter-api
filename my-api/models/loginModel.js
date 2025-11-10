const pool = require("../config/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const Login = {
  loginUsers: async (req, res) => {
    try {
      const SECRET_KEY = process.env.JWT_SECRET || "tansang";
      const { phone, password } = req.body;

      const [rows] = await pool.query(
        "SELECT * FROM users WHERE phone = ?",
        [phone]
      );

      // ✅ Kiểm tra xem user có tồn tại không
      if (rows.length === 0) {
        return res.status(401).json({ message: "Số điện thoại không tồn tại!" });
      }

      const users = rows[0];

      // ✅ So sánh mật khẩu
      const isMatch = await bcrypt.compare(password, users.password);
      if (!isMatch) {
        return res.status(401).json({ message: "Mật khẩu không đúng!" });
      }

      // ✅ Tạo token
      const token = jwt.sign(
        { id: users.user_id, username: users.username, phone: users.phone, cccd: users.cccd , stk: users.stk},
        SECRET_KEY,
        { expiresIn: "1d" }
      );

      // ✅ Phản hồi thành công
      return res.json({
        message: "Đăng nhập thành công!",
        token,
        user: {
          id: users.user_id,
          username : users.username,
          phone: users.phone,
          stk : users.stk,
          balance: users.balance,
          cccd: users.cccd,
        },
      });

    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "Lỗi server: " + error.message });
    }
  },
};

module.exports = Login;
