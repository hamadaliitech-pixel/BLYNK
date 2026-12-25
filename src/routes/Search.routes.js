const express = require("express");
const { globalSearch } = require("../controllers/Search.Controller.js");
const authMiddleware = require("../middleware/auth.middleware.js");

const router = express.Router();

router.get("/", authMiddleware, globalSearch);

module.exports = router;
