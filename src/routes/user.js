// routes/user.js
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');

// USER MANAGE ACCOUNT
router.get('/account/manage', protect, userController.showManageAccount);
router.post('/account/manage', protect, userController.updateManageAccount);

// ADMIN MANAGE USERS
router.get('/admin/manage-users', protect, authorize('admin'), userController.adminListUsers);
router.post('/admin/users/update/:id', protect, authorize('admin'), userController.adminUpdateUser);
router.post('/admin/users/delete/:id', protect, authorize('admin'), userController.adminDeleteUser);

module.exports = router;
