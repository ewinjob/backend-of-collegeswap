const College = require('../models/collegeModel');

// Get all colleges from MongoDB
exports.getAllColleges = async (req, res) => {
  try {
    const allColleges = await College.find().sort({ order: 1, name: 1 });
    return res.status(200).json(allColleges);
  } catch (err) {
    console.error('Error fetching colleges:', err);
    return res.status(500).json({ error: 'Failed to retrieve colleges', details: err.message });
  }
};

// Add a new college to MongoDB (used when a student's college is not listed)
exports.addCollege = async (req, res) => {
  const { name, district } = req.body;

  if (!name || !name.trim() || name.trim().length < 3) {
    return res.status(400).json({ error: 'College name must be at least 3 characters.' });
  }

  const trimmedName = name.trim();

  try {
    // Check if college already exists (case-insensitive)
    const escaped = trimmedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const existing = await College.findOne({ name: { $regex: `^${escaped}$`, $options: 'i' } });
    if (existing) {
      return res.status(200).json(existing);
    }

    // Generate a unique slug id
    let baseId = trimmedName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    if (!baseId) baseId = `college_${Date.now()}`;

    let uniqueId = baseId;
    const idExists = await College.findOne({ id: uniqueId });
    if (idExists) {
      uniqueId = `${baseId}_${Date.now().toString().slice(-4)}`;
    }

    const count = await College.countDocuments();
    const newCollege = await College.create({
      id: uniqueId,
      name: trimmedName,
      district: district ? district.trim() : '',
      order: count + 1
    });

    return res.status(201).json(newCollege);
  } catch (err) {
    console.error('Error adding college:', err);
    return res.status(500).json({ error: 'Failed to add college', details: err.message });
  }
};
