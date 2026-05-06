const mongoose = require('mongoose');

const movieSchema = new mongoose.Schema({
  title: { type: String, required: true },
  genres: [{ type: String, required: true }],
  description: { type: String, required: true },
  releaseDate: { type: Date, required: true },
  duration: { type: Number, required: true },
  language: { type: String, required: true },
  rating: { type: Number, default: 0 },
  posterImage: { type: String, required: true },
  trailerUrl: { type: String },
  status: { 
    type: String, 
    enum: ['Now Showing', 'Coming Soon', 'Ended'], 
    default: 'Coming Soon' 
  },
  director: { type: String, required: true },
  posterPublicId: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Movie', movieSchema);