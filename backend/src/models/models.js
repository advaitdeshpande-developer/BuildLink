const mongoose = require('mongoose');
const { createModel } = require('../config/db');

// 1. Role Schema
const roleSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  description: { type: String }
}, { timestamps: true });

// 2. User Schema
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['super_admin', 'society_admin', 'resident', 'supplier'], required: true },
  avatar: { type: String, default: '' },
  phoneNumber: { type: String, default: '' },
  walletBalance: { type: Number, default: 0 },
  isApproved: { type: Boolean, default: false }, // Requires Admin/Society Admin approval depending on role
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

// 3. Society Schema
const societySchema = new mongoose.Schema({
  name: { type: String, required: true },
  address: { type: String, required: true },
  city: { type: String, required: true },
  coordinates: {
    lat: { type: Number, default: 12.9716 },
    lng: { type: Number, default: 77.5946 }
  },
  totalFlats: { type: Number, default: 0 },
  amenities: [{ type: String }],
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

// 4. Resident Schema
const residentSchema = new mongoose.Schema({
  userId: { type: String, required: true }, // Ref: User
  societyId: { type: String, required: true }, // Ref: Society
  flatNumber: { type: String, required: true },
  ownershipStatus: { type: String, enum: ['owner', 'tenant'], required: true },
  status: { type: String, enum: ['pending', 'approved'], default: 'pending' }
}, { timestamps: true });

// 5. Supplier Schema
const supplierSchema = new mongoose.Schema({
  userId: { type: String, required: true }, // Ref: User
  categories: [{ type: String }], // Cement, Steel, Plumber, Electrician etc.
  serviceRadius: { type: Number, default: 10 }, // in km
  basePrice: { type: Number, default: 0 },
  rating: { type: Number, default: 5.0 },
  completionRate: { type: Number, default: 100 }, // % of jobs completed
  responseTime: { type: Number, default: 15 }, // response time in minutes
  location: {
    lat: { type: Number, default: 12.9716 },
    lng: { type: Number, default: 77.5946 }
  },
  availabilityStatus: { type: String, enum: ['online', 'offline'], default: 'online' },
  documents: [{ type: String }] // Document verification paths
}, { timestamps: true });

// 6. Product Schema (Catalog item)
const productSchema = new mongoose.Schema({
  supplierId: { type: String, required: true }, // Ref: User (Supplier)
  name: { type: String, required: true },
  category: { type: String, required: true }, // Cement, Bricks, Steel, etc.
  description: { type: String },
  price: { type: Number, required: true },
  stockQuantity: { type: Number, default: 0 },
  imageUrl: { type: String, default: '' },
  unit: { type: String, default: 'pcs' } // bag, ton, truck, meter, etc.
}, { timestamps: true });

// 7. Service Schema (Plumbing, Masonry, etc.)
const serviceSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: { type: String, required: true },
  description: { type: String },
  price: { type: Number, required: true }
}, { timestamps: true });

// 8. Project Schema (Construction Project)
const projectSchema = new mongoose.Schema({
  ownerId: { type: String, required: true }, // Ref: User (Resident/Builder)
  name: { type: String, required: true },
  description: { type: String },
  budget: { type: Number, default: 0 },
  status: { type: String, enum: ['planning', 'in_progress', 'material_procurement', 'construction', 'inspection', 'completed'], default: 'planning' },
  startDate: { type: Date },
  endDate: { type: Date },
  workforceCount: { type: Number, default: 0 }
}, { timestamps: true });

