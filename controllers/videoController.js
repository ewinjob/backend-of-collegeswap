const fs = require('fs/promises');
const path = require('path');
const Videos = require('../models/uploadVideoModel');
const User = require('../models/userModel');

const uploadsRoot = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.join(__dirname, '..', 'uploads');
const videosDirectory = path.join(uploadsRoot, 'videos');
const validWebUrl = (value) => {
  if (!value) return true;
  try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch { return false; }
};

exports.getShowcaseVideos = async (_req, res) => {
  try {
    const videos = await Videos.find()
      .select('title description tools link githubLink name course campus video createdAt postedTime')
      .sort({ createdAt: -1 })
      .limit(12)
      .lean();
    res.json(videos.map((video) => ({
      ...video,
      link: validWebUrl(video.link) ? video.link : '',
      githubLink: validWebUrl(video.githubLink) ? video.githubLink : '',
    })));
  } catch (error) {
    console.error('[getShowcaseVideos]', error.message);
    res.status(500).json({ error: 'Could not load student videos.' });
  }
};

exports.uploadVideos = async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Select a video to upload.' });
  const { title, description, link = '', githubLink = '', tools = '[]' } = req.body;
  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const cleanDescription = typeof description === 'string' ? description.trim() : '';

  if (!cleanTitle || cleanTitle.length > 100) {
    await fs.unlink(req.file.path).catch(() => {});
    return res.status(400).json({ error: 'Project title is required and must be under 100 characters.' });
  }
  if (!cleanDescription || cleanDescription.length > 2000) {
    await fs.unlink(req.file.path).catch(() => {});
    return res.status(400).json({ error: 'Add a description of up to 2,000 characters.' });
  }
  if (typeof link !== 'string' || link.length > 2048 || !validWebUrl(link.trim()) || typeof githubLink !== 'string' || githubLink.length > 2048 || !validWebUrl(githubLink.trim())) {
    await fs.unlink(req.file.path).catch(() => {});
    return res.status(400).json({ error: 'Project link must be a valid http or https URL.' });
  }

  let cleanTools;
  try {
    const parsedTools = typeof tools === 'string' ? JSON.parse(tools) : tools;
    cleanTools = (Array.isArray(parsedTools) ? parsedTools : String(parsedTools || '').split(','))
      .map((tool) => String(tool).trim()).filter(Boolean).slice(0, 12);
  } catch {
    await fs.unlink(req.file.path).catch(() => {});
    return res.status(400).json({ error: 'Technologies must be a valid list.' });
  }

  try {
    const user = await User.findById(req.payload).select('name email college branch semester avatar');
    if (!user) {
      await fs.unlink(req.file.path).catch(() => {});
      return res.status(401).json({ error: 'Your student account could not be verified. Please sign in again.' });
    }
    if (!user.college?.trim()) {
      await fs.unlink(req.file.path).catch(() => {});
      return res.status(400).json({ error: 'Add your college to your profile before sharing a video.' });
    }

    const video = await Videos.create({
      title: cleanTitle,
      description: cleanDescription,
      tools: cleanTools,
      link: link.trim(),
      githubLink: githubLink.trim(),
      name: user.name,
      email: user.email,
      campus: user.college,
      course: [user.branch, user.semester && `Semester ${user.semester}`].filter(Boolean).join(' · '),
      video: `/uploads/videos/${path.basename(req.file.filename)}`,
      owner: user._id,
    });
    res.status(201).json({ message: 'Your project video is live.', video });
  } catch (error) {
    await fs.unlink(req.file.path).catch(() => {});
    console.error('[uploadVideos]', error.message);
    res.status(500).json({ error: 'The video could not be saved. Please try again.' });
  }
};

exports.getMyVideos = async (req, res) => {
  try {
    const videos = await Videos.find({ owner: req.payload }).sort({ createdAt: -1 }).limit(30).lean();
    res.json(videos);
  } catch (error) {
    console.error('[getMyVideos]', error.message);
    res.status(500).json({ error: 'Could not load your uploaded videos.' });
  }
};

exports.deleteVideo = async (req, res) => {
  try {
    const video = await Videos.findOneAndDelete({ _id: req.params.id, owner: req.payload });
    if (!video) return res.status(404).json({ error: 'Video not found or you do not own it.' });
    if (video.video?.startsWith('/uploads/videos/')) {
      const filename = path.basename(video.video);
      await fs.unlink(path.join(videosDirectory, filename)).catch((error) => {
        if (error.code !== 'ENOENT') console.warn('[deleteVideo] Could not remove video file:', error.message);
      });
    }
    res.json({ message: 'Video deleted.' });
  } catch (error) {
    if (error.name === 'CastError') return res.status(400).json({ error: 'Invalid video id.' });
    console.error('[deleteVideo]', error.message);
    res.status(500).json({ error: 'Could not delete this video.' });
  }
};
