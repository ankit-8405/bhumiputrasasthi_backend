const express = require('express');
const router = express.Router();
const helplineController = require('../controllers/helplineController');
const { authenticate } = require('../middleware/auth');

// Public routes
router.get('/', helplineController.getHelplines);
router.get('/:id', helplineController.getHelplineById);

// Admin routes (require authentication)
router.get('/admin/all', authenticate, helplineController.getAllHelplinesAdmin);
router.post('/', authenticate, helplineController.createHelpline);
router.put('/:id', authenticate, helplineController.updateHelpline);
router.delete('/:id', authenticate, helplineController.deleteHelpline);
router.post('/:id/toggle', authenticate, helplineController.toggleHelpline);
router.post('/reorder', authenticate, helplineController.reorderHelplines);

// Super Admin only (hard delete)
router.delete('/:id/hard', authenticate, helplineController.hardDeleteHelpline);

module.exports = router;
