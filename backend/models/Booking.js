const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  showtime: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Showtime',
    required: true
  },
  seats: [{
    row: String,
    number: Number,
    seatId: String
  }],
  totalAmount: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['pending_verification', 'confirmed', 'cancelled'],
    default: 'pending_verification'
  },
  paymentMethod: {
    type: String,
    enum: ['online', 'slip'],
    required: true
  },
  slipImage: {
    type: String,
    default: null
  },
  paymentDate: {
    type: Date,
    default: Date.now
  },
  verificationNote: {
    type: String,
    default: ''
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  verifiedAt: {
    type: Date,
    default: null
  },
  slipPublicId: { type: String, default: '' }
}, { timestamps: true });

bookingSchema.index(
  { showtime: 1, 'seats.seatId': 1 }, 
  { 
    unique: true,
    partialFilterExpression: { 
      status: { $in: ['pending_verification', 'confirmed'] }
    }
  }
);

module.exports = mongoose.model('Booking', bookingSchema);