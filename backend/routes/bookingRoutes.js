const express = require('express');
const {
  getAvailableSeats,
  createBooking,
  getUserBookings,
  getAllBookings,
  updateBookingStatus,
  deleteBooking,
  updateBooking
} = require('../controllers/bookingController');
const { auth, isAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/seats/:showtimeId', auth, getAvailableSeats);
router.post('/', auth, createBooking);
router.get('/my-bookings', auth, getUserBookings);
router.get('/all', auth, isAdmin, getAllBookings);
router.put('/:id/status', auth, isAdmin, updateBookingStatus);
router.delete('/:id', auth, deleteBooking);
router.put('/:id', auth, updateBooking);

module.exports = router;