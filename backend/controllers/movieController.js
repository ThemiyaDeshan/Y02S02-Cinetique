const Movie = require('../models/Movie');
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

// POST /movies
exports.addMovie = [
  upload.single('posterImage'),
  async (req, res) => {
    try {
      let genres = [];
      if (req.body.genres) {
        if (typeof req.body.genres === 'string') {
          genres = JSON.parse(req.body.genres);
        } else {
          genres = req.body.genres;
        }
      }

      let posterImage = '';
      let posterPublicId = '';

      if (req.file) {
        const result = await uploadToCloudinary(req.file.buffer, 'uploads/movies');
        posterImage   = result.secure_url;
        posterPublicId = result.public_id;
      }

      const movie = new Movie({
        ...req.body,
        genres,
        posterImage,
        posterPublicId
      });

      await movie.save();
      res.status(201).json({ msg: 'Movie added', movie });
    } catch (err) {
      console.error('Add movie error:', err);
      res.status(500).json({ msg: 'Server error', error: err.message });
    }
  }
];

// GET /movies
exports.getMovies = async (req, res) => {
  try {
    const { search, genres } = req.query;
    let query = {};

    if (search) {
      query.title = { $regex: search, $options: 'i' };
    }

    if (genres) {
      const genreList = genres.split(',');
      query.genres = { $in: genreList };
    }

    const movies = await Movie.find(query).sort({ releaseDate: -1 });
    res.json(movies);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
};

// PUT /movies/:id
exports.updateMovie = [
  upload.single('posterImage'),
  async (req, res) => {
    try {
      let updateData = { ...req.body };

      if (req.body.genres) {
        try {
          updateData.genres = typeof req.body.genres === 'string'
            ? JSON.parse(req.body.genres)
            : req.body.genres;
        } catch (err) {
          console.error('Error parsing genres:', err);
        }
      }

      if (req.file) {
        const result = await uploadToCloudinary(req.file.buffer, 'uploads/movies');
        updateData.posterImage    = result.secure_url;
        updateData.posterPublicId = result.public_id;

        const existing = await Movie.findById(req.params.id).select('posterPublicId');
        if (existing?.posterPublicId) {
          const { deleteFromCloudinary } = require('../utils/cloudinaryUpload');
          await deleteFromCloudinary(existing.posterPublicId);
        }
      }

      const movie = await Movie.findByIdAndUpdate(req.params.id, updateData, { new: true });
      if (!movie) return res.status(404).json({ msg: 'Movie not found' });

      res.json({ msg: 'Movie updated', movie });
    } catch (err) {
      console.error('Update movie error:', err);
      res.status(500).json({ msg: 'Server error' });
    }
  }
];

// DELETE /movies/:id
exports.deleteMovie = async (req, res) => {
  try {
    const movie = await Movie.findById(req.params.id);
    if (!movie) return res.status(404).json({ msg: 'Movie not found' });

    if (movie.posterPublicId) {
      const { deleteFromCloudinary } = require('../utils/cloudinaryUpload');
      await deleteFromCloudinary(movie.posterPublicId);
    }

    await movie.deleteOne();
    res.json({ msg: 'Movie deleted' });
  } catch (err) {
    console.error('Delete movie error:', err);
    res.status(500).json({ msg: 'Server error' });
  }
};