const Ticket = require('../models/Ticket');
const { deleteFromCloudinary } = require('../utils/cloudinaryUpload');

// POST /api/tickets - Customer creates a ticket
exports.createTicket = async (req, res) => {
  try {
    const { title, description, category, priority } = req.body;

    if (!title || !description) {
      return res.status(400).json({ msg: 'Title and description are required' });
    }

    const ticket = new Ticket({
      title,
      description,
      category,
      priority,
      user: req.user.id,
      attachmentUrl:      req.cloudinaryUrl      || '',
      attachmentPublicId: req.cloudinaryPublicId || ''
    });

    await ticket.save();
    res.status(201).json({ msg: 'Ticket created successfully', ticket });
  } catch (err) {
    console.error('❌ Create ticket error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};

// GET /api/tickets/mine - Customer sees only their tickets
exports.getMyTickets = async (req, res) => {
  try {
    const tickets = await Ticket.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(tickets);
  } catch (err) {
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};

// GET /api/tickets - Admin sees all tickets
exports.getAllTickets = async (req, res) => {
  try {
    const tickets = await Ticket.find({})
      .populate('user', 'name email')
      .sort({ createdAt: -1 });
    res.json(tickets);
  } catch (err) {
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};

// GET /api/tickets/:id - Get one ticket by ID
exports.getTicketById = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id).populate('user', 'name email');
    if (!ticket) return res.status(404).json({ msg: 'Ticket not found' });
    res.json(ticket);
  } catch (err) {
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};

// PUT /api/tickets/:id - Admin updates status/priority
exports.updateTicket = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ msg: 'Ticket not found' });

    ticket.status   = req.body.status   || ticket.status;
    ticket.priority = req.body.priority || ticket.priority;

    const updated = await ticket.save();
    res.json({ msg: 'Ticket updated', ticket: updated });
  } catch (err) {
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};

// DELETE /api/tickets/:id
exports.deleteTicket = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ msg: 'Ticket not found' });

    const isOwner = ticket.user.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ msg: 'Not authorized to delete this ticket' });
    }

    if (ticket.attachmentPublicId) {
      await deleteFromCloudinary(ticket.attachmentPublicId);
    }

    await ticket.deleteOne();
    res.json({ msg: 'Ticket deleted successfully' });
  } catch (err) {
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};

// POST /api/tickets/:id/reply
exports.addReply = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ msg: 'Reply text is required' });
    }

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ msg: 'Ticket not found' });

    ticket.replies.push({
      text:       text.trim(),
      repliedBy:  req.user.id,
      repliedAt:  new Date()
    });

    await ticket.save();
    await ticket.populate('replies.repliedBy', 'name');

    res.json({ msg: 'Reply added', replies: ticket.replies });
  } catch (err) {
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};