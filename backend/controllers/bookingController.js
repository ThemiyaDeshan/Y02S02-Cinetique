const Booking = require('../models/Booking');
const Showtime = require('../models/Showtime');
const CinemaHall = require('../models/CinemaHall');
const Movie = require('../models/Movie');
const User = require('../models/User');
const multer = require('multer');
const { uploadToCloudinary } = require('../utils/cloudinaryUpload');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only images allowed'));
  }
});

// GET available seats for a showtime
exports.getAvailableSeats = async (req, res) => {
  try {
    const { showtimeId } = req.params;

    const showtime = await Showtime.findById(showtimeId).populate('hall');
    if (!showtime) {
      return res.status(404).json({ msg: 'Showtime not found' });
    }

    const bookings = await Booking.find({
      showtime: showtimeId,
      status: { $in: ['pending_verification', 'confirmed'] }
    });

    const bookedSeats  = [];
    const pendingSeats = [];

    bookings.forEach(booking => {
      booking.seats.forEach(seat => {
        if (booking.status === 'confirmed') {
          bookedSeats.push(seat.seatId);
        } else if (booking.status === 'pending_verification') {
          pendingSeats.push(seat.seatId);
        }
      });
    });

    res.json({
      hall:        showtime.hall,
      bookedSeats: [...new Set(bookedSeats)],
      pendingSeats:[...new Set(pendingSeats)],
      rows:        showtime.hall.rows,
      columns:     showtime.hall.columns
    });
  } catch (err) {
    console.error('Get available seats error:', err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// CREATE booking
exports.createBooking = [
  upload.single('slipImage'),
  async (req, res) => {
    try {
      const { showtimeId, seats, totalAmount, paymentMethod } = req.body;
      const userId = req.user.id;

      const parsedSeats = JSON.parse(seats);

      const existingBookings = await Booking.find({
        showtime: showtimeId,
        status: { $in: ['pending_verification', 'confirmed'] },
        'seats.seatId': { $in: parsedSeats.map(s => s.seatId) }
      });

      if (existingBookings.length > 0) {
        const conflictingSeats = existingBookings.flatMap(b =>
          b.seats.map(s => ({ seatId: s.seatId, status: b.status }))
        );
        return res.status(400).json({
          msg: 'Some seats are no longer available',
          conflictingSeats
        });
      }

      const bookingData = {
        user: userId,
        showtime: showtimeId,
        seats: parsedSeats,
        totalAmount: parseFloat(totalAmount),
        paymentMethod
      };

      if (paymentMethod === 'slip' && req.file) {
        const result = await uploadToCloudinary(req.file.buffer, 'uploads/slips');
        bookingData.slipImage    = result.secure_url;
        bookingData.slipPublicId = result.public_id;
      }

      const booking = new Booking(bookingData);
      await booking.save();

      const populated = await Booking.findById(booking._id)
        .populate('user', 'name email')
        .populate({
          path: 'showtime',
          populate: [
            { path: 'movie', select: 'title duration' },
            { path: 'hall',  select: 'name location'  }
          ]
        });

      res.status(201).json({ msg: 'Booking created successfully', booking: populated });
    } catch (err) {
      console.error('Create booking error:', err);

      if (err.code === 11000) {
        return res.status(400).json({
          msg: 'These seats were just booked by someone else. Please try again.',
          duplicateError: true
        });
      }

      res.status(500).json({ msg: 'Server error', error: err.message });
    }
  }
];

// GET user's bookings
exports.getUserBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user.id })
      .populate({
        path: 'showtime',
        populate: [
          { path: 'movie', select: 'title duration posterImage' },
          { path: 'hall',  select: 'name location' }
        ]
      })
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// GET all bookings
exports.getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate('user', 'name email')
      .populate({
        path: 'showtime',
        populate: [
          { path: 'movie', select: 'title duration' },
          { path: 'hall',  select: 'name location' }
        ]
      })
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// UPDATE booking status (admin verify/cancel)
exports.updateBookingStatus = async (req, res) => {
  try {
    const { status, verificationNote } = req.body;
    const { id } = req.params;

    const existingBooking = await Booking.findById(id);

    if (!existingBooking) {
      return res.status(404).json({ msg: 'Booking not found' });
    }

    if (status === 'cancelled') {
      const cancelledBooking = existingBooking.toObject();

      await Booking.findByIdAndDelete(id);

      const user     = await User.findById(cancelledBooking.user).select('name email');
      const showtime = await Showtime.findById(cancelledBooking.showtime)
        .populate('movie', 'title duration')
        .populate('hall',  'name location');

      const populatedBooking = { ...cancelledBooking, user, showtime };

      return res.json({
        msg:     'Booking cancelled and seats released successfully',
        booking: populatedBooking,
        status:  'cancelled'
      });
    }

    const updateData = {
      status,
      verifiedBy: req.user.id,
      verifiedAt: status === 'confirmed' ? new Date() : null
    };

    if (verificationNote) {
      updateData.verificationNote = verificationNote;
    }

    const booking = await Booking.findByIdAndUpdate(id, updateData, {
      new: true,
      returnDocument: 'after'
    })
      .populate('user', 'name email')
      .populate({
        path: 'showtime',
        populate: [
          { path: 'movie', select: 'title duration' },
          { path: 'hall',  select: 'name location'  }
        ]
      });

    if (!booking) {
      return res.status(404).json({ msg: 'Booking not found' });
    }

    res.json({ msg: 'Booking status updated', booking });
  } catch (err) {
    console.error('Update booking status error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};

// DELETE booking
exports.deleteBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ msg: 'Booking not found' });
    }

    if (booking.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ msg: 'Not authorized' });
    }

    if (booking.status !== 'pending_verification' && req.user.role !== 'admin') {
      return res.status(400).json({ msg: 'Cannot cancel this booking at this stage' });
    }

    await Booking.findByIdAndDelete(req.params.id);
    res.json({ msg: 'Booking cancelled and seats released successfully' });
  } catch (err) {
    console.error('Delete booking error:', err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// UPDATE booking
exports.updateBooking = [
  upload.single('slipImage'),
  async (req, res) => {
    try {
      const { id }   = req.params;
      const { seats, totalAmount } = req.body;

      const booking = await Booking.findById(id);

      if (!booking) {
        return res.status(404).json({ msg: 'Booking not found' });
      }

      if (booking.user.toString() !== req.user.id) {
        return res.status(403).json({ msg: 'Not authorized' });
      }

      if (booking.status !== 'pending_verification') {
        return res.status(400).json({ msg: 'Cannot update booking after verification' });
      }

      const parsedSeats = JSON.parse(seats);
      const existingBookings = await Booking.find({
        _id:     { $ne: id },
        showtime: booking.showtime,
        status:  { $in: ['pending_verification', 'confirmed'] },
        'seats.seatId': { $in: parsedSeats.map(s => s.seatId) }
      });

      if (existingBookings.length > 0) {
        return res.status(400).json({ msg: 'Some seats are no longer available' });
      }

      booking.seats       = parsedSeats;
      booking.totalAmount = parseFloat(totalAmount);

      if (req.file) {
        const result = await uploadToCloudinary(req.file.buffer, 'uploads/slips');
        booking.slipImage    = result.secure_url;
        booking.slipPublicId = result.public_id;
      }

      await booking.save();

      const populated = await Booking.findById(booking._id)
        .populate('user', 'name email')
        .populate({
          path: 'showtime',
          populate: [
            { path: 'movie', select: 'title duration' },
            { path: 'hall',  select: 'name location'  }
          ]
        });

      res.json({ msg: 'Booking updated successfully', booking: populated });
    } catch (err) {
      console.error(err);
      res.status(500).json({ msg: 'Server error' });
    }
  }
];