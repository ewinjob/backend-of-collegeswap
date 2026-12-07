const mongoose = require('mongoose');
const products = require('../models/productModel');
const path = require('path');
const fs = require('fs/promises');
const User = require('../models/userModel');
const uploadsRoot = process.env.UPLOADS_DIR ? path.resolve(process.env.UPLOADS_DIR) : path.join(__dirname, '..', 'uploads');

const parseBoolean = (value) => value === true || value === 'true';
const isWebUrl = (value) => {
  if (!value) return false;
  try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch { return false; }
};
const removeUploadedFiles = (files = []) => Promise.all(files.map((file) => fs.unlink(file.path).catch(() => {})));

// 1. Add / Upload a New Swap Item (Protected by jwtMiddleware)
exports.addProduct = async (req, res) => {
  console.log('Inside addProduct controller function');

  const {
    title,
    price,
    originalPrice,
    isFree,
    isSwap,
    category,
    categoryId,
    college,
    collegeId,
    condition,
    image,
    description,
    sellerName,
    sellerPhone,
    sellerEmail,
    meetupLocation
  } = req.body;

  try {
    const user = await User.findById(req.payload).select('name email phone college collegeId');
    if (!user) {
      await removeUploadedFiles(req.files);
      return res.status(401).json({ error: 'Sign in again before posting a listing.' });
    }
    if (!user.phone) {
      await removeUploadedFiles(req.files);
      return res.status(400).json({ error: 'Add your WhatsApp number to your profile before posting an item.' });
    }
    if (!title?.trim() || title.trim().length > 120 || !category?.trim() || !condition?.trim()) {
      await removeUploadedFiles(req.files);
      return res.status(400).json({ error: 'Add a title, category, and condition for your item.' });
    }
    const resolvedCollege = user.college?.trim() || college?.trim();
    const resolvedCollegeId = user.collegeId || collegeId || '';
    if (!resolvedCollege) {
      await removeUploadedFiles(req.files);
      return res.status(400).json({ error: 'Choose a college in your profile before posting.' });
    }
    const numericPrice = Number(price || 0);
    if (!Number.isFinite(numericPrice) || numericPrice < 0 || (!parseBoolean(isFree) && !parseBoolean(isSwap) && numericPrice <= 0)) {
      await removeUploadedFiles(req.files);
      return res.status(400).json({ error: 'Enter a valid price, or choose swap or free.' });
    }
    const imageUrl = typeof image === 'string' && isWebUrl(image.trim()) ? image.trim() : '';
    if (!req.files?.length && !imageUrl) {
      await removeUploadedFiles(req.files);
      return res.status(400).json({ error: 'Add a product photo or a valid image link.' });
    }
    const images = req.files?.length
      ? req.files.map((file) => `/uploads/images/${path.basename(file.filename)}`)
      : [imageUrl];

    const newProduct = new products({
      userId: String(user._id),
      title: title.trim(),
      price: parseBoolean(isFree) || parseBoolean(isSwap) ? 0 : numericPrice,
      originalPrice: originalPrice ? Number(originalPrice) : null,
      isFree: parseBoolean(isFree),
      isSwap: parseBoolean(isSwap),
      category,
      categoryId,
      college: resolvedCollege,
      collegeId: resolvedCollegeId,
      condition,
      image: images,
      description: typeof description === 'string' ? description.trim().slice(0, 2000) : '',
      sellerName: user.name,
      sellerPhone: user.phone,
      sellerEmail: user.email,
      meetupLocation: typeof meetupLocation === 'string' ? meetupLocation.trim().slice(0, 160) : '',
      status: 'Active',
      postedTime: 'Just now'
    });

    await newProduct.save();
    res.status(201).json(newProduct);
  } catch (err) {
    await removeUploadedFiles(req.files);
    console.error('Error adding product:', err);
    res.status(500).json({ error: 'Failed to add product', details: err.message });
  }
};

