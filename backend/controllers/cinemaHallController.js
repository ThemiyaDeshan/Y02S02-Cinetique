const CinemaHall = require('../models/CinemaHall');
const multer = require('multer');
const { uploadToCloudinary, deleteFromCloudinary } = require('../utils/cloudinaryUpload');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only images allowed'));
  }
});

// POST /api/cinemahalls
exports.addCinemaHall = [
  upload.fields([
    { name: 'coverImage',    maxCount: 1  },
    { name: 'galleryImages', maxCount: 10 }
  ]),
  async (req, res) => {
    try {
      const { name, location, rows, columns, facilities, isActive } = req.body;

      if (!req.files?.coverImage || req.files.coverImage.length === 0) {
        return res.status(400).json({ msg: 'Cover image is required' });
      }

      if (!name || !location || !rows || !columns) {
        return res.status(400).json({ msg: 'All fields are required' });
      }

      const totalSeats = parseInt(rows) * parseInt(columns);

      let parsedFacilities = [];
      if (facilities) {
        try {
          parsedFacilities = typeof facilities === 'string'
            ? JSON.parse(facilities)
            : Array.isArray(facilities) ? facilities : [];
        } catch (e) {
          console.error('Failed to parse facilities:', e);
        }
      }

      const coverResult = await uploadToCloudinary(
        req.files.coverImage[0].buffer,
        'uploads/halls'
      );

      let galleryImages   = [];
      let galleryPublicIds = [];

      if (req.files.galleryImages && req.files.galleryImages.length > 0) {
        const galleryUploads = await Promise.all(
          req.files.galleryImages.map(f =>
            uploadToCloudinary(f.buffer, 'uploads/halls')
          )
        );
        galleryImages    = galleryUploads.map(r => r.secure_url);
        galleryPublicIds = galleryUploads.map(r => r.public_id);
      }

      const hall = new CinemaHall({
        name: name.trim(),
        location: location.trim(),
        rows: parseInt(rows),
        columns: parseInt(columns),
        totalSeats,
        coverImage:        coverResult.secure_url,
        coverPublicId:     coverResult.public_id,
        galleryImages,
        galleryPublicIds,
        facilities:  parsedFacilities,
        isActive: isActive === 'true' || isActive === true || isActive === '1'
      });

      await hall.save();
      res.status(201).json({ msg: 'Cinema hall added successfully', hall });
    } catch (err) {
      console.error('Add Cinema Hall Error:', err);
      res.status(500).json({ msg: 'Server error', error: err.message });
    }
  }
];

// GET /api/cinemahalls
exports.getCinemaHalls = async (req, res) => {
  try {
    const halls = await CinemaHall.find().sort({ createdAt: -1 });
    res.json(halls);
  } catch (err) {
    console.error('Get Halls Error:', err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// PUT /api/cinemahalls/:id
exports.updateCinemaHall = [
  upload.fields([
    { name: 'coverImage',    maxCount: 1  },
    { name: 'galleryImages', maxCount: 10 }
  ]),
  async (req, res) => {
    try {
      const { name, location, rows, columns, facilities, isActive } = req.body;

      if (!name || !location || !rows || !columns) {
        return res.status(400).json({ msg: 'All fields are required' });
      }

      const updateData = {
        name: name.trim(),
        location: location.trim(),
        rows: parseInt(rows),
        columns: parseInt(columns),
        totalSeats: parseInt(rows) * parseInt(columns),
        isActive: isActive === 'true' || isActive === true || isActive === '1'
      };

      const existing = await CinemaHall.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ msg: 'Cinema hall not found' });
      }

      if (req.files?.coverImage?.length > 0) {
        if (existing.coverPublicId) {
          await deleteFromCloudinary(existing.coverPublicId);
        }
        const coverResult = await uploadToCloudinary(
          req.files.coverImage[0].buffer,
          'uploads/halls'
        );
        updateData.coverImage    = coverResult.secure_url;
        updateData.coverPublicId = coverResult.public_id;
      }

      if (req.files?.galleryImages?.length > 0) {
        if (existing.galleryPublicIds && existing.galleryPublicIds.length > 0) {
          await Promise.all(existing.galleryPublicIds.map(deleteFromCloudinary));
        }
        const galleryUploads = await Promise.all(
          req.files.galleryImages.map(f =>
            uploadToCloudinary(f.buffer, 'uploads/halls')
          )
        );
        updateData.galleryImages    = galleryUploads.map(r => r.secure_url);
        updateData.galleryPublicIds = galleryUploads.map(r => r.public_id);
      }

      if (facilities) {
        try {
          updateData.facilities = typeof facilities === 'string'
            ? JSON.parse(facilities)
            : Array.isArray(facilities) ? facilities : [];
        } catch (e) {
          console.error('Failed to parse facilities in update:', e);
          updateData.facilities = [];
        }
      }

      const hall = await CinemaHall.findByIdAndUpdate(
        req.params.id,
        updateData,
        { new: true }
      );

      res.json({ msg: 'Cinema hall updated successfully', hall });
    } catch (err) {
      console.error('Update Cinema Hall Error:', err);
      res.status(500).json({ msg: 'Server error', error: err.message });
    }
  }
];

// DELETE /api/cinemahalls/:id
exports.deleteCinemaHall = async (req, res) => {
  try {
    const hall = await CinemaHall.findById(req.params.id);
    if (!hall) {
      return res.status(404).json({ msg: 'Cinema hall not found' });
    }

    if (hall.coverPublicId) {
      await deleteFromCloudinary(hall.coverPublicId);
    }
    if (hall.galleryPublicIds && hall.galleryPublicIds.length > 0) {
      await Promise.all(hall.galleryPublicIds.map(deleteFromCloudinary));
    }

    await hall.deleteOne();
    res.json({ msg: 'Cinema hall deleted successfully' });
  } catch (err) {
    console.error('Delete Hall Error:', err);
    res.status(500).json({ msg: 'Server error' });
  }
};