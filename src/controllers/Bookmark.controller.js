const Bookmark = require("../model/Bookmark.model.js");
const Category = require("../model/category.model.js");
const Folder = require("../model/Folder.model.js");
const extractLinkTitle = require("../../utils/extractLinkTitle.js");
const normalizeUrl = require("../../utils/normalizeUrl");

const createBookmark = async (req, res) => {
  try {
    const {
      title,
      link,
      category,
      folder: requestedFolder,
      allowDuplicate,
    } = req.body;

    if (!link) {
      return res.status(400).json({
        message: "Link is required",
      });
    }

    const validLink =
      link.startsWith("http://") || link.startsWith("https://")
        ? link
        : `https://${link}`;

    // Extract title if user didn't provide one
    const metadata = await extractLinkTitle(validLink, req.user.id);

    const finalTitle =
      title?.trim() ||
      metadata.title ||
      new URL(validLink).hostname.replace(/^www\./, "");

    const creator = metadata.creator;
    const platform = metadata.platform;

    const normalizedLink = normalizeUrl(validLink);

    // Check duplicates
    const existingBookmarks = await Bookmark.find({
      user: req.user.id,
    });

    const duplicate = existingBookmarks.find(
      (bookmark) => normalizeUrl(bookmark.link) === normalizedLink,
    );

    if (duplicate && !allowDuplicate) {
      return res.status(409).json({
        duplicate: true,
        message: "You've already saved this link!",
        existingBookmark: {
          id: duplicate._id,
          title: duplicate.title,
          link: duplicate.link,
        },
      });
    }

    // Find or create folder
    let folder = null;

    if (requestedFolder) {
      folder = await Folder.findOne({
        _id: requestedFolder,
        user: req.user.id,
      });
    }

    if (!folder) {
      const url = new URL(validLink);
      const domain = url.hostname.replace(/^www\./, "").toLowerCase();
      const folderName = domain.split(".")[0];

      folder = await Folder.findOne({
        name: folderName,
        user: req.user.id,
      });

      if (!folder) {
        folder = await Folder.create({
          name: folderName,
          user: req.user.id,
        });
      }
    }

    // Validate category
    if (category) {
      const categoryExists = await Category.findOne({
        _id: category,
        user: req.user.id,
      });

      if (!categoryExists) {
        return res.status(404).json({
          message: "Category not found",
        });
      }
    }

    // Save bookmark
    const bookmark = await Bookmark.create({
      title: finalTitle,
      creator,
      platform,
      link: validLink,
      category: category || null,
      folder: folder._id,
      user: req.user.id,
    });

    await bookmark.populate([
      { path: "category", select: "title" },
      { path: "folder", select: "name" },
    ]);

    res.status(201).json({
      success: true,
      bookmark,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getBookmarks = async (req, res) => {
  try {
    const { folder, category } = req.query;
    const filter = { user: req.user.id };
    if (folder) filter.folder = folder;
    if (category) filter.category = category === "null" ? null : category;

    const bookmarks = await Bookmark.find(filter)
      .populate("category", "title")
      .populate("folder", "name")
      .sort({ isPinned: -1, createdAt: -1 });

    res.status(200).json({
      success: true,
      bookmarks,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteFolderIfEmpty = async (folderId, userId) => {


  const remainingBookmark = await Bookmark.exists({
    folder: folderId,
    user: userId,
  });

  if (!remainingBookmark) {
    const deletedFolder = await Folder.findOneAndDelete({
      _id: folderId,
      user: userId,
    });

  }
};

const deleteBookmark = async (req, res) => {
  try {
    const bookmark = await Bookmark.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!bookmark) {
      return res.status(404).json({
        message: "Bookmark not found",
      });
    }

    await deleteFolderIfEmpty(bookmark.folder, req.user.id);

    res.status(200).json({
      success: true,
      message: "Bookmark deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const renameBookmark = async (req, res) => {
  try {
    const { title } = req.body;
    const { id } = req.params;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Title is required",
      });
    }

    const bookmark = await Bookmark.findOneAndUpdate(
      {
        _id: id,
        user: req.user.id,
      },
      {
        $set: { title: title.trim() },
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!bookmark) {
      return res.status(404).json({
        success: false,
        message: "Bookmark not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Bookmark renamed successfully",
      bookmark,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const updateBookmark = async (req, res) => {
  try {
    const { id } = req.params;
    const { folder, category, title, isPinned } = req.body;
    const updateFields = {};

    if (title !== undefined) updateFields.title = title.trim();
    if (folder !== undefined) updateFields.folder = folder || null;
    if (category !== undefined) updateFields.category = category || null;
    if (isPinned !== undefined) {
      updateFields.isPinned = isPinned;
    }
    if (isPinned === true) {
      const pinnedCount = await Bookmark.countDocuments({
        user: req.user.id,
        isPinned: true,
        _id: { $ne: id },
      });

      if (pinnedCount >= 3) {
        return res.status(400).json({
          success: false,
          message: "You can only pin 3 links at a time.",
        });
      }
    }
    const bookmark = await Bookmark.findOneAndUpdate(
      {
        _id: id,
        user: req.user.id,
      },
      {
        $set: updateFields,
      },
      {
        returnDocument: "after",
        runValidators: true,
      },
    ).populate([
      { path: "category", select: "title" },
      { path: "folder", select: "name" },
    ]);

    if (!bookmark) {
      return res.status(404).json({
        success: false,
        message: "Bookmark not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Bookmark updated successfully",
      bookmark,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createBookmark,
  getBookmarks,
  deleteBookmark,
  renameBookmark,
  updateBookmark,
};
