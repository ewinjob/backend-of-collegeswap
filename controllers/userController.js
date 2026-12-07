const User   = require('../models/userModel');
const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');

// ─── Helper: sign a 7-day JWT ─────────────────────────────────────────────
const signToken = (user) =>
  jwt.sign(
    { userId: user._id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
  console.log(signToken);
  

// ─── Helper: safe user object (never expose password) ────────────────────
const safeUser = (user) => ({
  _id:          user._id,
  name:         user.name,
  email:        user.email,
  avatar:       user.avatar    || '',
  college:      user.college   || '',
  collegeId:    user.collegeId || '',
  phone:        user.phone     || '',
  branch:       user.branch    || '',
  semester:     user.semester  || '',
  isGoogleUser: user.isGoogleUser || false,
  createdAt:    user.createdAt,
});

// ═══════════════════════════════════════════════════════════════
// 1. REGISTER  →  User.create()  saves new student to MongoDB
// ═══════════════════════════════════════════════════════════════
exports.register = async (req, res) => {
  const { name, email, password, college, collegeId, phone } = req.body;
  const normalizedEmail = typeof email === 'string' ? email.toLowerCase().trim() : '';
  const normalizedPhone = typeof phone === 'string' ? phone.replace(/\D/g, '') : '';

  // ── Validate required fields ──────────────────────────────────
  if (typeof name !== 'string' || !normalizedEmail || !password) {
    return res.status(400).json({ error: 'Name, email and password are required.' });
  }
  if (name.trim().length < 3 || name.trim().length > 100) return res.status(400).json({ error: 'Name must be between 3 and 100 characters.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (typeof password !== 'string' || password.length < 6 || password.length > 128) return res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
  const tenDigitPhone = normalizedPhone.length === 12 && normalizedPhone.startsWith('91') ? normalizedPhone.slice(2) : normalizedPhone;
  if (!/^[6-9]\d{9}$/.test(tenDigitPhone)) return res.status(400).json({ error: 'Enter a valid 10-digit Indian WhatsApp number.' });
  if (typeof college !== 'string' || college.trim().length < 3 || college.trim().length > 160) return res.status(400).json({ error: 'Choose or enter your college before creating an account.' });

  try {
    // ── Block duplicate accounts ──────────────────────────────────
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(406).json({ error: 'An account already exists with this email.' });
    }

    // ── Hash password before saving ───────────────────────────────
    const hashedPassword = await bcrypt.hash(password, 10);

    // ── CREATE new user document in MongoDB ───────────────────────
    const newUser = await User.create({
      name:         name.trim(),
      email:        normalizedEmail,
      password:     hashedPassword,
      college:      college.trim(),
      collegeId:    collegeId || '',
      phone:        tenDigitPhone,
      isGoogleUser: false,
    });

    console.log('✅ [register] User created in DB:', newUser._id, newUser.email);

    return res.status(201).json({
      message: 'Registration successful! Welcome to CollegeSwap Kerala.',
      user:    safeUser(newUser),
      token:   signToken(newUser),
    });

  } catch (err) {
    console.error('❌ [register]', err.message);
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
};

// ═══════════════════════════════════════════════════════════════
// 2. LOGIN  →  User.findOne()  looks up student in MongoDB
// ═══════════════════════════════════════════════════════════════
exports.login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    // ── FIND ONE user by email in MongoDB ─────────────────────────
    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user) {
      return res.status(404).json({ error: 'No account found with this email. Please register first.' });
    }

    // ── Google-only accounts have no password ─────────────────────
    if (user.isGoogleUser && !user.password) {
      return res.status(401).json({
        error: 'This account uses Google Sign-In. Please click "Continue with Google".',
      });
    }

    // ── Compare entered password with hashed password ─────────────
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Incorrect password. Please try again.' });
    }

    console.log('✅ [login] User found in DB:', user._id, user.email);

    return res.status(200).json({
      message: 'Login successful!',
      user:    safeUser(user),
      token:   signToken(user),
    });

  } catch (err) {
    console.error('❌ [login]', err.message);
    return res.status(500).json({ error: 'Login failed. Please try again.' });
  }
};

