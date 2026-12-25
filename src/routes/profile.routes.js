
const express = require("express");
const router = express.Router();
const multer = require("multer");
const usermodel = require("../model/user.model.js");
const authMiddleware = require("../middleware/auth.middleware.js");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Only image files are allowed"));
    }
    cb(null, true);
  },
});

const allowedAvatarSeeds = ["Lynk-1", "Lynk-2", "Lynk-3", "Lynk-4", "Lynk-5", "Lynk-6"];

const uploadProfileImage = (req, res, next) => {
  upload.single("Profileimage")(req, res, (err) => {
    if (err) {
      const status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
      return res.status(status).json({ message: err.message });
    }
    next();
  });
};

router.patch("/", authMiddleware, uploadProfileImage, async (req, res) => {
  try {
    const user = await usermodel.findById(req.user.id).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (req.body.username && req.body.username.trim()) {
      const username = req.body.username.trim();

      const taken = await usermodel.findOne({
        username,
        _id: { $ne: user._id },
      });

      if (taken) {
        return res.status(409).json({
          message: "Username already taken",
        });
      }

      user.username = username;
    }

    // Upload a photo to ImageKit
    if (req.file) {
      const { default: ImageKit, toFile } = await import("@imagekit/nodejs");

      const imagekit = new ImageKit({
        privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
      });

      const uploadedImage = await imagekit.files.upload({
        file: await toFile(req.file.buffer, req.file.originalname),
        fileName: `profile-${user._id}-${Date.now()}`,
        folder: "/lynk/profiles",
        useUniqueFileName: true,
      });

      user.Profileimage = uploadedImage.url;
    }

    // Select a preset avatar
    else if (req.body.avatarSeed) {
      const seed = req.body.avatarSeed;

      if (!allowedAvatarSeeds.includes(seed)) {
        return res.status(400).json({
          message: "Invalid avatar selection",
        });
      }

      user.Profileimage =
  `https://api.dicebear.com/10.x/croodles-neutral/svg?seed=${encodeURIComponent(seed)}`;
    }

    await user.save();

    res.status(200).json({
      message: "Profile updated successfully",
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        profileImage: user.Profileimage,
      },
    });
  } catch (err) {
    console.error("Profile update error:", err);

    res.status(500).json({
      message: "Failed to update profile",
    });
  }
});

module.exports = router;
