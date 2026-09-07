const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { 
  User, Society, Resident, Supplier, Product, Service, Project, 
  Booking, Payment, Complaint, Review, Notification, VisitorLog, SupplierLocation 
} = require('../models/models');
const { getSupplierRecommendations, getDemandForecast, getSmartAnalytics } = require('../services/aiService');
const { startSupplierAllocation, sendNotification } = require('../config/socket');

const JWT_SECRET = process.env.JWT_SECRET || 'buildlink_core_secret_key_9988';

// ==========================================
// MIDDLEWARES
// ==========================================

// Authenticate JWT Token
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) return res.status(401).json({ message: 'Access token missing' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.userId);
    if (!user) return res.status(403).json({ message: 'User no longer exists' });
    req.user = user;
    next();
  } catch (err) {
    return res.status(403).json({ message: 'Invalid or expired token' });
  }
};

// Role-Based Access Control
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Unauthorized access: insufficient permissions' });
    }
    next();
  };
};

// ==========================================
// 1. AUTHENTICATION & IDENTITY
// ==========================================

// User Registration
router.post('/auth/register', async (req, res) => {
  try {
    const { name, email, password, role, phoneNumber } = req.body;
    
    // Check if user already exists
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: 'Email already registered' });

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Super Admin is auto-approved, other roles require approvals
    const isApproved = role === 'super_admin';

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role,
      phoneNumber,
      isApproved,
      walletBalance: role === 'resident' ? 5000 : 0 // Free wallet balance for residents to test out booking/marketplace payments!
    });

    // If Supplier, create base supplier record
    if (role === 'supplier') {
      await Supplier.create({
        userId: user._id,
        categories: req.body.categories || ['Hardware'],
        serviceRadius: req.body.serviceRadius || 10,
        basePrice: req.body.basePrice || 350,
        rating: 5.0,
        completionRate: 100,
        responseTime: 10,
        location: req.body.location || { lat: 12.9716, lng: 77.5946 },
        availabilityStatus: 'online'
      });
    }

    res.status(201).json({ 
      message: 'Registration successful! ' + (isApproved ? 'Account active.' : 'Pending approval by administrators.'),
      user: { id: user._id, name: user.name, email: user.email, role: user.role, isApproved: user.isApproved }
    });
  } catch (err) {
    res.status(500).json({ message: 'Registration failed', error: err.message });
  }
});

// User Login
router.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'Invalid email or password' });

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(400).json({ message: 'Invalid email or password' });

    if (!user.isApproved) {
      return res.status(403).json({ message: 'Your account is pending registration approval. Please contact administrator.' });
    }

    // Generate JWT token
    const token = jwt.sign({ userId: user._id, role: user.role }, JWT_SECRET, { expiresIn: '1d' });

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        walletBalance: user.walletBalance,
        phoneNumber: user.phoneNumber
      }
    });
  } catch (err) {
    res.status(500).json({ message: 'Login failed', error: err.message });
  }
});

// Get Current User details
router.get('/auth/me', authenticateToken, async (req, res) => {
  res.json({
    id: req.user._id,
    name: req.user.name,
    email: req.user.email,
    role: req.user.role,
    walletBalance: req.user.walletBalance,
    phoneNumber: req.user.phoneNumber,
    isApproved: req.user.isApproved
  });
});

// ==========================================
// 2. SUPER ADMIN MODULE
// ==========================================

// List users for approvals/management
router.get('/admin/users', authenticateToken, authorizeRoles('super_admin'), async (req, res) => {
  try {
    const users = await User.find({});
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Error retrieving users', error: err.message });
  }
});

// Approve User (supplier or society admin)
router.post('/admin/approve-user/:id', authenticateToken, authorizeRoles('super_admin'), async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { isApproved: true }, { new: true });
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    await sendNotification(user._id, 'Account Approved', 'Your BuildLink account has been approved. You can now login.', 'info');
    res.json({ message: 'User approved successfully', user });
  } catch (err) {
    res.status(500).json({ message: 'Approval failed', error: err.message });
  }
});

// Reject/Delete User
router.delete('/admin/reject-user/:id', authenticateToken, authorizeRoles('super_admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    await User.deleteMany({ _id: req.params.id });
    if (user.role === 'supplier') {
      await Supplier.deleteMany({ userId: user._id });
    } else if (user.role === 'resident') {
      await Resident.deleteMany({ userId: user._id });
    }
    
    res.json({ message: 'User record removed successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Rejection failed', error: err.message });
  }
});

