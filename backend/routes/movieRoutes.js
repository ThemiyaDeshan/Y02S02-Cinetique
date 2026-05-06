const express = require('express');
const { addMovie, getMovies, updateMovie, deleteMovie } = require('../controllers/movieController');
const { auth, isAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', auth, isAdmin, addMovie);
router.get('/', getMovies);
router.put('/:id', auth, isAdmin, updateMovie);
router.delete('/:id', auth, isAdmin, deleteMovie);

module.exports = router;