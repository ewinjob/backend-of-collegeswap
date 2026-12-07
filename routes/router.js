const express = require('express');
const router = express.Router();

const productController = require('../controllers/productController');
const userController = require('../controllers/userController');
const collegeController = require('../controllers/collegeController');
const videoController = require('../controllers/videoController')
const projectController = require('../controllers/projectController');
const adminController = require('../controllers/adminController');
const adminMiddleware = require('../middlewares/adminMiddleware');
const jwtMiddleware = require('../middlewares/jwtMiddleware');
const imageUploadMiddleware = require('../middlewares/imageUploadMiddleware');
const videoUploadMiddleware = require('../middlewares/videoUploadMiddleware');

// ==========================================
// 1. PUBLIC ROUTES (Accessible to any student)
// ==========================================

// Browse all items with optional search & college filter
router.get('/products', productController.getAllProducts);

// Get all colleges from database
router.get('/colleges', collegeController.getAllColleges);

// Add a new college to database
router.post('/colleges', collegeController.addCollege);

// View single product details
router.get('/products/:id', productController.getProductById);

// Student registration (Returns user + JWT token)
router.post('/register', userController.register);

// Student login (Returns user + JWT token)
router.post('/login', userController.login);

// Google Sign-In with Profile Picture (Returns user + JWT token)
router.post('/google-login', userController.googleLogin);

// Public / Admin list of students
router.get('/users', adminMiddleware, userController.getAllUsers);
router.post('/admin/login', adminController.login);
router.get('/admin/session', adminMiddleware, adminController.session);

// Public student project showcase
router.get('/projects', projectController.getProjects);
router.get('/uploads', videoController.getShowcaseVideos);


// ==========================================
// 2. PROTECTED ROUTES (Requires valid JWT Token)
// ==========================================

// Add / Post a new swap item (must be logged in)
router.post('/products', jwtMiddleware, imageUploadMiddleware, productController.addProduct);

// Get current logged-in student's own uploaded listings
router.get('/user-products', jwtMiddleware, productController.getUserProducts);

// Get current student's authenticated profile details
router.get('/profile', jwtMiddleware, userController.getProfile);

// Update current student's profile details
router.put('/profile', jwtMiddleware, userController.updateProfile);

// Update listing status (Active / Sold)
router.patch('/products/:id', jwtMiddleware, productController.updateProductStatus);

// Delete an item
router.delete('/products/:id', jwtMiddleware, productController.deleteProduct);

// Students can manage only projects attached to their own account
router.get('/my-projects', jwtMiddleware, projectController.getMyProjects);
router.post('/projects', jwtMiddleware, projectController.createProject);
router.put('/projects/:id', jwtMiddleware, projectController.updateProject);
router.delete('/projects/:id', jwtMiddleware, projectController.deleteProject);


// upload video
router.post('/uploads', jwtMiddleware, videoUploadMiddleware, videoController.uploadVideos);
router.get('/my-uploads', jwtMiddleware, videoController.getMyVideos);
router.delete('/uploads/:id', jwtMiddleware, videoController.deleteVideo);

module.exports = router;
