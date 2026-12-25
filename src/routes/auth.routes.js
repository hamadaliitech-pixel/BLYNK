const express = require('express')
const userAuthcontroller = require('../controllers/auth.controller.js')
const router = express.Router()
const authMiddleware = require('../middleware/auth.middleware.js')
//AUTHENTICATIONS
router.get('/check',authMiddleware,userAuthcontroller.checkAuth);
router.post('/SignUp',userAuthcontroller.SignUp)
router.post('/Login',userAuthcontroller.Loginuser)
router.post('/Logout',userAuthcontroller.logout)
router.post("/forgot-password", userAuthcontroller.forgotPassword);
router.post("/reset-password/:token", userAuthcontroller.resetPassword);

module.exports = router