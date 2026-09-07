const express = require('express');
const http = require('http');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config();

const { connectDB } = require('./config/db');
const { initSocket } = require('./config/socket');
const routes = require('./routes/routes');
const { User, Society, Resident, Supplier, Product, Project, Booking } = require('./models/models');

const app = express();
const server = http.createServer(app);

// Middlewares
app.use(cors());
app.use(express.json());

// Routes
app.use('/api', routes);

// Base Route
app.get('/', (req, res) => {
  res.send('BuildLink API Gateway is Online.');
});

// Seed Initial Mock Data Helper
async function seedDatabase() {
  try {
    const userCount = await User.countDocuments();
    if (userCount > 0) {
      console.log('Database already has data. Skipping seed.');
      return;
    }
  } catch (err) {
    console.error('Check users count failed:', err);
  }

  try {
    console.log('Seeding initial BuildLink mock database with exact sample users...');

    // Clear existing data to force refresh
    await User.deleteMany({});
    await Society.deleteMany({});
    await Resident.deleteMany({});
    await Supplier.deleteMany({});
    await Product.deleteMany({});
    await Project.deleteMany({});
    await Booking.deleteMany({});

    const hashedPassword = async (pwd) => bcrypt.hash(pwd, 10);

    // 1. Create Super Admin
    const adminPwd = await hashedPassword('admin123');
    await User.create({
      name: 'BuildLink Administrator',
      email: 'admin@buildlink.com',
      password: adminPwd,
      role: 'super_admin',
      phoneNumber: '+919999888877',
      isApproved: true,
      walletBalance: 0
    });

    // 2. Create Society Mapped to Amit Mehta
    const society = await Society.create({
      name: 'Green Valley Society',
      address: 'Near NIBM Road, Kondhwa',
      city: 'Pune',
      coordinates: { lat: 18.4770, lng: 73.8906 },
      totalFlats: 250,
      amenities: ['Clubhouse', 'Children Play Area', 'Visitor Parking', 'Plumbing & Electrical Panel']
    });

    // 3. Create Society Admin (Amit Mehta)
    const amitPwd = await hashedPassword('amit123');
    const amitUser = await User.create({
      name: 'Amit Mehta (Green Valley Owner)',
      email: 'amit@buildlink.com',
      password: amitPwd,
      role: 'society_admin',
      phoneNumber: '+919888112233',
      isApproved: true,
      walletBalance: 0
    });

    await Resident.create({
      userId: amitUser._id,
      societyId: society._id,
      flatNumber: 'Penthouse B',
      ownershipStatus: 'owner',
      status: 'approved'
    });

    // 4. Create Customer 1 (Advait Deshpande)
    const advaitPwd = await hashedPassword('advait123');
    const advaitUser = await User.create({
      name: 'Advait Deshpande',
      email: 'advait@buildlink.com',
      password: advaitPwd,
      role: 'resident', // mapped as resident role in dashboard
      phoneNumber: '+919822457890',
      isApproved: true,
      walletBalance: 75000 // pre-seeded balance for testing
    });

    await Resident.create({
      userId: advaitUser._id,
      societyId: society._id,
      flatNumber: 'B-302',
      ownershipStatus: 'owner',
      status: 'approved'
    });

    // Create Advait's Project: 3BHK House Construction, Budget ₹25,00,000
    await Project.create({
      ownerId: advaitUser._id,
      name: '3BHK House Construction',
      description: 'New duplex construction near Green Valley limits, Pune.',
      budget: 2500000,
      status: 'in_progress',
      workforceCount: 8
    });

    // 5. Create Customer 2 (Rahul Patil)
    const rahulPwd = await hashedPassword('rahul123');
    const rahulUser = await User.create({
      name: 'Rahul Patil',
      email: 'rahul@buildlink.com',
      password: rahulPwd,
      role: 'resident',
      phoneNumber: '+919811654321',
      isApproved: true,
      walletBalance: 30000
    });

    await Resident.create({
      userId: rahulUser._id,
      societyId: society._id,
      flatNumber: 'A-104',
      ownershipStatus: 'owner',
      status: 'approved'
    });

    // Create Rahul's Project: Apartment Renovation, Budget ₹8,00,000
    await Project.create({
      ownerId: rahulUser._id,
      name: 'Apartment Renovation',
      description: 'Laminated flooring, modular kitchen fittings, and bathroom plumbing revamp.',
      budget: 800000,
      status: 'planning',
      workforceCount: 3
    });

    // 6. Create Supplier 1 (Shivshakti Cement Suppliers - Ramesh Jadhav)
    const rameshPwd = await hashedPassword('ramesh123');
    const rameshUser = await User.create({
      name: 'Ramesh Jadhav (Shivshakti Cement Suppliers)',
      email: 'ramesh@buildlink.com',
      password: rameshPwd,
      role: 'supplier',
      phoneNumber: '+919422001122',
      isApproved: true,
      walletBalance: 0
    });

    await Supplier.create({
      userId: rameshUser._id,
      categories: ['Cement', 'Sand', 'Bricks'],
      serviceRadius: 25,
      basePrice: 420,
      rating: 4.8,
      completionRate: 99,
      responseTime: 10,
      location: { lat: 18.4820, lng: 73.8960 }, // near Green Valley Pune
      availabilityStatus: 'online'
    });

    // Products for Shivshakti
    await Product.create({
      supplierId: rameshUser._id,
      name: 'Ambuja Kawach Cement',
      category: 'Cement',
      description: 'Waterproof strength cement bag, 50kg.',
      price: 450,
      stockQuantity: 800,
      imageUrl: 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=400&q=80',
      unit: 'bag'
    });

    await Product.create({
      supplierId: rameshUser._id,
      name: 'River Sand (Velt)',
      category: 'Sand',
      description: 'Fine sieved construction river sand for plasters.',
      price: 2400,
      stockQuantity: 18,
      imageUrl: 'https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?w=400&q=80',
      unit: 'truck'
    });

    await Product.create({
      supplierId: rameshUser._id,
      name: 'Red Structural Bricks',
      category: 'Bricks',
      description: 'First class kiln-burnt red clay bricks.',
      price: 9,
      stockQuantity: 20000,
      imageUrl: 'https://images.unsplash.com/photo-1590069261209-f8e9b8642343?w=400&q=80',
      unit: 'pcs'
    });

    // 7. Create Supplier 2 (Maharashtra Steel Traders - Sanjay Kulkarni)
    const sanjayPwd = await hashedPassword('sanjay123');
    const sanjayUser = await User.create({
      name: 'Sanjay Kulkarni (Maharashtra Steel Traders)',
      email: 'sanjay@buildlink.com',
      password: sanjayPwd,
      role: 'supplier',
      phoneNumber: '+919422556677',
      isApproved: true,
      walletBalance: 0
    });

    await Supplier.create({
      userId: sanjayUser._id,
      categories: ['Steel'],
      serviceRadius: 30,
      basePrice: 580,
      rating: 4.7,
      completionRate: 98,
      responseTime: 12,
      location: { lat: 18.4720, lng: 73.8820 },
      availabilityStatus: 'online'
    });

    // Products for Maharashtra Steel Traders
    await Product.create({
      supplierId: sanjayUser._id,
      name: 'TATA Tiscon 12mm Rebars',
      category: 'Steel',
      description: 'High tensile reinforcement steel rebars.',
      price: 61000,
      stockQuantity: 50,
      imageUrl: 'https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?w=400&q=80',
      unit: 'ton'
    });

    // 8. Create Supplier 3 (Perfect Paint Solutions - Prakash Shinde)
    const prakashPwd = await hashedPassword('prakash123');
    const prakashUser = await User.create({
      name: 'Prakash Shinde (Perfect Paint Solutions)',
      email: 'prakash@buildlink.com',
      password: prakashPwd,
      role: 'supplier',
      phoneNumber: '+919890123456',
      isApproved: true,
      walletBalance: 0
    });

    await Supplier.create({
      userId: prakashUser._id,
      categories: ['Paint', 'Waterproofing', 'Painter'],
      serviceRadius: 20,
      basePrice: 320,
      rating: 4.9,
      completionRate: 100,
      responseTime: 8,
      location: { lat: 18.4850, lng: 73.8880 },
      availabilityStatus: 'online'
    });

    // Add Plumber and Electrician for allocations compatibility
    const plumberPwd = await hashedPassword('plumber123');
    const plumberUser = await User.create({
      name: 'Ravi Kumar (Quick Plumbing)',
      email: 'plumber@buildlink.com',
      password: plumberPwd,
      role: 'supplier',
      phoneNumber: '+917070707070',
      isApproved: true,
      walletBalance: 0
    });

    await Supplier.create({
      userId: plumberUser._id,
      categories: ['Plumber', 'Plumbing Materials'],
      serviceRadius: 15,
      basePrice: 280,
      rating: 4.8,
      completionRate: 99,
      responseTime: 5,
      location: { lat: 18.4790, lng: 73.8930 },
      availabilityStatus: 'online'
    });

    const electricianPwd = await hashedPassword('electrician123');
    const electricianUser = await User.create({
      name: 'Karan Singh (Karan Electricals)',
      email: 'electrician@buildlink.com',
      password: electricianPwd,
      role: 'supplier',
      phoneNumber: '+918080808080',
      isApproved: true,
      walletBalance: 0
    });

    await Supplier.create({
      userId: electricianUser._id,
      categories: ['Electrician', 'Electrical Materials'],
      serviceRadius: 15,
      basePrice: 340,
      rating: 4.6,
      completionRate: 97,
      responseTime: 9,
      location: { lat: 18.4750, lng: 73.8850 },
      availabilityStatus: 'online'
    });

    console.log('BuildLink Mock Database seeded successfully with new customer and supplier profiles.');
    console.log('DEMO ACCOUNTS READY TO USE:');
    console.log(' - Customer 1: advait@buildlink.com (Password: advait123)');
    console.log(' - Customer 2: rahul@buildlink.com (Password: rahul123)');
    console.log(' - Society Admin: amit@buildlink.com (Password: amit123)');
    console.log(' - Materials Ramesh: ramesh@buildlink.com (Password: ramesh123)');
    console.log(' - Materials Sanjay: sanjay@buildlink.com (Password: sanjay123)');
    console.log(' - Services Prakash: prakash@buildlink.com (Password: prakash123)');
    console.log(' - Plumber Ravi: plumber@buildlink.com (Password: plumber123)');

  } catch (err) {
    console.error('Seeding database failed:', err);
  }
}

// Start Server Wrapper
const PORT = process.env.PORT || 5000;
async function startServer() {
  // Connect DB
  await connectDB();
  
  // Seed DB records if first run
  await seedDatabase();

  // Attach Sockets
  initSocket(server);

  server.listen(PORT, () => {
    console.log(`BuildLink API Server running on port ${PORT}`);
  });
}

startServer();
