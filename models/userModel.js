const mongoose = require('mongoose');

// Schema for Registered College Students
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true
    },
    password: {
      type: String,
      required: false // Optional for Google OAuth users
    },
    avatar: {
      type: String,
      default: '' // Holds Google profile picture or uploaded avatar URL
    },
    college: {
      type: String,
      default: ''
    },
    collegeId: {
      type: String,
      default: ''
    },
    phone: {
      type: String,
      default: ''
    },
    branch: {
      type: String,
      default: ''
    },
    semester: {
      type: String,
      default: ''
    },
    isGoogleUser: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

const users = mongoose.model('users', userSchema);

module.exports = users;
