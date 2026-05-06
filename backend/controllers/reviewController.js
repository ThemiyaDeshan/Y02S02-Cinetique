const Review = require('../models/Review');
const CinemaHall = require('../models/CinemaHall');
const User = require('../models/User');
const mongoose = require('mongoose');
const { deleteFromCloudinary } = require('../utils/cloudinaryUpload');

// @desc    Create a new review
// @route   POST /api/reviews
// @access  Private (User only)
exports.createReview = async (req, res) => {
    try {
        const { cinema, rating, title, comment, aspects, visitDate } = req.body;

        if (!cinema || !rating || !title || !comment) {
            return res.status(400).json({
                msg: 'Please provide cinema, rating, title and comment'
            });
        }

        const cinemaExists = await CinemaHall.findById(cinema);
        if (!cinemaExists) {
            return res.status(404).json({ msg: 'Cinema hall not found' });
        }

        const existingReview = await Review.findOne({ user: req.user.id, cinema });
        if (existingReview) {
            return res.status(400).json({
                msg: 'You have already reviewed this cinema. You can edit your existing review.'
            });
        }

        const review = new Review({
            user: req.user.id,
            cinema,
            rating,
            title,
            comment,
            aspects:    aspects || {},
            visitDate:  visitDate || Date.now(),
            isVerified: true,
            status:     'approved'
        });

        if (req.cloudinaryImages && req.cloudinaryImages.length > 0) {
            review.images = req.cloudinaryImages;
        }

        await review.save();
        await review.populate('user', 'name');

        res.status(201).json({
            success: true,
            msg:     'Review submitted successfully',
            review
        });

    } catch (error) {
        console.error('Create review error:', error);
        res.status(500).json({ msg: 'Server error', error: error.message });
    }
};

// @desc    Get all reviews for a cinema
// @route   GET /api/reviews/cinema/:cinemaId
// @access  Public
exports.getCinemaReviews = async (req, res) => {
    try {
        const { cinemaId } = req.params;
        const {
            page = 1, limit = 10,
            sort = '-createdAt',
            minRating, maxRating,
            hasImages, isVerified
        } = req.query;

        const filter = { cinema: cinemaId, status: 'approved' };

        if (minRating) filter.rating = { $gte: parseInt(minRating) };
        if (maxRating) filter.rating = { ...filter.rating, $lte: parseInt(maxRating) };
        if (hasImages === 'true') filter['images.0'] = { $exists: true };
        if (isVerified === 'true') filter.isVerified = true;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const reviews = await Review.find(filter)
            .populate('user', 'name')
            .populate('reply.repliedBy', 'name')
            .sort(sort)
            .skip(skip)
            .limit(parseInt(limit));

        const total = await Review.countDocuments(filter);

        const ratingStats = await Review.aggregate([
            { $match: { cinema: new mongoose.Types.ObjectId(cinemaId), status: 'approved' } },
            {
                $group: {
                    _id: null,
                    averageRating: { $avg: '$rating' },
                    totalReviews:  { $sum: 1 },
                    fiveStar:  { $sum: { $cond: [{ $eq: ['$rating', 5] }, 1, 0] } },
                    fourStar:  { $sum: { $cond: [{ $eq: ['$rating', 4] }, 1, 0] } },
                    threeStar: { $sum: { $cond: [{ $eq: ['$rating', 3] }, 1, 0] } },
                    twoStar:   { $sum: { $cond: [{ $eq: ['$rating', 2] }, 1, 0] } },
                    oneStar:   { $sum: { $cond: [{ $eq: ['$rating', 1] }, 1, 0] } }
                }
            }
        ]);

        const stats = ratingStats[0] || {
            averageRating: 0, totalReviews: 0,
            fiveStar: 0, fourStar: 0, threeStar: 0, twoStar: 0, oneStar: 0
        };

        res.json({
            reviews,
            stats: {
                averageRating: parseFloat(stats.averageRating?.toFixed(1)) || 0,
                totalReviews:  stats.totalReviews,
                distribution: {
                    5: stats.fiveStar, 4: stats.fourStar, 3: stats.threeStar,
                    2: stats.twoStar,  1: stats.oneStar
                }
            },
            pagination: {
                page:  parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / parseInt(limit))
            }
        });

    } catch (error) {
        console.error('Get reviews error:', error);
        res.status(500).json({ msg: 'Server error', error: error.message });
    }
};

// @desc    Get user's own reviews
// @route   GET /api/reviews/my-reviews
// @access  Private (User)
exports.getMyReviews = async (req, res) => {
    try {
        const reviews = await Review.find({ user: req.user.id })
            .populate('cinema', 'name location')
            .sort('-createdAt');
        res.json(reviews);
    } catch (error) {
        console.error('Get my reviews error:', error);
        res.status(500).json({ msg: 'Server error', error: error.message });
    }
};

// @desc    Get single review
// @route   GET /api/reviews/:id
// @access  Public
exports.getReview = async (req, res) => {
    try {
        const review = await Review.findById(req.params.id)
            .populate('user',            'name')
            .populate('cinema',          'name location')
            .populate('reply.repliedBy', 'name');

        if (!review) {
            return res.status(404).json({ msg: 'Review not found' });
        }

        res.json(review);
    } catch (error) {
        console.error('Get review error:', error);
        res.status(500).json({ msg: 'Server error', error: error.message });
    }
};

