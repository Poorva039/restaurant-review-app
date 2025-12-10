// routes/adminUsers.js
const { Router } = require('express');
const router = Router();
const { protect, authorize } = require('../middleware/auth');

// Import models
const User = require('../models/user');
const Review = require('../models/Review');
const bcrypt = require('bcryptjs');

// API endpoint to get all users (for AJAX calls)
router.get('/manage-accounts/api', protect, authorize('admin'), async (req, res) => {
    try {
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
});

// Render manage accounts page
router.get('/manage-accounts', protect, authorize('admin'), async (req, res) => {
    try {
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
});

// API endpoint to update user
router.post('/manage-accounts/:id/update', protect, authorize('admin'), async (req, res) => {
    try {
        const { name, email, role, phone, address } = req.body;
        const userId = req.params.id;

        // Prevent removing admin role from yourself
        if (req.user && req.user._id.toString() === userId && role !== 'admin') {
            return res.status(400).json({ 
                success: false, 
                error: 'Cannot remove admin role from yourself' 
            });
        }

        // Check if email already exists for another user
        const existingUser = await User.findOne({ 
            email: email.toLowerCase(), 
            _id: { $ne: userId } 
        });

        if (existingUser) {
            return res.status(400).json({ 
                success: false, 
                error: 'Email is already registered with another account' 
            });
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
            return res.status(404).json({ 
                success: false, 
                error: 'User not found' 
            });
        }

        res.json({ 
            success: true, 
            message: 'User updated successfully',
            user: updatedUser 
        });
        
    } catch (err) {
        console.error('Update error:', err);
        
        let errorMessage = 'Failed to update user';
        if (err.name === 'ValidationError') {
            errorMessage = Object.values(err.errors).map(val => val.message).join(', ');
        } else if (err.code === 11000) {
            errorMessage = 'Email already exists';
        }
        
        res.status(500).json({ 
            success: false, 
            error: errorMessage 
        });
    }
});

// API endpoint to delete user
router.post('/manage-accounts/:id/delete', protect, authorize('admin'), async (req, res) => {
    try {
        const userId = req.params.id;

        // Prevent deleting own account
        if (req.user && req.user._id.toString() === userId) {
            return res.status(400).json({ 
                success: false, 
                error: 'You cannot delete your own account' 
            });
        }

        // Delete user's reviews first
        await Review.deleteMany({ user_id: userId });

        // Delete user
        const deletedUser = await User.findByIdAndDelete(userId);
        
        if (!deletedUser) {
            return res.status(404).json({ 
                success: false, 
                error: 'User not found' 
            });
        }

        res.json({ 
            success: true, 
            message: 'User deleted successfully' 
        });
        
    } catch (err) {
        console.error('Delete error:', err);
        res.status(500).json({ 
            success: false, 
            error: 'Failed to delete user' 
        });
    }
});

// API endpoint to create new user
router.post('/manage-accounts/create', protect, authorize('admin'), async (req, res) => {
    try {
        const { name, email, password, role, phone, address } = req.body;

        // Check if user already exists
        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) {
            return res.status(400).json({ 
                success: false, 
                error: 'User with this email already exists' 
            });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create new user
        const newUser = new User({
            name,
            email: email.toLowerCase(),
            password: hashedPassword,
            role: role || 'user',
            phone,
            address
        });

        await newUser.save();

        res.json({ 
            success: true, 
            message: 'User created successfully',
            user: newUser 
        });
        
    } catch (err) {
        console.error('Create user error:', err);
        
        let errorMessage = 'Failed to create user';
        if (err.name === 'ValidationError') {
            errorMessage = Object.values(err.errors).map(val => val.message).join(', ');
        } else if (err.code === 11000) {
            errorMessage = 'Email already exists';
        }
        
        res.status(500).json({ 
            success: false, 
            error: errorMessage 
        });
    }
});

// Search users API endpoint
router.get('/manage-accounts/search', protect, authorize('admin'), async (req, res) => {
    try {
        const { query } = req.query;
        
        const users = await User.find({
            $or: [
                { name: { $regex: query, $options: 'i' } },
                { email: { $regex: query, $options: 'i' } }
            ]
        }).limit(10).lean();
        
        res.json({ 
            success: true, 
            users 
        });
        
    } catch (err) {
        console.error('Search error:', err);
        res.status(500).json({ 
            success: false, 
            error: 'Failed to search users' 
        });
    }
});

module.exports = router;