const express = require('express');
const router  = express.Router();
const multer  = require('multer');
const path    = require('path');
const { auth, isAdmin, isUser } = require('../middleware/authMiddleware');
const { uploadToCloudinary } = require('../utils/cloudinaryUpload');
const {
    createReview,
    getCinemaReviews,
    getMyReviews,
    getReview,
    updateReview,
    deleteReview,
    markHelpful,
    addReply,
    deleteReply,
    updateStatus,
    getAllReviews
} = require('../controllers/reviewController');

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|gif|webp/;
        const extname  = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);

        if (mimetype && extname) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed'));
        }
    }
});

const handleCloudinaryUploads = async (req, res, next) => {
    if (!req.files || req.files.length === 0) return next();
    try {
        const uploads = await Promise.all(
            req.files.map(file => uploadToCloudinary(file.buffer, 'uploads/reviews'))
        );
        req.cloudinaryImages = uploads.map(result => ({
            url:      result.secure_url,
            publicId: result.public_id
        }));
        next();
    } catch (err) {
        console.error('Cloudinary review upload error:', err);
        res.status(500).json({ msg: 'Image upload failed', error: err.message });
    }
};

// ============ PUBLIC ROUTES ============
router.get('/cinema/:cinemaId', getCinemaReviews);

// ============ PROTECTED USER ROUTES ============
// Must be BEFORE /:id
router.get('/my-reviews', auth, isUser, getMyReviews);

router.post('/',      auth, isUser, upload.array('images', 5), handleCloudinaryUploads, createReview);
router.put('/:id',    auth,         upload.array('images', 5), handleCloudinaryUploads, updateReview);
router.delete('/:id', auth,         deleteReview);
router.post('/:id/helpful', auth,   markHelpful);

// ============ ADMIN ROUTES ============
// Must be BEFORE /:id
router.get('/admin/all',      auth, isAdmin, getAllReviews);
router.post('/:id/reply',     auth, isAdmin, addReply);
router.delete('/:id/reply',   auth, isAdmin, deleteReply);
router.patch('/:id/status',   auth, isAdmin, updateStatus);

// Generic /:id route goes LAST
router.get('/:id', getReview);

module.exports = router;