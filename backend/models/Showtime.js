const mongoose = require('mongoose');

const showtimeSchema = new mongoose.Schema({
  movie: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Movie',
    required: true
  },
  hall: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CinemaHall',
    required: true
  },
  startTime: {
    type: Date,
    required: true
  },
  endTime: {
    type: Date,
    required: true
  },
  ticketPrice: {
    type: Number,
    required: true,
    min: [0, 'Ticket price cannot be negative']
  },
  status: {
    type: String,
    enum: ['Scheduled', 'Cancelled'],
    default: 'Scheduled'
  },
  promoPoster: {
    type: String,
    default: null
  },
  promoExpiresAt: {
    type: Date,
    default: null
  },
  isPromoActive: {
    type: Boolean,
    default: false
  },
  promoPublicId: { type: String, default: '' }
}, { timestamps: true });

showtimeSchema.index({ hall: 1, startTime: 1, endTime: 1 });
showtimeSchema.index({ isPromoActive: 1, promoExpiresAt: 1 });

module.exports = mongoose.model('Showtime', showtimeSchema);