// Add a new Society
router.post('/admin/societies', authenticateToken, authorizeRoles('super_admin'), async (req, res) => {
  try {
    const { name, address, city, lat, lng, totalFlats, amenities } = req.body;
    const soc = await Society.create({
      name,
      address,
      city,
      coordinates: { lat: lat || 12.9716, lng: lng || 77.5946 },
      totalFlats,
      amenities: amenities || []
    });
    res.status(201).json(soc);
  } catch (err) {
    res.status(500).json({ message: 'Failed to create society', error: err.message });
  }
});

// ==========================================
// 3. SOCIETY ADMIN & RESIDENTS MODULE
// ==========================================

// List societies (publicly available for registration selection)
router.get('/societies', async (req, res) => {
  try {
    const list = await Society.find({});
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: 'Failed to get societies', error: err.message });
  }
});

// Resident registers flat link
router.post('/resident/join-society', authenticateToken, authorizeRoles('resident'), async (req, res) => {
  try {
    const { societyId, flatNumber, ownershipStatus } = req.body;
    
    const existing = await Resident.findOne({ userId: req.user._id });
    if (existing) return res.status(400).json({ message: 'Already associated with a flat/society.' });

    const resident = await Resident.create({
      userId: req.user._id,
      societyId,
      flatNumber,
      ownershipStatus,
      status: 'pending'
    });

    res.status(201).json({ message: 'Society association created! Waiting for Society Admin approval.', resident });
  } catch (err) {
    res.status(500).json({ message: 'Failed to join society', error: err.message });
  }
});

// Get resident status details
router.get('/resident/status', authenticateToken, authorizeRoles('resident'), async (req, res) => {
  try {
    const resident = await Resident.findOne({ userId: req.user._id });
    if (!resident) return res.status(404).json({ message: 'No association found' });
    const society = await Society.findById(resident.societyId);
    res.json({ resident, society });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching status', error: err.message });
  }
});

// List residents pending approval for a Society Admin
router.get('/society-admin/residents', authenticateToken, authorizeRoles('society_admin', 'super_admin'), async (req, res) => {
  try {
    // For society admins, retrieve their own society's resident files
    let query = {};
    if (req.user.role === 'society_admin') {
      // Find the society admin association. To keep it simple, society admin registers flat too,
      // or we check their society. Let's find any society matching their profile, or return all.
      // If we don't have a rigid admin-society mapping, we look up all residents.
      const adminResident = await Resident.findOne({ userId: req.user._id });
      if (adminResident) {
        query.societyId = adminResident.societyId;
      }
    }
    
    const residents = await Resident.find(query);
    const results = [];
    for (let r of residents) {
      const u = await User.findById(r.userId);
      const s = await Society.findById(r.societyId);
      if (u) {
        results.push({
          residentId: r._id,
          userId: u._id,
          name: u.name,
          email: u.email,
          flatNumber: r.flatNumber,
          ownershipStatus: r.ownershipStatus,
          status: r.status,
          societyName: s ? s.name : 'Unknown'
        });
      }
    }
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: 'Error retrieving residents', error: err.message });
  }
});

// Approve Resident Registration
router.post('/society-admin/approve-resident/:residentId', authenticateToken, authorizeRoles('society_admin', 'super_admin'), async (req, res) => {
  try {
    const resi = await Resident.findByIdAndUpdate(req.params.residentId, { status: 'approved' }, { new: true });
    if (!resi) return res.status(404).json({ message: 'Resident link not found' });
    
    // Auto-approve user object itself to log in
    await User.findByIdAndUpdate(resi.userId, { isApproved: true });

    await sendNotification(resi.userId, 'Society Approved', 'Your society registration request has been approved!', 'info');
    res.json({ message: 'Resident approved successfully', resident: resi });
  } catch (err) {
    res.status(500).json({ message: 'Approval failed', error: err.message });
  }
});

