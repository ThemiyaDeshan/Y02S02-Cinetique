require('dotenv').config();
const User = require('./models/User');
const connectDB = require('./config/db');
const bcrypt = require('bcryptjs');

const seedAdmin = async () => {
  try {
    await connectDB();
    
    await User.deleteOne({ email: 'admin@movieapp.com' });
    console.log('🗑️  Removed existing admin');
    
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('admin123', salt);
    
    const admin = new User({
      name: 'Admin',
      email: 'admin@movieapp.com',
      password: hashedPassword,
      role: 'admin'
    });
    
    await admin.save();
    console.log('✅ Admin seeded successfully');
    console.log('📧 Email: admin@movieapp.com');
    console.log('🔑 Password: admin123');
    console.log('🔒 Password hash:', admin.password);
    
    const test = await bcrypt.compare('admin123', admin.password);
    console.log('✅ Verification:', test ? 'PASSED' : 'FAILED');
    
    process.exit();
  } catch (error) {
    console.error('❌ Error seeding admin:', error);
    process.exit(1);
  }
};

seedAdmin();