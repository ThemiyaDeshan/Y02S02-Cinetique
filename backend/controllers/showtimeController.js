const Showtime = require('../models/Showtime');
const Movie = require('../models/Movie');
const CinemaHall = require('../models/CinemaHall');
const multer = require('multer');
const { uploadToCloudinary, deleteFromCloudinary } = require('../utils/cloudinaryUpload');

const uploadPromo = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only images allowed'));
  }
});

// POST /api/showtimes
exports.createShowtime = [
  uploadPromo.single('promoPoster'),
  async (req, res) => {
    try {
      const { movie, hall, startTime, ticketPrice, promoDurationHours = 24 } = req.body;

      const parsedPrice = parseFloat(ticketPrice);
      if (isNaN(parsedPrice) || parsedPrice < 0) {
        return res.status(400).json({ msg: 'A valid ticket price is required' });
      }

      const start = new Date(startTime);
      const now   = new Date();
      if (start <= now) {
        return res.status(400).json({ msg: 'Showtime must be scheduled for a future date and time' });
      }

      const movieDoc = await Movie.findById(movie);
      if (!movieDoc) return res.status(400).json({ msg: 'Movie not found' });
      if (movieDoc.status !== 'Now Showing') {
        return res.status(400).json({ msg: 'Only "Now Showing" movies can have showtimes' });
      }

      const hallDoc = await CinemaHall.findById(hall);
      if (!hallDoc || !hallDoc.isActive) {
        return res.status(400).json({ msg: 'Selected hall is not active' });
      }

      const end = new Date(start.getTime() + movieDoc.duration * 60000);

      const conflict = await Showtime.findOne({
        hall,
        status: 'Scheduled',
        $or: [{ startTime: { $lt: end }, endTime: { $gt: start } }]
      });

      if (conflict) {
        return res.status(400).json({ msg: 'Time conflict: Hall is already booked during this period' });
      }

      const showtimeData = {
        movie,
        hall,
        startTime: start,
        endTime:   end,
        ticketPrice: parsedPrice
      };

      if (req.file) {
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + parseInt(promoDurationHours));

        const result = await uploadToCloudinary(req.file.buffer, 'uploads/promo');
        showtimeData.promoPoster      = result.secure_url;
        showtimeData.promoPublicId    = result.public_id;
        showtimeData.promoExpiresAt   = expiresAt;
        showtimeData.isPromoActive    = true;
      }

      const showtime  = new Showtime(showtimeData);
      await showtime.save();

      const populated = await Showtime.findById(showtime._id)
        .populate('movie', 'title duration')
        .populate('hall',  'name location');

      res.status(201).json({ msg: 'Showtime created successfully', showtime: populated });
    } catch (err) {
      console.error(err);
      res.status(500).json({ msg: 'Server error', error: err.message });
    }
  }
];

// GET /api/showtimes
exports.getShowtimes = async (req, res) => {
  try {
    const showtimes = await Showtime.find({ status: 'Scheduled' })
      .populate('movie', 'title status duration posterImage')
      .populate('hall',  'name location isActive')
      .sort({ startTime: 1 });
    res.json(showtimes);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
};

// GET /api/showtimes/active
exports.getActiveShowtimes = async (req, res) => {
  try {
    const now = new Date();
    const showtimes = await Showtime.find({
      status:  'Scheduled',
      endTime: { $gt: now }
    })
      .populate('movie', 'title status duration posterImage language')
      .populate('hall',  'name location isActive')
      .sort({ startTime: 1 });
    res.json(showtimes);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
};

// GET /api/showtimes/promo
exports.getActivePromos = async (req, res) => {
  try {
    const now = new Date();

    await Showtime.updateMany(
      { isPromoActive: true, promoExpiresAt: { $lt: now } },
      { isPromoActive: false }
    );

    const activePromos = await Showtime.find({
      status:        'Scheduled',
      endTime:       { $gt: now },
      isPromoActive: true,
      promoExpiresAt:{ $gt: now },
      promoPoster:   { $ne: null }
    })
      .populate('movie', 'title duration rating')
      .populate('hall',  'name')
      .sort({ promoExpiresAt: 1 });

    res.json(activePromos);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// PUT /api/showtimes/:id
exports.updateShowtime = [
  uploadPromo.single('promoPoster'),
  async (req, res) => {
    try {
      const { startTime, ticketPrice, promoDurationHours, removePromo, keepExistingPromo } = req.body;

      const showtime = await Showtime.findById(req.params.id);
      if (!showtime) return res.status(404).json({ msg: 'Showtime not found' });

      const newStart = new Date(startTime);
      const now      = new Date();
      if (newStart <= now) {
        return res.status(400).json({ msg: 'Showtime must be scheduled for a future date and time' });
      }

      if (ticketPrice !== undefined) {
        const parsedPrice = parseFloat(ticketPrice);
        if (isNaN(parsedPrice) || parsedPrice < 0) {
          return res.status(400).json({ msg: 'A valid ticket price is required' });
        }
        showtime.ticketPrice = parsedPrice;
      }

      const movie  = await Movie.findById(showtime.movie);
      const newEnd = new Date(newStart.getTime() + movie.duration * 60000);

      const conflict = await Showtime.findOne({
        _id:    { $ne: req.params.id },
        hall:   showtime.hall,
        status: 'Scheduled',
        $or:    [{ startTime: { $lt: newEnd }, endTime: { $gt: newStart } }]
      });

      if (conflict) {
        return res.status(400).json({ msg: 'Time conflict detected' });
      }

      showtime.startTime = newStart;
      showtime.endTime   = newEnd;

      if (removePromo === 'true') {
        if (showtime.promoPublicId) {
          await deleteFromCloudinary(showtime.promoPublicId);
        }
        showtime.promoPoster   = null;
        showtime.promoPublicId = null;
        showtime.promoExpiresAt = null;
        showtime.isPromoActive  = false;
      } else if (req.file) {
        if (showtime.promoPublicId) {
          await deleteFromCloudinary(showtime.promoPublicId);
        }

        const expiresAt = new Date();
        const hours     = parseInt(promoDurationHours) || 24;
        expiresAt.setHours(expiresAt.getHours() + hours);

        const result = await uploadToCloudinary(req.file.buffer, 'uploads/promo');
        showtime.promoPoster    = result.secure_url;
        showtime.promoPublicId  = result.public_id;
        showtime.promoExpiresAt = expiresAt;
        showtime.isPromoActive  = true;
      } else if (keepExistingPromo === 'true') {
        // Keep existing promo as-is
      }

      await showtime.save();
      res.json({ msg: 'Showtime updated', showtime });
    } catch (err) {
      console.error(err);
      res.status(500).json({ msg: 'Server error' });
    }
  }
];

// DELETE /api/showtimes/:id
exports.deleteShowtime = async (req, res) => {
  try {
    const Booking = require('../models/Booking');
    const hasBookings = await Booking.exists({ showtime: req.params.id });
    if (hasBookings) {
      return res.status(400).json({
        msg: 'Cannot delete showtime: active bookings exist. Cancel bookings first.'
      });
    }

    const showtime = await Showtime.findById(req.params.id);
    if (!showtime) return res.status(404).json({ msg: 'Showtime not found' });

    if (showtime.promoPublicId) {
      await deleteFromCloudinary(showtime.promoPublicId);
    }

    await showtime.deleteOne();
    res.json({ msg: 'Showtime deleted' });
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
};