// @desc    Update review
// @route   PUT /api/reviews/:id
// @access  Private (Review owner only)
exports.updateReview = async (req, res) => {
    try {
        const { rating, title, comment, aspects, visitDate } = req.body;

        const review = await Review.findById(req.params.id);
        if (!review) {
            return res.status(404).json({ msg: 'Review not found' });
        }

        if (review.user.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ msg: 'Not authorized to update this review' });
        }

        if (rating)    review.rating    = rating;
        if (title)     review.title     = title;
        if (comment)   review.comment   = comment;
        if (aspects)   review.aspects   = { ...review.aspects, ...aspects };
        if (visitDate) review.visitDate = visitDate;

        review.isEdited = true;

        if (req.cloudinaryImages && req.cloudinaryImages.length > 0) {
            review.images = [...review.images, ...req.cloudinaryImages];
        }

        await review.save();
        await review.populate('user', 'name');

        res.json({ success: true, msg: 'Review updated successfully', review });

    } catch (error) {
        console.error('Update review error:', error);
        res.status(500).json({ msg: 'Server error', error: error.message });
    }
};

// @desc    Delete review
// @route   DELETE /api/reviews/:id
// @access  Private (Owner or Admin)
exports.deleteReview = async (req, res) => {
    try {
        const review = await Review.findById(req.params.id);
        if (!review) {
            return res.status(404).json({ msg: 'Review not found' });
        }

        if (review.user.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ msg: 'Not authorized to delete this review' });
        }

        if (review.images && review.images.length > 0) {
            await Promise.all(
                review.images.map(img => deleteFromCloudinary(img.publicId))
            );
        }

        await review.deleteOne();
        res.json({ success: true, msg: 'Review deleted successfully' });

    } catch (error) {
        console.error('Delete review error:', error);
        res.status(500).json({ msg: 'Server error', error: error.message });
    }
};

// @desc    Mark review as helpful
// @route   POST /api/reviews/:id/helpful
// @access  Private (User)
exports.markHelpful = async (req, res) => {
    try {
        const review = await Review.findById(req.params.id);
        if (!review) {
            return res.status(404).json({ msg: 'Review not found' });
        }

        const alreadyMarked = review.helpful.find(
            h => h.user.toString() === req.user.id
        );

        if (alreadyMarked) {
            review.helpful      = review.helpful.filter(h => h.user.toString() !== req.user.id);
            review.helpfulCount = Math.max(0, review.helpfulCount - 1);
        } else {
            review.helpful.push({ user: req.user.id });
            review.helpfulCount += 1;
        }

        await review.save();

        res.json({
            success:      true,
            helpfulCount: review.helpfulCount,
            isHelpful:    !alreadyMarked
        });

    } catch (error) {
        console.error('Mark helpful error:', error);
        res.status(500).json({ msg: 'Server error', error: error.message });
    }
};

// @desc    Admin reply to review
// @route   POST /api/reviews/:id/reply
// @access  Private (Admin only)
exports.addReply = async (req, res) => {
    try {
        const { replyText } = req.body;
        if (!replyText) {
            return res.status(400).json({ msg: 'Reply text is required' });
        }

        const review = await Review.findById(req.params.id);
        if (!review) {
            return res.status(404).json({ msg: 'Review not found' });
        }

        review.reply = {
            text:      replyText,
            repliedAt: Date.now(),
            repliedBy: req.user.id
        };

        await review.save();
        await review.populate('reply.repliedBy', 'name');

        res.json({ success: true, msg: 'Reply added successfully', reply: review.reply });

    } catch (error) {
        console.error('Add reply error:', error);
        res.status(500).json({ msg: 'Server error', error: error.message });
    }
};

// @desc    Delete reply
// @route   DELETE /api/reviews/:id/reply
// @access  Private (Admin only)
exports.deleteReply = async (req, res) => {
    try {
        const review = await Review.findById(req.params.id);
        if (!review) {
            return res.status(404).json({ msg: 'Review not found' });
        }

        review.reply = null;
        await review.save();

        res.json({ success: true, msg: 'Reply deleted successfully' });

    } catch (error) {
        console.error('Delete reply error:', error);
        res.status(500).json({ msg: 'Server error', error: error.message });
    }
};

// @desc    Update review status (Admin only)
// @route   PATCH /api/reviews/:id/status
// @access  Private (Admin only)
exports.updateStatus = async (req, res) => {
    try {
        const { status } = req.body;

        if (!['pending', 'approved', 'rejected'].includes(status)) {
            return res.status(400).json({ msg: 'Invalid status' });
        }

        const review = await Review.findById(req.params.id);
        if (!review) {
            return res.status(404).json({ msg: 'Review not found' });
        }

        review.status = status;
        await review.save();

        res.json({ success: true, msg: `Review ${status}`, review });

    } catch (error) {
        console.error('Update status error:', error);
        res.status(500).json({ msg: 'Server error', error: error.message });
    }
};

// @desc    Get all reviews (Admin)
// @route   GET /api/reviews/admin/all
// @access  Private (Admin only)
exports.getAllReviews = async (req, res) => {
    try {
        const {
            page = 1, limit = 20,
            status, cinema,
            sort = '-createdAt'
        } = req.query;

        const filter = {};
        if (status) filter.status = status;
        if (cinema) filter.cinema = cinema;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const reviews = await Review.find(filter)
            .populate('user',   'name email')
            .populate('cinema', 'name')
            .sort(sort)
            .skip(skip)
            .limit(parseInt(limit));

        const total = await Review.countDocuments(filter);

        res.json({
            reviews,
            pagination: {
                page:  parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / parseInt(limit))
            }
        });

    } catch (error) {
        console.error('Get all reviews error:', error);
        res.status(500).json({ msg: 'Server error', error: error.message });
    }
};