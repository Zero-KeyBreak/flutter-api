// controllers/userwalletController.js
const UserWallet = require("../models/userwalletModel");

exports.getAllUserWallets = async (req, res) => {
  try {
    const rows = await UserWallet.getAll();
    res.status(200).json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getUserWalletById = async (req, res) => {
  try {
    const row = await UserWallet.getById(req.params.id);

    if (!row) {
      return res.status(404).json({ message: "User wallet not found" });
    }

    res.status(200).json(row);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createUserWallet = async (req, res) => {
  try {
    const result = await UserWallet.create(req.body);
    res.status(201).json({
      message: "Wallet linked successfully",
      data: result,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateUserWallet = async (req, res) => {
  try {
    const affected = await UserWallet.update(req.params.id, req.body);

    if (affected === 0) {
      return res.status(404).json({ message: "User wallet not found" });
    }

    res.status(200).json({ message: "User wallet updated successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteUserWallet = async (req, res) => {
  try {
    const affected = await UserWallet.delete(req.params.id);

    if (affected === 0) {
      return res.status(404).json({ message: "User wallet not found" });
    }

    res.status(200).json({ message: "User wallet deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