// Notice Board APIs
router.post('/society/notices', authenticateToken, authorizeRoles('society_admin', 'super_admin'), async (req, res) => {
  try {
    const { title, message, type, societyId } = req.body;
    
    // Broadcast notifications to residents
    const residents = await Resident.find({ societyId, status: 'approved' });
    for (let r of residents) {
      await sendNotification(r.userId, `NOTICE: ${title}`, message, 'notice');
    }
    
    res.status(201).json({ message: 'Notice posted and residents notified successfully!' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to post notice', error: err.message });
  }
});

// Get notices matching current resident's society
router.get('/society/notices', authenticateToken, async (req, res) => {
  try {
    let societyId = req.query.societyId;
    if (!societyId && req.user.role === 'resident') {
      const resi = await Resident.findOne({ userId: req.user._id });
      if (resi) societyId = resi.societyId;
    }
    
    // We fetch notices logged as system notifications of type 'notice' for this user
    const notices = await Notification.find({ userId: req.user._id, type: 'notice' });
    res.json(notices);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch notices', error: err.message });
  }
});

// Visitor Logs
router.post('/society/visitor-logs', authenticateToken, authorizeRoles('society_admin', 'super_admin', 'resident'), async (req, res) => {
  try {
    const { visitorName, purpose, flatNumber, societyId } = req.body;
    
    const log = await VisitorLog.create({
      societyId,
      visitorName,
      purpose,
      flatNumber,
      status: 'pending'
    });

    // Notify resident of that flat
    const residents = await Resident.find({ societyId, flatNumber, status: 'approved' });
    for (let r of residents) {
      await sendNotification(r.userId, 'Visitor Gate Request', `${visitorName} wants to visit your flat for: ${purpose}. Approve/Deny.`, 'alert');
    }

    res.status(201).json(log);
  } catch (err) {
    res.status(500).json({ message: 'Visitor entry fail', error: err.message });
  }
});

router.get('/society/visitor-logs', authenticateToken, async (req, res) => {
  try {
    let societyId = req.query.societyId;
    if (!societyId) {
      const resi = await Resident.findOne({ userId: req.user._id });
      if (resi) societyId = resi.societyId;
    }
    const logs = await VisitorLog.find({ societyId }).sort({ createdAt: -1 });
    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: 'Visitor logs fail', error: err.message });
  }
});

router.post('/society/visitor-logs/:id/status', authenticateToken, async (req, res) => {
  try {
    const { status } = req.body; // approved, denied
    const log = await VisitorLog.findByIdAndUpdate(req.params.id, { 
      status, 
      exitTime: status === 'denied' ? new Date() : null 
    }, { new: true });
    
    res.json(log);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update visitor status', error: err.message });
  }
});

router.post('/society/visitor-logs/:id/checkout', authenticateToken, async (req, res) => {
  try {
    const log = await VisitorLog.findByIdAndUpdate(req.params.id, { exitTime: new Date() }, { new: true });
    res.json(log);
  } catch (err) {
    res.status(500).json({ message: 'Checkout failed', error: err.message });
  }
});

// Complaints
router.post('/society/complaints', authenticateToken, async (req, res) => {
  try {
    const { title, description } = req.body;
    
    let societyId = null;
    if (req.user.role === 'resident') {
      const resi = await Resident.findOne({ userId: req.user._id });
      if (resi) societyId = resi.societyId;
    }

    const comp = await Complaint.create({
      userId: req.user._id,
      societyId,
      title,
      description,
      status: 'open'
    });
    res.status(201).json(comp);
  } catch (err) {
    res.status(500).json({ message: 'Complaint fail', error: err.message });
  }
});

router.get('/society/complaints', authenticateToken, async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'resident') {
      query.userId = req.user._id;
    } else if (req.user.role === 'society_admin') {
      const resi = await Resident.findOne({ userId: req.user._id });
      if (resi) query.societyId = resi.societyId;
    }
    const complaints = await Complaint.find(query).sort({ createdAt: -1 });
    res.json(complaints);
  } catch (err) {
    res.status(500).json({ message: 'Complaints lookup fail', error: err.message });
  }
});

router.post('/society/complaints/:id/status', authenticateToken, authorizeRoles('society_admin', 'super_admin'), async (req, res) => {
  try {
    const { status } = req.body; // open, in_progress, resolved, escalated
    const comp = await Complaint.findByIdAndUpdate(req.params.id, { status }, { new: true });
    
    await sendNotification(comp.userId, 'Complaint Status Updated', `Your complaint "${comp.title}" status is now: ${status.toUpperCase()}.`, 'info');
    res.json(comp);
  } catch (err) {
    res.status(500).json({ message: 'Status update fail', error: err.message });
  }
});

// ==========================================
// 4. SUPPLIER & MARKETPLACE MODULE
// ==========================================

