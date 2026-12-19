const User = require('../models/User');
const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const generateToken = require('../utils/generateToken');

const ok = (res, status, message, data) => res.status(status).json({ success: true, message, data });

// POST /api/auth/register
const register = async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) throw new ApiError(409, 'An account with this email already exists');

  const user = await User.create({ name, email, password });
  ok(res, 201, 'Account created successfully', { user, token: generateToken(user._id) });
};

// POST /api/auth/login
const login = async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  // Same message for unknown email and wrong password: don't reveal which one failed.
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  ok(res, 200, 'Logged in successfully', { user, token: generateToken(user._id) });
};

// GET /api/auth/me
const getMe = async (req, res) => {
  ok(res, 200, 'Current user fetched', { user: req.user });
};

// PUT /api/auth/me  (name, email, optional password change)
const updateMe = async (req, res) => {
  const { name, email, newPassword, currentPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  if (newPassword) {
    if (!(await user.comparePassword(currentPassword))) {
      throw new ApiError(400, 'Current password is incorrect');
    }
    user.password = newPassword;
  }

  if (email && email !== user.email) {
    const taken = await User.findOne({ email, _id: { $ne: user._id } });
    if (taken) throw new ApiError(409, 'An account with this email already exists');
    user.email = email;
  }
  if (name) user.name = name;

  await user.save();
  ok(res, 200, 'Profile updated successfully', { user });
};

// DELETE /api/auth/me  (requires password; also removes the user's applications)
const deleteMe = async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(req.body.password))) {
    throw new ApiError(400, 'Password is incorrect');
  }

  await Application.deleteMany({ userId: user._id });
  await user.deleteOne();
  ok(res, 200, 'Account and all application data deleted', null);
};

module.exports = { register, login, getMe, updateMe, deleteMe };
