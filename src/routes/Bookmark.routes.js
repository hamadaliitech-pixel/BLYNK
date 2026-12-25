const express = require('express');
const {
  createBookmark,
  getBookmarks,
  deleteBookmark,
  renameBookmark,
  updateBookmark,
} = require('../controllers/Bookmark.controller.js');
const Authmiddleware = require('../middleware/auth.middleware.js');
const router = express.Router();

router.post('/create', Authmiddleware, createBookmark);
router.get('/get', Authmiddleware, getBookmarks);
router.patch('/:id', Authmiddleware, updateBookmark);
router.patch('/:id/rename', Authmiddleware, renameBookmark);
router.delete('/delete/:id', Authmiddleware, deleteBookmark);
module.exports = router;