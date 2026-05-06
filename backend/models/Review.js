const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    cinema: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'CinemaHall',
        required: true
    },
    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5
    },
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100
    },
    comment: {
        type: String,
        required: true,
        trim: true,
        maxlength: 1000
    },
    images: [{
        url: String,
        publicId: String
    }],
    aspects: {
        cleanliness: { type: Number, min: 1, max: 5 },
        soundQuality: { type: Number, min: 1, max: 5 },
        seatComfort: { type: Number, min: 1, max: 5 },
        staffService: { type: Number, min: 1, max: 5 },
        valueForMoney: { type: Number, min: 1, max: 5 }
    },
    visitDate: {
        type: Date,
        default: Date.now
    },
    helpful: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    }],
    helpfulCount: {
        type: Number,
        default: 0
    },
    reply: {
        text: String,
        repliedAt: Date,
        repliedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    },
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    isEdited: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

// Compound index to ensure one review per user per cinema
reviewSchema.index({ user: 1, cinema: 1 }, { unique: true });

// Calculate average rating after save
reviewSchema.statics.calculateAverageRating = async function(cinemaId) {
    const stats = await this.aggregate([
        { $match: { cinema: cinemaId, status: 'approved' } },
        {
            $group: {
                _id: '$cinema',
                avgRating: { $avg: '$rating' },
                totalReviews: { $sum: 1 },
                ratingDistribution: {
                    $push: '$rating'
                }
            }
        }
    ]);

    if (stats.length > 0) {
        const ratingCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
        stats[0].ratingDistribution.forEach(rating => {
            ratingCounts[rating]++;
        });

        await mongoose.model('CinemaHall').findByIdAndUpdate(cinemaId, {
            averageRating: stats[0].avgRating.toFixed(1),
            totalReviews: stats[0].totalReviews,
            ratingDistribution: ratingCounts
        });
    }
};

// Call calculateAverageRating after save
reviewSchema.post('save', function() {
    this.constructor.calculateAverageRating(this.cinema);
});

// Call calculateAverageRating after update
reviewSchema.post('findOneAndUpdate', async function() {
    const doc = await this.model.findOne(this.getQuery());
    if (doc) {
        await doc.constructor.calculateAverageRating(doc.cinema);
    }
});

// Call calculateAverageRating after delete
reviewSchema.post('findOneAndDelete', async function() {
    const doc = await this.model.findOne(this.getQuery());
    if (doc) {
        await doc.constructor.calculateAverageRating(doc.cinema);
    }
});

module.exports = mongoose.model('Review', reviewSchema);