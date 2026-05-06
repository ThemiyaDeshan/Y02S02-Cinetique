const express = require('express');
const { addCinemaHall, getCinemaHalls, updateCinemaHall, deleteCinemaHall } = require('../controllers/cinemaHallController');
const { auth, isAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', auth, isAdmin, addCinemaHall);
router.get('/', getCinemaHalls);
router.put('/:id', auth, isAdmin, updateCinemaHall);
router.delete('/:id', auth, isAdmin, deleteCinemaHall);

module.exports = router;