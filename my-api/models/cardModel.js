// models/cardModel.js
const pool = require("../config/db");

function generateCardNumber() {
  const random = Math.floor(100000000000 + Math.random() * 900000000000);
  return "9704" + random.toString().padStart(12, "0");
}

const Card = {
  getCard: async (req, res) => {
    try {
      const userId = req.query.user_id;   // lấy ?user_id=...

      let rows;
      if (userId) {
        // 🔥 Mỗi user chỉ thấy thẻ của mình
        [rows] = await pool.query(
          "SELECT * FROM card WHERE user_id = ?",
          [userId]
        );
      } else {
        // Nếu không truyền user_id thì trả tất cả (admin dùng)
        [rows] = await pool.query("SELECT * FROM card");
      }

      const formattedRows = rows.map((card) => ({
        ...card,
        issue_date: card.issue_date
          ? new Date(card.issue_date).toLocaleDateString("en-CA", {
              timeZone: "Asia/Ho_Chi_Minh",
            })
          : null,
        expiry_date: card.expiry_date
          ? new Date(card.expiry_date).toLocaleDateString("en-CA", {
              timeZone: "Asia/Ho_Chi_Minh",
            })
          : null,
      }));

      return res.status(200).json(formattedRows);
    } catch (error) {
      return res.status(500).json({ message: error.message });
    }
  },

  getCardById: async (req, res) => {
    try {
      const [rows] = await pool.query(
        "SELECT * FROM card WHERE id_card = ?",
        [req.params.id]
      );

      if (rows.length === 0) {
        return res.status(404).json({ message: "Card not found" });
      }

      return res.status(200).json(rows[0]);
    } catch (error) {
      return res.status(500).json({ message: error.message });
    }
  },

  // ✅ tạo thẻ – nhận image từ client
  createCard: async (req, res) => {
    try {
      let {
        number_card,
        issue_date,
        expiry_date,
        card_type,
        user_id,
        image,           // <- path asset từ Flutter gửi lên
      } = req.body;

      number_card = number_card || generateCardNumber();
      issue_date = issue_date || new Date();
      expiry_date = expiry_date || new Date();

      const [result] = await pool.query(
        `INSERT INTO card 
          (number_card, issue_date, expiry_date, card_type, user_id, image) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [number_card, issue_date, expiry_date, card_type, user_id, image]
      );

      return res.status(200).json({
        message: "Card created successfully",
        id_card: result.insertId,
      });
    } catch (error) {
      return res.status(500).json({ message: error.message });
    }
  },

  updateCard: async (req, res) => {
    try {
      let { number_card, issue_date, expiry_date, card_type } = req.body;
      const id = req.params.id;

      issue_date = issue_date || new Date();
      expiry_date = expiry_date || new Date();

      const [result] = await pool.query(
        "UPDATE card SET number_card = ?, issue_date = ?, expiry_date = ?, card_type = ? WHERE id_card = ?",
        [number_card, issue_date, expiry_date, card_type, id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Card not found" });
      }

      return res.status(200).json({ message: "Card updated successfully" });
    } catch (error) {
      return res.status(500).json({ message: error.message });
    }
  },

  deleteCard: async (req, res) => {
    try {
      const [result] = await pool.query(
        "DELETE FROM card WHERE id_card = ?",
        [req.params.id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Card not found" });
      }

      return res.status(200).json({ message: "Card deleted successfully" });
    } catch (error) {
      return res.status(500).json({ message: error.message });
    }
  },
};

module.exports = Card;
