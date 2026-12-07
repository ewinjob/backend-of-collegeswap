const Project = require('../models/projectModel');

const categories = ['Web app', 'Mobile app', 'AI / ML', 'Hardware', 'Design', 'Research', 'Other'];
const validUrl = (value) => {
  if (!value) return true;
  try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch { return false; }
};

function projectInput(body) {
  const fields = ['title', 'description', 'category', 'coverImage', 'liveUrl', 'githubUrl', 'demoUrl'];
  const input = {};
  fields.forEach((field) => { if (body[field] !== undefined) input[field] = typeof body[field] === 'string' ? body[field].trim() : body[field]; });
  if (body.technologies !== undefined) {
    input.technologies = (Array.isArray(body.technologies) ? body.technologies : String(body.technologies).split(','))
      .map((value) => String(value).trim()).filter(Boolean).slice(0, 12);
  }
  return input;
}

function validateProject(input, partial = false) {
  if (!partial && (!input.title || !input.description || !input.category)) return 'Add a title, description, and category.';
  if (input.title !== undefined && (!input.title || input.title.length > 100)) return 'Title must be between 1 and 100 characters.';
  if (input.description !== undefined && (!input.description || input.description.length > 2000)) return 'Description must be between 1 and 2,000 characters.';
  if (input.category !== undefined && !categories.includes(input.category)) return 'Choose a valid project category.';
  for (const field of ['coverImage', 'liveUrl', 'githubUrl', 'demoUrl']) {
    if (input[field] !== undefined && !validUrl(input[field])) return `${field} must be a valid http or https URL.`;
  }
  return '';
}

exports.getProjects = async (req, res) => {
  try {
    const { search = '', category = '', sort = 'recent', page = '1' } = req.query;
    const filter = {};
    if (category && categories.includes(category)) filter.category = category;
    const query = search.trim().slice(0, 100);
    if (query) filter.$text = { $search: query };
    const pageNumber = Math.max(1, Math.min(10000, Number.parseInt(page, 10) || 1));
    const sortBy = sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };
    const [projects, total] = await Promise.all([
      Project.find(filter).populate('owner', 'name avatar college branch semester').sort(sortBy).skip((pageNumber - 1) * 12).limit(12).lean(),
      Project.countDocuments(filter),
    ]);
    res.json({ projects, total, page: pageNumber, pages: Math.ceil(total / 12) });
  } catch (err) {
    console.error('[getProjects]', err.message);
    res.status(500).json({ error: 'Could not load projects.' });
  }
};

exports.getMyProjects = async (req, res) => {
  try {
    const projects = await Project.find({ owner: req.payload }).sort({ updatedAt: -1 }).lean();
    res.json(projects);
  } catch (err) {
    console.error('[getMyProjects]', err.message);
    res.status(500).json({ error: 'Could not load your projects.' });
  }
};

exports.createProject = async (req, res) => {
  const input = projectInput(req.body);
  const error = validateProject(input);
  if (error) return res.status(400).json({ error });
  try {
    const project = await Project.create({ ...input, owner: req.payload });
    const saved = await Project.findById(project._id).populate('owner', 'name avatar college branch semester').lean();
    res.status(201).json(saved);
  } catch (err) {
    console.error('[createProject]', err.message);
    res.status(500).json({ error: 'Could not publish your project.' });
  }
};

exports.updateProject = async (req, res) => {
  const input = projectInput(req.body);
  const error = validateProject(input, true);
  if (error) return res.status(400).json({ error });
  try {
    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, owner: req.payload }, { $set: input },
      { new: true, runValidators: true }
    ).populate('owner', 'name avatar college branch semester').lean();
    if (!project) return res.status(404).json({ error: 'Project not found or you do not own it.' });
    res.json(project);
  } catch (err) {
    if (err.name === 'CastError') return res.status(400).json({ error: 'Invalid project id.' });
    console.error('[updateProject]', err.message);
    res.status(500).json({ error: 'Could not update your project.' });
  }
};

exports.deleteProject = async (req, res) => {
  try {
    const project = await Project.findOneAndDelete({ _id: req.params.id, owner: req.payload });
    if (!project) return res.status(404).json({ error: 'Project not found or you do not own it.' });
    res.json({ message: 'Project deleted.' });
  } catch (err) {
    if (err.name === 'CastError') return res.status(400).json({ error: 'Invalid project id.' });
    console.error('[deleteProject]', err.message);
    res.status(500).json({ error: 'Could not delete your project.' });
  }
};
