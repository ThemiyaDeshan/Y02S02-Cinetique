const express = require('express');
const {
  createShowtime,
  getShowtimes,
  getActiveShowtimes,
  updateShowtime,
  deleteShowtime,
  getActivePromos
} = require('../controllers/showtimeController');
const { auth, isAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', auth, isAdmin, createShowtime);
router.get('/', getShowtimes);
router.get('/active', getActiveShowtimes);
router.get('/promo', getActivePromos);
router.put('/:id', auth, isAdmin, updateShowtime);
router.delete('/:id', auth, isAdmin, deleteShowtime);

module.exports = router;