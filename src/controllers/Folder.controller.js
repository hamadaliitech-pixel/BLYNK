const Folder = require('../model/Folder.model.js');
const Bookmark = require('../model/Bookmark.model.js');
const renameFolder = async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Folder name is required',
      });
    }

    const folder = await Folder.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user.id,
      },
      {
        $set: { name: name.trim() },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!folder) {
      return res.status(404).json({
        success: false,
        message: 'Folder not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Folder renamed successfully',
      folder,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
// Create Folder
const createFolder = async (req, res) => {
  try {
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({
        message: 'Folder name is required',
      });
    }
    const folder = await Folder.create({
      name,
      user: req.user.id,
    });

    res.status(201).json({
      success: true,
      folder,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete Folder
const deleteFolder = async (req, res) => {
  try {
    const folder = await Folder.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!folder) {
      return res.status(404).json({
        message: 'Folder not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Folder deleted successfully',
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get User Folders
const getFolders = async (req, res) => {
  try {
    const folders = await Folder.find({
      user: req.user.id,
    })
      .sort({ createdAt: -1 })
      .lean();

    const foldersWithBookmarks = await Promise.all(
      folders.map(async (folder) => {
        const bookmarks = await Bookmark.find({
          folder: folder._id,
          user: req.user.id,
        });

        return {
          ...folder,
          bookmarks,
        };
      })
    );

    res.status(200).json({
      success: true,
      folders: foldersWithBookmarks,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createFolder,
  deleteFolder,
  getFolders,
  renameFolder
};