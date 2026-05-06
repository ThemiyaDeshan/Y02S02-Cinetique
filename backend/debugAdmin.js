require('dotenv').config();
const connectDB = require('./config/db');
const User = require('./models/User');

const debugAdmin = async () => {
  await connectDB();
  
  const admin = await User.findOne({ email: 'admin@movieapp.com' });
  
  if (!admin) {
    console.log('❌ Admin not found in database');
  } else {
    console.log('✅ Admin found:');
    console.log('Name:', admin.name);
    console.log('Email:', admin.email);
    console.log('Role:', admin.role);
    console.log('Password hash:', admin.password);
    console.log('Password length:', admin.password.length);
  }
  
  process.exit();
};

debugAdmin();