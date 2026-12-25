const Category = require("../model/category.model.js");
const Bookmark = require("../model/Bookmark.model.js");

const createCategory = async (req, res) => {
  try {
    const title = req.body.title?.trim();

    if (!title) {
      return res.status(400).json({
        message: "Category title is required",
      });
    }

    const category = await Category.create({
      title,
      user: req.user.id,
    });

    return res.status(201).json({
      success: true,
      category,
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "This category already exists",
      });
    }

    console.error("CREATE CATEGORY ERROR:", error);

    return res.status(500).json({
      message: "Failed to create category",
    });
  }
};

const renameCategory = async (req, res) => {
  try {
    const title = req.body.title?.trim();

    if (!title) {
      return res.status(400).json({
        message: "Category title is required",
      });
    }

    const category = await Category.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!category) {
      return res.status(404).json({
        message: "Category not found",
      });
    }

    category.title = title;
    await category.save();

    return res.status(200).json({
      success: true,
      category,
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "A category with this name already exists",
      });
    }

    console.error("RENAME CATEGORY ERROR:", error);

    return res.status(500).json({
      message: "Failed to rename category",
    });
  }
};

const getCategories = async (req, res) => {
  try {
    const categories = await Category.find({
      user: req.user.id,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      categories,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteCategory = async (req, res) => {
  try {
    console.log("JWT USER:", req.user);
    console.log("CATEGORY ID:", req.params.id);

    console.log("DATABASE:", Category.db.name);
    console.log("COLLECTION:", Category.collection.name);

    const allCategories = await Category.find({ user: req.user.id });

    console.log("USER CATEGORIES:", allCategories);

    const category = await Category.findById(req.params.id);

    console.log("CATEGORY FOUND:", category);

    if (!category) {
      return res.status(404).json({ message: "Category does not exist" });
    }

    if (category.user.toString() !== req.user.id.toString()) {
      return res.status(403).json({ message: "You do not own this category" });
    }

    await Bookmark.updateMany(
      { user: req.user.id, category: category._id },
      { $set: { category: null } }
    );

    await Category.findByIdAndDelete(category._id);

    res.status(200).json({
      success: true,
      message: "Category deleted successfully",
    });

  } catch (error) {
    console.error("DELETE CATEGORY ERROR:", error);
    res.status(500).json({ message: error.message });
  }
};
module.exports = {
  createCategory,
  getCategories,
  deleteCategory,
  renameCategory,
};