// controllers/userController.js
const User = require('../models/user');

// ========== USER: SHOW MANAGE ACCOUNT PAGE ==========
exports.showManageAccount = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).lean();
    res.render("profile", {
      user,
      message: req.flash("success"),
      error: req.flash("error")
    });
  } catch (err) {
    console.error("Profile load error:", err);
    req.flash("error", "Failed to load profile");
    res.redirect("/dashboard");
  }
};

// ========== USER: UPDATE MANAGE ACCOUNT ==========
exports.updateManageAccount = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    if (!userId) return res.redirect('/login');

    const { name, email, phone, address } = req.body;

    // Validate unique email
    const existing = await User.findOne({
      email: email.toLowerCase(),
      _id: { $ne: userId }
    });

    if (existing) {
      req.flash('error', 'Email already registered by another user');
      return res.redirect('/account/manage');
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { name, email: email.toLowerCase(), phone, address },
      { new: true, runValidators: true }
    ).lean();

    req.flash('success', 'Profile updated successfully!');
    res.redirect('/account/manage');

  } catch (err) {
    console.error("Update Profile Error:", err);
    
    // Handle duplicate key error
    if (err.code === 11000) {
      req.flash('error', 'Email already exists');
    } else if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(val => val.message);
      req.flash('error', messages.join(', '));
    } else {
      req.flash('error', 'Failed to update profile');
    }
    
    res.redirect('/account/manage');
  }
};

// =====================================================
// =============== ADMIN PANEL FUNCTIONS =================
// =====================================================

// ==== ADMIN: LIST ALL REAL USERS ====
exports.adminListUsers = async (req, res) => {
  try {
    const users = await User.find().lean();
    res.render('admin/manageUsers', {
      users,
      message: req.flash('success'),
      error: req.flash('error')
    });
  } catch (err) {
    console.log("Admin List Error:", err);
    req.flash('error', 'Unable to load users');
    res.redirect('/dashboard');
  }
};

// ==== ADMIN: UPDATE USER ====
exports.adminUpdateUser = async (req, res) => {
  try {
    const { name, email, phone, address, role, status } = req.body;

    await User.findByIdAndUpdate(
      req.params.id,
      { name, email: email.toLowerCase(), phone, address, role, status },
      { new: true, runValidators: true }
    );

    req.flash('success', 'User updated successfully');
    res.redirect('/admin/manage-users');

  } catch (err) {
    console.log("Admin Update Error:", err);
    req.flash('error', 'Failed to update user');
    res.redirect('/admin/manage-users');
  }
};

// ==== ADMIN: DELETE USER ====
exports.adminDeleteUser = async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);

    req.flash('success', 'User deleted successfully');
    res.redirect('/admin/manage-users');

  } catch (err) {
    console.log("Admin Delete Error:", err);
    req.flash('error', 'Failed to delete user');
    res.redirect('/admin/manage-users');
  }
};