const Folder = require("../model/Folder.model.js");
const Bookmark = require("../model/Bookmark.model.js");
const Category = require("../model/category.model.js");

const globalSearch = async (req, res) => {
  try {
    const q = req.query.q?.trim();

    if (!q) {
      return res.status(200).json({
        folders: [],
        bookmarks: [],
        categories: [],
      });
    }

    const regex = new RegExp(
      q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i"
    );

    const userId = req.user._id;

    const [folders, bookmarks, categories] = await Promise.all([
      Folder.find({
        user: userId,
        name: regex,
        isTrash: false,
      }),

      Bookmark.find({
        user: userId,
        $or: [{ title: regex }, { link: regex }],
      })
        .populate("folder", "name")
        .populate("category", "title"),

      Category.find({
        user: userId,
        title: regex,
      }),
    ]);

    return res.status(200).json({
      folders,
      bookmarks,
      categories,
    });
  } catch (error) {
    console.error("Global Search Error:", error);
    return res.status(500).json({
      message: "Search failed",
    });
  }
};

module.exports = { globalSearch };