// ═══════════════════════════════════════════════════════════════
// 3. GOOGLE LOGIN  →  findOne() to check, create() if new user
// ═══════════════════════════════════════════════════════════════
exports.googleLogin = async (req, res) => {
  try {
    const { accessToken } = req.body;
    if (typeof accessToken !== 'string' || !accessToken.trim()) {
      return res.status(400).json({ error: 'A Google access token is required.' });
    }
    const googleResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(8000),
    });
    if (!googleResponse.ok) return res.status(401).json({ error: 'Google sign-in could not verify your account. Please try again.' });
    const googleProfile = await googleResponse.json();
    const { name, email, picture: avatar } = googleProfile;
    const emailVerified = googleProfile.email_verified === true || googleProfile.verified_email === true;
    if (typeof name !== 'string' || typeof email !== 'string' || emailVerified !== true) {
      return res.status(401).json({ error: 'Use a Google account with a verified email address.' });
    }

    // ── FIND ONE existing user by email ───────────────────────────
    let user   = await User.findOne({ email: email.toLowerCase().trim() });
    let isNew  = false;

    if (!user) {
      // ── New Google user → CREATE in MongoDB ──────────────────────
      user = await User.create({
        name,
        email:        email.toLowerCase().trim(),
        avatar:       avatar    || '',
        college:      '',
        collegeId:    '',
        isGoogleUser: true,
        // No password — Google-only account
      });

      isNew = true;
      console.log('✅ [googleLogin] New user created in DB:', user._id, user.email);

    } else {
      // ── Returning user → update avatar if Google picture changed ──
      if (avatar && user.avatar !== avatar) {
        user.avatar = avatar;
        await user.save();
        console.log('✅ [googleLogin] Avatar updated for:', user.email);
      } else {
        console.log('✅ [googleLogin] Returning user logged in:', user._id, user.email);
      }
    }

    return res.status(200).json({
      message:   isNew ? 'Google account created! Welcome to CollegeSwap.' : 'Welcome back!',
      isNewUser: isNew,
      user:      safeUser(user),
      token:     signToken(user),
    });

  } catch (err) {
    console.error('❌ [googleLogin]', err.message);
    return res.status(500).json({ error: 'Google login failed. Please try again.' });
  }
};

// ═══════════════════════════════════════════════════════════════
// 4. GET PROFILE  →  findById()  (protected route)
// ═══════════════════════════════════════════════════════════════
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.payload).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'Student not found.' });
    }
    return res.status(200).json(user);
  } catch (err) {
    console.error('❌ [getProfile]', err.message);
    return res.status(500).json({ error: 'Failed to retrieve profile.' });
  }
};

// ═══════════════════════════════════════════════════════════════
// 4b. UPDATE PROFILE  →  findByIdAndUpdate()  (protected route)
// ═══════════════════════════════════════════════════════════════
exports.updateProfile = async (req, res) => {
  const { name, phone, college, collegeId, branch, semester } = req.body;

  try {
    const updates = {};
    if (name !== undefined && name.trim()) updates.name = name.trim();
    if (phone !== undefined) updates.phone = phone.trim();
    if (college !== undefined) updates.college = college;
    if (collegeId !== undefined) updates.collegeId = collegeId;
    if (branch !== undefined) updates.branch = branch.trim();
    if (semester !== undefined) updates.semester = semester.trim();

    const updatedUser = await User.findByIdAndUpdate(
      req.payload,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-password');

    if (!updatedUser) {
      return res.status(404).json({ error: 'Student not found.' });
    }

    return res.status(200).json({
      message: 'Profile updated successfully.',
      user: safeUser(updatedUser),
    });
  } catch (err) {
    console.error('❌ [updateProfile]', err.message);
    return res.status(500).json({ error: 'Failed to update profile.' });
  }
};

// ═══════════════════════════════════════════════════════════════
// 5. GET ALL USERS  →  find()  (admin portal)
// ═══════════════════════════════════════════════════════════════
exports.getAllUsers = async (req, res) => {
  try {
    const allUsers = await User.find().select('-password').sort({ createdAt: -1 });
    return res.status(200).json(allUsers);
  } catch (err) {
    console.error('❌ [getAllUsers]', err.message);
    return res.status(500).json({ error: 'Failed to fetch students.' });
  }
};


