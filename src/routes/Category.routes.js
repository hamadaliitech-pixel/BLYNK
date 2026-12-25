const express = require('express');
const router = express.Router();
const CategoryController = require('../controllers/Category.controller.js');
const Authmiddleware = require('../middleware/auth.middleware.js');

router.post('/create', Authmiddleware,CategoryController.createCategory);
router.get('/getcategories', Authmiddleware, CategoryController.getCategories);
router.delete('/delete/:id', Authmiddleware, CategoryController.deleteCategory);
router.put("/rename/:id", Authmiddleware, CategoryController.renameCategory);

module.exports = router;