// Retrieve online Suppliers in category
router.get('/marketplace/suppliers', async (req, res) => {
  try {
    const { category, lat, lng } = req.query;
    const users = await User.find({ role: 'supplier', isApproved: true });
    const userIds = users.map(u => u._id);

    let query = { userId: { $in: userIds } };
    if (category) query.categories = category;

    const suppliers = await Supplier.find(query);
    const results = suppliers.map(s => {
      const u = users.find(user => user._id === s.userId);
      return {
        id: s._id,
        userId: s.userId,
        name: u ? u.name : 'Unknown',
        phoneNumber: u ? u.phoneNumber : '',
        avatar: u ? u.avatar : '',
        categories: s.categories,
        serviceRadius: s.serviceRadius,
        basePrice: s.basePrice,
        rating: s.rating,
        completionRate: s.completionRate,
        responseTime: s.responseTime,
        location: s.location,
        availabilityStatus: s.availabilityStatus
      };
    });
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: 'Error retrieving suppliers', error: err.message });
  }
});

// Update supplier profile configurations
router.put('/marketplace/supplier-profile', authenticateToken, authorizeRoles('supplier'), async (req, res) => {
  try {
    const { categories, serviceRadius, basePrice, availabilityStatus, location } = req.body;
    
    const sup = await Supplier.findOneAndUpdate(
      { userId: req.user._id },
      { categories, serviceRadius, basePrice, availabilityStatus, location },
      { new: true }
    );
    res.json(sup);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update supplier profile', error: err.message });
  }
});

// Product Catalogs
router.get('/marketplace/products', async (req, res) => {
  try {
    const { category, supplierId } = req.query;
    let query = {};
    if (category) query.category = category;
    if (supplierId) query.supplierId = supplierId;

    const products = await Product.find(query);
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: 'Failed to get products', error: err.message });
  }
});

router.post('/marketplace/products', authenticateToken, authorizeRoles('supplier'), async (req, res) => {
  try {
    const { name, category, description, price, stockQuantity, imageUrl, unit } = req.body;
    const prod = await Product.create({
      supplierId: req.user._id,
      name,
      category,
      description,
      price,
      stockQuantity,
      imageUrl,
      unit
    });
    res.status(201).json(prod);
  } catch (err) {
    res.status(500).json({ message: 'Failed to create product', error: err.message });
  }
});

router.put('/marketplace/products/:id', authenticateToken, authorizeRoles('supplier'), async (req, res) => {
  try {
    const prod = await Product.findOneAndUpdate(
      { _id: req.params.id, supplierId: req.user._id },
      req.body,
      { new: true }
    );
    if (!prod) return res.status(404).json({ message: 'Product not found or unauthorized' });
    res.json(prod);
  } catch (err) {
    res.status(500).json({ message: 'Update failed', error: err.message });
  }
});

// Bulk order/quotation submission
router.post('/marketplace/quotations', authenticateToken, async (req, res) => {
  try {
    const { supplierId, productId, quantity, deliveryAddress } = req.body;
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const cost = product.price * quantity;
    
    // Create an escrow booking representing this bulk product order
    const booking = await Booking.create({
      residentId: req.user._id,
      supplierId,
      category: product.category,
      status: 'allocated', // skip search loop since direct purchase
      location: { lat: 12.9716, lng: 77.5946 },
      description: `Bulk purchase: ${quantity} ${product.unit}(s) of ${product.name}. Delivery Address: ${deliveryAddress}`,
      price: cost,
      paymentStatus: 'pending'
    });

    await sendNotification(supplierId, 'New Bulk Order Quotation', `Received purchase request for ${quantity} units of ${product.name}.`, 'info');
    res.status(201).json({ message: 'Quotation submitted as booking', booking });
  } catch (err) {
    res.status(500).json({ message: 'Failed to submit quotation', error: err.message });
  }
});

// ==========================================
// 5. BOOKING & SERVICE WORKFLOWS
// ==========================================

// Create booking (triggers location-based allocation engine)
router.post('/bookings', authenticateToken, authorizeRoles('resident'), async (req, res) => {
  try {
    const { category, description, lat, lng, price } = req.body;

    const booking = await Booking.create({
      residentId: req.user._id,
      category,
      status: 'created',
      location: { lat, lng },
      description,
      price: price || 400,
      paymentStatus: 'pending'
    });

    // Start background allocation loop asynchronously
    startSupplierAllocation(booking._id);

    res.status(201).json({
      message: 'Booking created. Starting intelligent location allocation...',
      bookingId: booking._id
    });
  } catch (err) {
    res.status(500).json({ message: 'Booking creation failed', error: err.message });
  }
});

