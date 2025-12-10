// src/routes/updateProfile.js
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { protect } = require('../middleware/auth');

// GET manage account page
router.get('/manage', protect, userController.showManageAccount);

// POST update profile
router.post('/manage/update', protect, userController.updateManageAccount);

// GET change password page (optional)
router.get('/change-password', protect, (req, res) => {
  res.render('change-password', { 
    user: req.user, 
    message: req.flash('success'), 
    error: req.flash('error') 
  });
});

// POST change password (optional)
router.post('/change-password', protect, userController.changePassword);

module.exports = router;