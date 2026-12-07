const mongoose = require('mongoose');

const uploadVideoSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, required: true, trim: true, maxlength: 2000 },
  tools: { type: [String], default: [], validate: [items => items.length <= 12, 'Add up to 12 technologies.'] },
  link: { type: String, default: '', maxlength: 2048 },
  githubLink: { type: String, default: '', maxlength: 2048 },
  name: { type: String, required: true, trim: true },
  course: { type: String, default: '' },
  email: { type: String, required: true, lowercase: true, trim: true },
  campus: { type: String, required: true, trim: true },
  postedTime: { type: String, default: 'just now' },
  video: { type: String, required: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'users', index: true },
}, { timestamps: true });

uploadVideoSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Videos', uploadVideoSchema);
