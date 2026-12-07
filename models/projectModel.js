const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, required: true, trim: true, maxlength: 2000 },
  category: { type: String, required: true, enum: ['Web app', 'Mobile app', 'AI / ML', 'Hardware', 'Design', 'Research', 'Other'] },
  technologies: { type: [String], default: [], validate: [v => v.length <= 12, 'Use up to 12 technologies'] },
  coverImage: { type: String, default: '', maxlength: 2048 },
  liveUrl: { type: String, default: '', maxlength: 2048 },
  githubUrl: { type: String, default: '', maxlength: 2048 },
  demoUrl: { type: String, default: '', maxlength: 2048 },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'users', required: true, index: true },
}, { timestamps: true });

projectSchema.index({ createdAt: -1 });
projectSchema.index({ title: 'text', description: 'text', technologies: 'text' });

module.exports = mongoose.model('projects', projectSchema);
