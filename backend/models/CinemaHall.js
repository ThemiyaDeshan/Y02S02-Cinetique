const mongoose = require('mongoose');

const cinemaHallSchema = new mongoose.Schema({
  name: { type: String, required: true },
  location: { type: String, required: true },
  rows: { type: Number, required: true, min: 1 },
  columns: { type: Number, required: true, min: 1 },
  totalSeats: { type: Number, required: true },
  
  coverImage: { type: String, required: true },
  galleryImages: [{ type: String }],
  
  facilities: [{ type: String }],
  isActive: { type: Boolean, default: true },

  averageRating: {
    type: Number,
    default: 0
  },
  totalReviews: {
    type: Number,
    default: 0
  },
  ratingDistribution: {
    type: Map,
    of: Number,
    default: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  },
  coverPublicId:    { type: String, default: '' },
  galleryPublicIds: [{ type: String }]
}, { timestamps: true });

module.exports = mongoose.model('CinemaHall', cinemaHallSchema);