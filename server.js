// server.js
const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const path = require('path');
const flash = require('connect-flash');
const session = require('express-session');
const bcrypt = require('bcryptjs');

dotenv.config();

const User = require('./src/models/user');
const Review = require('./src/models/Review');

// Route files
const authRoutes = require('./src/routes/auth');
const userRoutes = require('./src/routes/user');
const reviewRoutes = require('./src/routes/reviewRoutes');
const dashboardRoutes = require('./src/routes/dashboard');
const uploadRoutes = require('./src/routes/upload');

const app = express();

// Body parser middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Cookie parser middleware
app.use(cookieParser());

// Session middleware
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Flash middleware
app.use(flash());

// Set view engine with correct path
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Make flash messages and user available in all templates
app.use((req, res, next) => {
  res.locals.message = req.flash('success');
  res.locals.error = req.flash('error');
  res.locals.currentUser = req.user || null;
  next();
});

// Serve static files (CSS, JS, images) from public directory if exists
app.use(express.static(path.join(__dirname, 'public')));

/**
 * MongoDB connect helper for serverless environments:
 * caches connection in global to avoid reconnect on each lambda invocation.
 */
async function connectToDatabase() {
  if (global._mongoClientPromise) {
    return global._mongoClientPromise;
  }

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI environment variable not set');
  }

  global._mongoClientPromise = mongoose.connect(mongoUri, {
    // options (mongoose 6+ has sensible defaults)
  }).then((conn) => {
    console.log('MongoDB Connected Successfully');
    return conn;
  }).catch(err => {
    global._mongoClientPromise = null;
    throw err;
  });

  return global._mongoClientPromise;
}

/**
 * Create initial admin if not exists (only when ADMIN env provided)
 */
const createInitialAdmin = async () => {
  try {
    if (!process.env.ADMIN_USERNAME || !process.env.ADMIN_PASSWORD) {
      console.log('Admin env vars not provided — skipping initial admin creation.');
      return;
    }

    const adminExists = await User.findOne({ role: 'admin' });
    if (!adminExists) {
      // Hash the password before saving
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD, salt);
      
      const adminUser = await User.create({
        name: process.env.ADMIN_USERNAME,
        email: process.env.ADMIN_EMAIL || `${process.env.ADMIN_USERNAME}@example.com`,
        password: hashedPassword,
        role: 'admin'
      });
      console.log('Initial admin user created:', adminUser.name);
    } else {
      console.log('Admin user already exists');
    }
  } catch (error) {
    console.error('Error creating admin user:', error.message);
  }
};

/* Connect DB on startup (or when serverless cold start) */
connectToDatabase()
  .then(() => createInitialAdmin())
  .catch(err => console.error('MongoDB connection error:', err.message));

// =================================================================
// MOUNT ALL ROUTES HERE
// =================================================================

// Mount auth routes at BOTH /auth AND /api/auth to support both frontend and API calls
app.use('/auth', authRoutes);
app.use('/api/auth', authRoutes);  // This fixes the "Route not found" error

// Mount other API routes
app.use('/api/reviews', reviewRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/uploads', uploadRoutes);

// Mount user routes
app.use('/', userRoutes);  // This handles routes like /account/manage

// =================================================================
// BASIC ROUTES
// =================================================================

// Home route
app.get('/', (req, res) => {
  res.render('home');
});

// Login & register pages
app.get('/login', (req, res) => res.render('login'));
app.get('/register', (req, res) => res.render('register'));

// Authentication middleware used by server-rendered pages
const authenticatePage = async (req, res, next) => {
  try {
    // Accept token from cookie, Authorization header or query string
    let token = req.cookies?.token ||
                (req.headers.authorization && req.headers.authorization.startsWith('Bearer') ? req.headers.authorization.split(' ')[1] : null) ||
                req.query?.token;

    if (!token) {
      return res.redirect('/login');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.redirect('/login');
    }

    req.user = user;
    next();
  } catch (err) {
    console.error('Authentication error (page):', err.message);
    return res.redirect('/login');
  }
};

// Admin middleware
const ensureAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') return next();
  req.flash('error', 'Admin access required');
  return res.redirect('/login');
};

// =================================================================
// ADMIN USER MANAGEMENT ROUTES (INLINE - Use these if router has issues)
// =================================================================

