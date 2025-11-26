// routes/userwalletRoutes.js
const express = require("express");
const router = express.Router();
const UserWalletController = require("../controllers/userwalletController");

// GET all
router.get("/userwallet", UserWalletController.getAllUserWallets);

// GET by ID
router.get("/userwallet/:id", UserWalletController.getUserWalletById);

// POST
router.post("/userwallet", UserWalletController.createUserWallet);

// UPDATE
router.put("/userwallet/:id", UserWalletController.updateUserWallet);

// DELETE
router.delete("/userwallet/:id", UserWalletController.deleteUserWallet);

module.exports = router;