// 2. Get All Products (Public, with optional search, college, category, dealType filters)
exports.getAllProducts = async (req, res) => {
  console.log('Inside getAllProducts controller function');

  const search = req.query.search || '';
  const college = req.query.college || 'all';
  const category = req.query.category || 'all';
  const dealType = req.query.dealType || 'all';

  try {
    const query = {};

    // Search filter (matches title, category, or college)
    if (search.trim()) {
      query.$or = [
        { title: { $regex: search.trim(), $options: 'i' } },
        { category: { $regex: search.trim(), $options: 'i' } },
        { college: { $regex: search.trim(), $options: 'i' } }
      ];
    }

    // College filter
    if (college && college !== 'all') {
      query.collegeId = college;
    }

    // Category filter
    if (category && category !== 'all') {
      query.categoryId = category;
    }

    // Deal type filter
    if (dealType === 'free') query.isFree = true;
    else if (dealType === 'swap') query.isSwap = true;
    else if (dealType === 'sell') {
      query.isFree = false;
      query.isSwap = false;
    }

    const allProducts = await products.find(query).sort({ createdAt: -1 });
    res.status(200).json(allProducts);
  } catch (err) {
    console.error('Error fetching products:', err);
    res.status(500).json({ error: 'Failed to retrieve products', details: err.message });
  }
};

// 3. Get Single Product by ID (Public, for ProductDetails page)
exports.getProductById = async (req, res) => {
  console.log('Inside getProductById controller function');
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(404).json({ error: 'Product not found' });
  }

  try {
    const singleProduct = await products.findById(id);
    if (!singleProduct) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.status(200).json(singleProduct);
  } catch (err) {
    console.error('Error finding product:', err);
    res.status(500).json({ error: 'Failed to find product', details: err.message });
  }
};

// 4. Get Logged-In Student's Own Listings (Protected by jwtMiddleware)
exports.getUserProducts = async (req, res) => {
  console.log('Inside getUserProducts controller function');
  const userId = String(req.payload);

  try {
    const userListings = await products.find({ userId }).sort({ createdAt: -1 });
    res.status(200).json(userListings);
  } catch (err) {
    console.error('Error fetching user listings:', err);
    res.status(500).json({ error: 'Failed to retrieve student listings', details: err.message });
  }
};

// 5. Update Product Status (Active / Sold) (Protected by jwtMiddleware)
exports.updateProductStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(404).json({ error: 'Product not found' });
  }

  if (!['Active', 'Sold'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status. Must be Active or Sold.' });
  }

  try {
    const product = await products.findById(id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    if (req.role !== 'admin' && (!product.userId || String(product.userId) !== String(req.payload))) {
      return res.status(403).json({ error: 'You can only update your own listings.' });
    }

    product.status = status;
    await product.save();
    res.status(200).json(product);
  } catch (err) {
    console.error('Error updating product status:', err);
    res.status(500).json({ error: 'Failed to update product status', details: err.message });
  }
};

// 6. Delete Product by ID (Protected by jwtMiddleware or Admin)
exports.deleteProduct = async (req, res) => {
  console.log('Inside deleteProduct controller function');
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(404).json({ error: 'Product not found to delete' });
  }

  try {
    const existing = await products.findById(id);
    if (!existing) {
      return res.status(404).json({ error: 'Product not found to delete' });
    }
    if (req.role !== 'admin' && (!existing.userId || String(existing.userId) !== String(req.payload))) {
      return res.status(403).json({ error: 'You can only delete your own listings.' });
    }

    const deletedProduct = await products.findByIdAndDelete(id);
    if (Array.isArray(deletedProduct?.image)) {
      await Promise.all(deletedProduct.image.map((imageUrl) => {
        if (typeof imageUrl !== 'string' || !imageUrl.startsWith('/uploads/images/')) return Promise.resolve();
        return fs.unlink(path.join(uploadsRoot, 'images', path.basename(imageUrl))).catch(() => {});
      }));
    }
    res.status(200).json({ message: 'Product deleted successfully', item: deletedProduct });
  } catch (err) {
    console.error('Error deleting product:', err);
    res.status(500).json({ error: 'Failed to delete product', details: err.message });
  }
};
