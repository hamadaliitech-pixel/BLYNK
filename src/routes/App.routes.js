const express = require("express");
const router = express.Router();
const FolderController = require('../controllers/Folder.controller.js');
const Authmiddleware = require('../middleware/auth.middleware.js')

router.post('/create',Authmiddleware, FolderController.createFolder);
router.delete('/:id',Authmiddleware, FolderController.deleteFolder);
router.get('/getfolders',Authmiddleware, FolderController.getFolders);
router.delete('/delete/:id',Authmiddleware, FolderController.deleteFolder);
router.patch('/:id/rename', Authmiddleware, FolderController.renameFolder);
module.exports = router;