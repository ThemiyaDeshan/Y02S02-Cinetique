const express = require('express');
const router  = express.Router();
const multer  = require('multer');
const path    = require('path');
const { auth, isAdmin } = require('../middleware/authMiddleware');
const { uploadToCloudinary } = require('../utils/cloudinaryUpload');
const {
  createTicket,
  getMyTickets,
  getAllTickets,
  getTicketById,
  updateTicket,
  deleteTicket,
  addReply
} = require('../controllers/ticketController');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|pdf/;
    if (allowed.test(path.extname(file.originalname).toLowerCase())) {
      cb(null, true);
    } else {
      cb(new Error('Only images and PDFs allowed'));
    }
  }
});

const handleCloudinaryUpload = async (req, res, next) => {
  if (!req.file) return next();
  try {
    const result = await uploadToCloudinary(req.file.buffer, 'uploads/tickets');
    req.cloudinaryUrl      = result.secure_url;
    req.cloudinaryPublicId = result.public_id;
    next();
  } catch (err) {
    console.error('Cloudinary ticket upload error:', err);
    res.status(500).json({ msg: 'File upload failed', error: err.message });
  }
};

router.post('/',          auth,           upload.single('attachment'), handleCloudinaryUpload, createTicket);
router.get('/mine',       auth,           getMyTickets);
router.get('/',           auth, isAdmin,  getAllTickets);

router.post('/:id/reply', auth, isAdmin,  addReply);

router.get('/:id',        auth,           getTicketById);
router.put('/:id',        auth, isAdmin,  updateTicket);
router.delete('/:id',     auth,           deleteTicket);

module.exports = router;