// 9. Booking Schema (Service Workflows)
const bookingSchema = new mongoose.Schema({
  residentId: { type: String, required: true }, // Ref: User (Resident)
  supplierId: { type: String }, // Ref: User (Supplier) - assigned
  category: { type: String, required: true }, // Plumber, Electrician, Cement, etc.
  status: { 
    type: String, 
    enum: ['created', 'searching', 'allocated', 'accepted', 'started', 'completed', 'cancelled'], 
    default: 'created' 
  },
  location: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  },
  description: { type: String },
  price: { type: Number, default: 0 },
  paymentStatus: { type: String, enum: ['pending', 'escrow', 'released', 'refunded'], default: 'pending' },
  rating: { type: Number },
  review: { type: String },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

// 10. Payment Schema
const paymentSchema = new mongoose.Schema({
  bookingId: { type: String }, // Ref: Booking (optional for direct purchase/wallet load)
  userId: { type: String, required: true }, // Ref: User
  amount: { type: Number, required: true },
  paymentMethod: { type: String, enum: ['wallet', 'razorpay'], default: 'wallet' },
  transactionType: { type: String, enum: ['credit', 'debit', 'escrow_deposit', 'escrow_release', 'escrow_refund'], required: true },
  status: { type: String, enum: ['pending', 'success', 'failed'], default: 'success' },
  gstInvoiceNumber: { type: String }
}, { timestamps: true });

// 11. Complaint Schema
const complaintSchema = new mongoose.Schema({
  userId: { type: String, required: true }, // Ref: User
  societyId: { type: String }, // Ref: Society
  title: { type: String, required: true },
  description: { type: String, required: true },
  status: { type: String, enum: ['open', 'in_progress', 'resolved', 'escalated'], default: 'open' }
}, { timestamps: true });

// 12. Review Schema (Ratings & Review history)
const reviewSchema = new mongoose.Schema({
  bookingId: { type: String, required: true }, // Ref: Booking
  reviewerId: { type: String, required: true }, // Ref: User
  targetId: { type: String, required: true }, // Ref: User (Supplier)
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String }
}, { timestamps: true });

// 13. Notification Schema
const notificationSchema = new mongoose.Schema({
  userId: { type: String, required: true }, // Ref: User (Recipient)
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, enum: ['info', 'alert', 'booking_request', 'payment', 'notice'], default: 'info' },
  read: { type: Boolean, default: false }
}, { timestamps: true });

// 14. VisitorLog Schema
const visitorLogSchema = new mongoose.Schema({
  societyId: { type: String, required: true }, // Ref: Society
  visitorName: { type: String, required: true },
  purpose: { type: String },
  flatNumber: { type: String, required: true },
  entryTime: { type: Date, default: Date.now },
  exitTime: { type: Date },
  status: { type: String, enum: ['approved', 'denied', 'pending'], default: 'pending' }
}, { timestamps: true });

// 15. SupplierLocation Schema
const supplierLocationSchema = new mongoose.Schema({
  supplierId: { type: String, required: true, unique: true }, // Ref: User (Supplier)
  lat: { type: Number, required: true },
  lng: { type: Number, required: true }
}, { timestamps: true });

// 16. ChatMessage Schema
const chatMessageSchema = new mongoose.Schema({
  bookingId: { type: String, required: true }, // Ref: Booking
  senderId: { type: String, required: true }, // Ref: User
  message: { type: String, required: true },
  timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

// Wrap all mongoose schemas with the wrapper to support seamless fallback to JSON database
const Role = createModel('Role', roleSchema);
const User = createModel('User', userSchema);
const Society = createModel('Society', societySchema);
const Resident = createModel('Resident', residentSchema);
const Supplier = createModel('Supplier', supplierSchema);
const Product = createModel('Product', productSchema);
const Service = createModel('Service', serviceSchema);
const Project = createModel('Project', projectSchema);
const Booking = createModel('Booking', bookingSchema);
const Payment = createModel('Payment', paymentSchema);
const Complaint = createModel('Complaint', complaintSchema);
const Review = createModel('Review', reviewSchema);
const Notification = createModel('Notification', notificationSchema);
const VisitorLog = createModel('VisitorLog', visitorLogSchema);
const SupplierLocation = createModel('SupplierLocation', supplierLocationSchema);
const ChatMessage = createModel('ChatMessage', chatMessageSchema);

module.exports = {
  Role,
  User,
  Society,
  Resident,
  Supplier,
  Product,
  Service,
  Project,
  Booking,
  Payment,
  Complaint,
  Review,
  Notification,
  VisitorLog,
  SupplierLocation,
  ChatMessage
};