// Fetch bookings
router.get('/bookings', authenticateToken, async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'resident') {
      query.residentId = req.user._id;
    } else if (req.user.role === 'supplier') {
      query.supplierId = req.user._id;
    }

    const bookings = await Booking.find(query).sort({ createdAt: -1 });
    const results = [];

    for (let b of bookings) {
      const resiUser = await User.findById(b.residentId);
      const supplierUser = b.supplierId ? await User.findById(b.supplierId) : null;
      results.push({
        ...b.toObject(),
        residentName: resiUser ? resiUser.name : 'Resident',
        supplierName: supplierUser ? supplierUser.name : 'Searching...'
      });
    }

    res.json(results);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch bookings', error: err.message });
  }
});

// Update booking status
router.post('/bookings/:id/status', authenticateToken, async (req, res) => {
  try {
    const { status } = req.body; // started, completed, cancelled
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    booking.status = status;
    await booking.save();

    // Trigger notification
    const recipient = req.user.role === 'resident' ? booking.supplierId : booking.residentId;
    if (recipient) {
      await sendNotification(recipient, 'Booking Status Changed', `Your booking for ${booking.category} is now ${status}.`, 'info');
    }

    res.json(booking);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update booking status', error: err.message });
  }
});

// Create Review & Rating
router.post('/bookings/:id/review', authenticateToken, authorizeRoles('resident'), async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (!booking.supplierId) return res.status(400).json({ message: 'No supplier was assigned to this booking' });

    booking.rating = rating;
    booking.review = comment;
    await booking.save();

    await Review.create({
      bookingId: booking._id,
      reviewerId: req.user._id,
      targetId: booking.supplierId,
      rating,
      comment
    });

    // Recompute supplier rating
    const allReviews = await Review.find({ targetId: booking.supplierId });
    const total = allReviews.reduce((sum, r) => sum + r.rating, 0);
    const avg = parseFloat((total / allReviews.length).toFixed(1));
    
    await Supplier.updateOne({ userId: booking.supplierId }, { rating: avg });

    res.json({ message: 'Feedback submitted successfully', rating: avg });
  } catch (err) {
    res.status(500).json({ message: 'Feedback failed', error: err.message });
  }
});

// ==========================================
// 6. WALLET & PAYMENTS SYSTEM
// ==========================================

// Wallet top-up via simulated Razorpay Gateway
router.post('/payments/topup', authenticateToken, async (req, res) => {
  try {
    const { amount, paymentMethodId } = req.body; // paymentMethodId simulates cards
    if (amount <= 0) return res.status(400).json({ message: 'Invalid top-up amount' });

    // Deduct/Credit wallet
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id, 
      { $inc: { walletBalance: amount } }, 
      { new: true }
    );

    // Write transaction log
    const invoiceNum = 'INV-' + Math.floor(100000 + Math.random() * 900000) + '-GST';
    const pay = await Payment.create({
      userId: req.user._id,
      amount,
      paymentMethod: 'razorpay',
      transactionType: 'credit',
      status: 'success',
      gstInvoiceNumber: invoiceNum
    });

    res.json({
      message: 'Razorpay top-up successful!',
      walletBalance: updatedUser.walletBalance,
      invoice: pay
    });
  } catch (err) {
    res.status(500).json({ message: 'Topup payment failed', error: err.message });
  }
});

// Escrow transaction deposit (locks resident balance)
router.post('/payments/escrow-deposit', authenticateToken, authorizeRoles('resident'), async (req, res) => {
  try {
    const { bookingId } = req.body;
    const booking = await Booking.findById(bookingId);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (req.user.walletBalance < booking.price) {
      return res.status(400).json({ message: 'Insufficient wallet balance. Please top-up first.' });
    }

    // Lock funds
    await User.findByIdAndUpdate(req.user._id, { $inc: { walletBalance: -booking.price } });
    booking.paymentStatus = 'escrow';
    await booking.save();

    await Payment.create({
      bookingId: booking._id,
      userId: req.user._id,
      amount: booking.price,
      paymentMethod: 'wallet',
      transactionType: 'escrow_deposit',
      status: 'success'
    });

    await sendNotification(booking.supplierId, 'Escrow Funds Secured', `Payment of ₹${booking.price} has been secured in escrow. You can start working.`, 'payment');
    res.json({ message: 'Funds deposited to escrow successfully!', booking });
  } catch (err) {
    res.status(500).json({ message: 'Escrow lock failed', error: err.message });
  }
});