// API endpoint to get all users (for AJAX calls)
app.get('/admin/manage-accounts/api', authenticatePage, ensureAdmin, async (req, res) => {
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
app.get('/admin/manage-accounts', authenticatePage, ensureAdmin, async (req, res) => {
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
    res.redirect('/dashboard');
  }
});

// API endpoint to update user
app.post('/admin/manage-accounts/:id/update', authenticatePage, ensureAdmin, async (req, res) => {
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
app.post('/admin/manage-accounts/:id/delete', authenticatePage, ensureAdmin, async (req, res) => {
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
app.post('/admin/manage-accounts/create', authenticatePage, ensureAdmin, async (req, res) => {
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
app.get('/admin/manage-accounts/search', authenticatePage, ensureAdmin, async (req, res) => {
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

// =================================================================
// PROTECTED PAGES ROUTES
// =================================================================

// Dashboard Page - Protected
app.get('/dashboard', authenticatePage, async (req, res) => {
  try {
    const user = req.user;
    res.render('dashboard', { user });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.redirect('/login');
  }
});

// Profile/Manage Account Page - Protected
app.get('/profile', authenticatePage, async (req, res) => {
  try {
    // Redirect to account management page
    res.redirect('/account/manage');
  } catch (error) {
    console.error('Profile page error:', error);
    res.redirect('/login');
  }
});

// Add Review Page
app.get('/add-review', authenticatePage, async (req, res) => {
  try {
    res.render('add-review', { user: req.user });
  } catch (error) {
    console.error('Add review page error:', error);
    res.redirect('/login');
  }
});

// My Reviews Page
app.get('/my-reviews', authenticatePage, async (req, res) => {
  try {
    res.render('my-reviews', { user: req.user });
  } catch (error) {
    console.error('My reviews page error:', error);
    res.redirect('/login');
  }
});

// Browse / Restaurant pages (public)
app.get('/browse', (req, res) => res.render('browse'));

// Single review details
app.get('/reviews/:id', async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }
    res.render('review-details', { review });
  } catch (err) {
    console.error('Error loading review details:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// My Review Details & Edit (protected)
app.get('/my-reviews/:id', authenticatePage, async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }
    if (review.user_id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.redirect('/my-reviews');
    }
    res.render('my-review-details', { review, user: req.user });
  } catch (err) {
    console.error('Error loading my review details:', err);
    res.redirect('/my-reviews');
  }
});

app.get('/my-reviews/:id/edit', authenticatePage, async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }
    if (review.user_id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.redirect('/my-reviews');
    }
    res.render('edit-review', { review, user: req.user });
  } catch (err) {
    console.error('Error loading edit review page:', err);
    res.redirect('/my-reviews');
  }
});

// Restaurant page by business name
app.get('/restaurants/:name', async (req, res) => {
  try {
    const businessName = decodeURIComponent(req.params.name);
    const reviews = await Review.find({ business_name: businessName }).sort({ review_date: -1 });

    if (!reviews.length) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    const totalReviews = reviews.length;
    const avgRating = (reviews.reduce((sum, r) => sum + r.review_stars, 0) / totalReviews).toFixed(1);
    const restaurant = reviews[0];

    res.render('restaurant', { restaurant, reviews, avgRating, totalReviews });
  } catch (err) {
    console.error('Error loading restaurant page:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// About & Contact
app.get('/about', (req, res) => res.render('about'));
app.get('/contact', (req, res) => res.render('contact'));

// Public manage accounts redirect
app.get('/manage-accounts', authenticatePage, async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      // Admin gets redirected to admin panel
      return res.redirect('/admin/manage-accounts');
    } else {
      // Regular users get their profile page
      const user = await User.findById(req.user._id).lean();
      res.render('profile', { 
        user, 
        message: req.flash('success'), 
        error: req.flash('error') 
      });
    }
  } catch (err) {
    console.error('Error loading manage accounts page:', err);
    req.flash('error', 'Error loading account management page');
    res.redirect('/dashboard');
  }
});

// =================================================================
// ERROR HANDLERS - SIMPLIFIED VERSION
// =================================================================

// 404 handler for all routes
app.use((req, res) => {
  // Check if it's an API request
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(404).json({ 
      success: false, 
      message: `API route '${req.originalUrl}' not found` 
    });
  }
  
  // For page requests, render a 404 page
  res.status(404).render('404', { 
    message: 'Page not found',
    url: req.originalUrl
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server Error:', err.stack || err.message || err);
  
  // Check if it's an API request
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(500).json({ 
      success: false, 
      message: 'Server Error',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
  
  // For page requests, render an error page
  res.status(500).render('error', { 
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err : {}
  });
});

/**
 * Important: do NOT call app.listen when server is being required by serverless runtime.
 * Only listen when running locally (node server.js)
 */
if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Visit: http://localhost:${PORT}`);
  });
}

// Export app so serverless (Vercel) can call it
module.exports = app;