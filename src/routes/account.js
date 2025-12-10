// routes/account.js
const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/user');
const userController = require('../controllers/userController');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Middleware: authenticate page / set req.user (works like server.js authenticatePage)
async function ensureAuth(req, res, next) {
  try {
    let token = req.cookies?.token ||
                (req.headers.authorization && req.headers.authorization.startsWith('Bearer') ? req.headers.authorization.split(' ')[1] : null) ||
                req.query?.token;

    if (!token) {
      // not authenticated -> redirect to login (same behavior as server.js)
      return res.redirect('/login');
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.redirect('/login');
    }

    req.user = user;
    next();
  } catch (err) {
    console.error('Account route authentication error:', err.message || err);
    return res.redirect('/login');
  }
}

// Routes
router.get('/manage', ensureAuth, userController.showManageAccount);

// Note: the form in profile.ejs posts to /account/manage (method POST) so this matches
router.post('/manage', ensureAuth, userController.updateManageAccount);

module.exports = router;
