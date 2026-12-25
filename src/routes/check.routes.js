const express = require("express");
const router = express.Router();

const usermodel = require("../model/user.model.js");
const authMiddleware = require("../middleware/auth.middleware.js");

router.get("/", authMiddleware, async (req, res) => {
  try {
    const user = await usermodel.findById(req.user.id).select("-password");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    res.status(200).json({
      success: true,
      message: "User authenticated successfully",
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        profileImage: user.Profileimage,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;