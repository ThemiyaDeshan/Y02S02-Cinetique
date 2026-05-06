const User = require('../models/User');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const createToken = (user) =>
  jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

exports.register = async (req, res) => {
  let { name, email, password } = req.body;

  name = (name || '').trim();
  email = (email || '').trim().toLowerCase();

  console.log('📝 Registration attempt:', { name, email });

  if (!name || !email || !password) {
    return res.status(400).json({ msg: 'All fields are required.' });
  }

  if (name.length < 2) {
    return res.status(400).json({ msg: 'Name must be at least 2 characters.' });
  }

  if (!isValidEmail(email)) {
    return res.status(400).json({ msg: 'Please provide a valid email address.' });
  }

  if (password.length < 8) {
    return res
      .status(400)
      .json({ msg: 'Password must be at least 8 characters.' });
  }

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res
        .status(400)
        .json({ msg: 'An account with this email already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = new User({ name, email, password: hashedPassword, role: 'user' });
    await user.save();
    console.log('✅ User saved successfully:', user.id);

    const token = createToken(user);

    return res.status(201).json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error('❌ Registration error:', err);

    if (err.code === 11000) {
      return res
        .status(400)
        .json({ msg: 'An account with this email already exists.' });
    }

    return res.status(500).json({ msg: 'Server error. Please try again.' });
  }
};

exports.login = async (req, res) => {
  let { email, password } = req.body;

  email = (email || '').trim().toLowerCase();

  console.log('🔐 Login attempt:', { email });

  if (!email || !password) {
    return res.status(400).json({ msg: 'Email and password are required.' });
  }

  if (!isValidEmail(email)) {
    return res.status(400).json({ msg: 'Please provide a valid email address.' });
  }

  try {
    const user = await User.findOne({ email });
    if (!user) {
      console.log('❌ User not found:', email);
      return res.status(400).json({ msg: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      console.log('❌ Password mismatch for:', email);
      return res.status(400).json({ msg: 'Invalid email or password.' });
    }

    const token = createToken(user);

    console.log('✅ Login successful:', { email, role: user.role });

    return res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error('❌ Login error:', err);
    return res.status(500).json({ msg: 'Server error. Please try again.' });
  }
};