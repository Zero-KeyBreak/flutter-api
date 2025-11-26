// routes/userRoutes.js
const express = require("express");
const router = express.Router();
const Users = require("../controllers/userController");

// 1. Lấy tất cả user
router.get('/user', Users.getUsers);

// 2. 🔍 TÌM KIẾM THEO stk / phone
router.get('/user/search', Users.searchUser);

// 3. Lấy user theo ID
router.get('/user/:id', Users.getUsersById);

// 4. Tạo user
router.post('/user', Users.postUsers);

// 5. Cập nhật user (thông tin chung)
router.put('/user/:id', Users.updateUsers);

// 6. Xóa user
router.delete('/user/:id', Users.deleteUsers);

// 7. ⭐ ĐỔI MẬT KHẨU
// body: { old_password: "...", new_password: "..." }
router.put('/user/:id/password', Users.updatePassword);

module.exports = router;
