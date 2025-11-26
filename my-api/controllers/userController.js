// controllers/userController.js
const User = require("../models/userModel");

exports.getUsers = (req, res) => User.getUser(req, res);

exports.getUsersById = (req, res) => User.getById(req, res);

exports.postUsers = (req, res) => User.postUser(req, res);

exports.updateUsers = (req, res) => User.updateUser(req, res);

exports.deleteUsers = (req, res) => User.deleteUser(req, res);

exports.searchUser = (req, res) => User.searchUser(req, res);

// ⭐ THÊM:
exports.updatePassword = (req, res) => User.updatePassword(req, res);
