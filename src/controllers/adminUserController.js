// controllers/adminUserController.js
const User = require('../models/user');
const Review = require('../models/Review');

// List all real users for admin
exports.listUsers = async (req, res) => {
  try {
    // Get all users from database (non-dummy)
    const users = await User.find({}).lean();
    
    // Get review counts for each user
    const usersWithStats = await Promise.all(users.map(async (user) => {
      const reviewCount = await Review.countDocuments({ user_id: user._id });
      return {
        ...user,
        reviewCount
      };
    }));
    
    res.render('manage-accounts', { 
      users: usersWithStats, 
      message: req.flash('success'), 
      error: req.flash('error') 
    });
  } catch (err) {
    console.error('Error fetching users:', err);
    req.flash('error', 'Could not fetch users');
    res.redirect('/admin/dashboard');
  }
};

// Show edit form for a user (admin)
exports.showEditUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).lean();
    if (!user) {
      req.flash('error', 'User not found');
      return res.redirect('/admin/manage-accounts');
    }
    res.render('admin/edit-user', { 
      user, 
      message: req.flash('success'), 
      error: req.flash('error') 
    });
  } catch (err) {
    console.error('Error fetching user:', err);
    req.flash('error', 'Something went wrong');
    return res.redirect('/admin/manage-accounts');
  }
};

// Update user (admin)
exports.updateUser = async (req, res) => {
  try {
    const { name, email, role, phone, address } = req.body;
    const userId = req.params.id;

    // Check if trying to update own role (optional safety)
    if (req.user && req.user._id.toString() === userId && role !== 'admin') {
      req.flash('error', 'Cannot remove admin role from yourself');
      return res.redirect('/admin/manage-accounts');
    }

    // Check if email already exists for another user
    const existingUser = await User.findOne({ 
      email: email.toLowerCase(), 
      _id: { $ne: userId } 
    });

    if (existingUser) {
      req.flash('error', 'Email is already registered with another account');
      return res.redirect(`/admin/manage-accounts/${userId}/edit`);
    }

    // Update user
    const updatedUser = await User.findByIdAndUpdate(
      userId, 
      { 
        name, 
        email: email.toLowerCase(), 
        role, 
        phone, 
        address 
      }, 
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      req.flash('error', 'User not found');
      return res.redirect('/admin/manage-accounts');
    }

    req.flash('success', 'User updated successfully.');
    return res.redirect('/admin/manage-accounts');
    
  } catch (err) {
    console.error('Update error:', err);
    
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(val => val.message);
      req.flash('error', messages.join(', '));
    } else if (err.code === 11000) {
      req.flash('error', 'Email already exists');
    } else {
      req.flash('error', 'Failed to update user.');
    }
    
    return res.redirect(`/admin/manage-accounts/${req.params.id}/edit`);
  }
};

// Delete user (admin)
exports.deleteUser = async (req, res) => {
  try {
    const userId = req.params.id;

    // Prevent deleting own account
    if (req.user && req.user._id.toString() === userId) {
      req.flash('error', 'You cannot delete your own account');
      return res.redirect('/admin/manage-accounts');
    }

    // Delete user's reviews first (optional)
    await Review.deleteMany({ user_id: userId });

    // Delete user
    const deletedUser = await User.findByIdAndDelete(userId);
    
    if (!deletedUser) {
      req.flash('error', 'User not found');
      return res.redirect('/admin/manage-accounts');
    }

    req.flash('success', 'User deleted successfully.');
    return res.redirect('/admin/manage-accounts');
    
  } catch (err) {
    console.error('Delete error:', err);
    req.flash('error', 'Failed to delete user.');
    return res.redirect('/admin/manage-accounts');
  }
};

// Create new user (admin)
exports.createUser = async (req, res) => {
  try {
    const { name, email, password, role, phone, address } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      req.flash('error', 'User with this email already exists');
      return res.redirect('/admin/manage-accounts');
    }

    // Create new user (you'll need to hash the password)
    const newUser = new User({
      name,
      email: email.toLowerCase(),
      password, // You should hash this password before saving
      role: role || 'user',
      phone,
      address
    });

    await newUser.save();

    req.flash('success', 'User created successfully.');
    return res.redirect('/admin/manage-accounts');
    
  } catch (err) {
    console.error('Create user error:', err);
    
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(val => val.message);
      req.flash('error', messages.join(', '));
    } else if (err.code === 11000) {
      req.flash('error', 'Email already exists');
    } else {
      req.flash('error', 'Failed to create user.');
    }
    
    return res.redirect('/admin/manage-accounts');
  }
};
// API endpoint to get all users (for AJAX calls)
exports.listUsersAPI = async (req, res) => {
  try {
    const User = require('../models/user');
    const Review = require('../models/Review');
    
    // Get all users from database
    const users = await User.find({}).lean();
    
    // Get review counts for each user
    const usersWithStats = await Promise.all(users.map(async (user) => {
      const reviewCount = await Review.countDocuments({ user_id: user._id });
      return {
        ...user,
        reviewCount
      };
    }));
    
    res.json({ 
      success: true, 
      users: usersWithStats 
    });
    
  } catch (err) {
    console.error('Error fetching users:', err);
    res.status(500).json({ 
      success: false, 
      error: 'Could not fetch users' 
    });
  }
};