// Escrow release (releases locked funds to supplier wallet)
router.post('/payments/escrow-release', authenticateToken, async (req, res) => {
  try {
    const { bookingId } = req.body;
    const booking = await Booking.findById(bookingId);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.paymentStatus !== 'escrow') return res.status(400).json({ message: 'Funds are not in escrow' });

    // Release funds to supplier (90% to supplier, 10% BuildLink service charge)
    const releaseAmt = booking.price * 0.9;
    await User.findByIdAndUpdate(booking.supplierId, { $inc: { walletBalance: releaseAmt } });
    
    booking.paymentStatus = 'released';
    await booking.save();

    await Payment.create({
      bookingId: booking._id,
      userId: booking.supplierId,
      amount: releaseAmt,
      paymentMethod: 'wallet',
      transactionType: 'escrow_release',
      status: 'success',
      gstInvoiceNumber: 'GST-SUP-' + Math.floor(100000 + Math.random() * 900000)
    });

    await sendNotification(booking.supplierId, 'Payment Received', `₹${releaseAmt} has been added to your wallet for booking.`, 'payment');
    res.json({ message: 'Escrow released successfully to supplier!', booking });
  } catch (err) {
    res.status(500).json({ message: 'Escrow release failed', error: err.message });
  }
});

// Transaction History
router.get('/payments/transactions', authenticateToken, async (req, res) => {
  try {
    const tx = await Payment.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(tx);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch transactions', error: err.message });
  }
});

// ==========================================
// 7. PROJECT MANAGEMENT MODULE
// ==========================================

router.post('/projects', authenticateToken, async (req, res) => {
  try {
    const { name, description, budget, status, startDate, endDate, workforceCount } = req.body;
    const proj = await Project.create({
      ownerId: req.user._id,
      name,
      description,
      budget,
      status: status || 'planning',
      startDate,
      endDate,
      workforceCount
    });
    res.status(201).json(proj);
  } catch (err) {
    res.status(500).json({ message: 'Project creation failed', error: err.message });
  }
});

router.get('/projects', authenticateToken, async (req, res) => {
  try {
    const list = await Project.find({ ownerId: req.user._id }).sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch projects', error: err.message });
  }
});

router.put('/projects/:id', authenticateToken, async (req, res) => {
  try {
    const proj = await Project.findOneAndUpdate(
      { _id: req.params.id, ownerId: req.user._id },
      req.body,
      { new: true }
    );
    if (!proj) return res.status(404).json({ message: 'Project not found' });
    res.json(proj);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update project', error: err.message });
  }
});

// ==========================================
// 8. AI ANALYTICS & TELEMETRY
// ==========================================

// AI Recommendations
router.get('/ai/recommendations', authenticateToken, async (req, res) => {
  try {
    const { category, lat, lng } = req.query;
    const userLat = parseFloat(lat) || 12.9716;
    const userLng = parseFloat(lng) || 77.5946;
    
    const recs = await getSupplierRecommendations(userLat, userLng, category || 'Cement');
    res.json(recs);
  } catch (err) {
    res.status(500).json({ message: 'Recommendation fetch failed', error: err.message });
  }
});

// AI Demand Forecast
router.get('/ai/forecast', authenticateToken, async (req, res) => {
  try {
    const forecasts = await getDemandForecast();
    res.json(forecasts);
  } catch (err) {
    res.status(500).json({ message: 'Forecasting analytics failed', error: err.message });
  }
});

// AI Smart Analytics
router.get('/ai/analytics', authenticateToken, async (req, res) => {
  try {
    const stats = await getSmartAnalytics();
    res.json(stats);
  } catch (err) {
    res.status(500).json({ message: 'Dashboard telemetry failed', error: err.message });
  }
});

// ==========================================
// 9. API SWAGGER SPEC / METADATA DISCOVERY
// ==========================================
router.get('/docs', (req, res) => {
  res.json({
    swagger: "2.0",
    info: {
      title: "BuildLink API",
      description: "REST backend APIs for society, construction, and vendor allocations",
      version: "1.0.0"
    },
    paths: {
      "/api/auth/register": { post: { summary: "Register new user/supplier" } },
      "/api/auth/login": { post: { summary: "Generate auth tokens" } },
      "/api/societies": { get: { summary: "List registered societies" } },
      "/api/bookings": { 
        post: { summary: "Create request and trigger smart allocation engine" },
        get: { summary: "Get service requests catalog" }
      },
      "/api/payments/topup": { post: { summary: "Razorpay recharge simulation" } },
      "/api/payments/escrow-deposit": { post: { summary: "Secures money for bookings in escrow" } },
      "/api/ai/forecast": { get: { summary: "Retrieve AI demand forecast models" } }
    }
  });
});

module.exports = router;
