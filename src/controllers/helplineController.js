const HelplineConfig = require('../models/HelplineConfig');

// Get all active helplines (Public)
exports.getHelplines = async (req, res) => {
  try {
    const helplines = await HelplineConfig.getAll();
    res.json({
      success: true,
      helplines,
      count: helplines.length
    });
  } catch (error) {
    console.error('Get Helplines Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch helplines'
    });
  }
};

// Get all helplines including inactive (Admin only)
exports.getAllHelplinesAdmin = async (req, res) => {
  try {
    const helplines = await HelplineConfig.getAllAdmin();
    res.json({
      success: true,
      helplines,
      count: helplines.length
    });
  } catch (error) {
    console.error('Get All Helplines Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch helplines'
    });
  }
};

// Get helpline by ID
exports.getHelplineById = async (req, res) => {
  try {
    const { id } = req.params;
    const helpline = await HelplineConfig.getById(id);

    if (!helpline) {
      return res.status(404).json({
        success: false,
        message: 'Helpline not found'
      });
    }

    res.json({
      success: true,
      helpline
    });
  } catch (error) {
    console.error('Get Helpline Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch helpline'
    });
  }
};

// Create new helpline (Admin/Super Admin only)
exports.createHelpline = async (req, res) => {
  try {
    const {
      type,
      title_hi,
      title_en,
      value,
      description_hi,
      description_en,
      icon,
      color,
      is_active,
      order
    } = req.body;

    // Validation
    if (!type || !title_hi || !title_en || !value) {
      return res.status(400).json({
        success: false,
        message: 'Type, titles, and value are required'
      });
    }

    const helpline = await HelplineConfig.create({
      type,
      title_hi,
      title_en,
      value,
      description_hi,
      description_en,
      icon,
      color,
      is_active,
      order
    });

    res.status(201).json({
      success: true,
      message: 'Helpline created successfully',
      helpline
    });
  } catch (error) {
    console.error('Create Helpline Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create helpline'
    });
  }
};

// Update helpline (Admin/Super Admin only)
exports.updateHelpline = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const helpline = await HelplineConfig.update(id, updateData);

    if (!helpline) {
      return res.status(404).json({
        success: false,
        message: 'Helpline not found'
      });
    }

    res.json({
      success: true,
      message: 'Helpline updated successfully',
      helpline
    });
  } catch (error) {
    console.error('Update Helpline Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update helpline'
    });
  }
};

// Delete helpline (Soft delete - Admin only)
exports.deleteHelpline = async (req, res) => {
  try {
    const { id } = req.params;
    const success = await HelplineConfig.delete(id);

    if (!success) {
      return res.status(404).json({
        success: false,
        message: 'Helpline not found'
      });
    }

    res.json({
      success: true,
      message: 'Helpline deleted successfully'
    });
  } catch (error) {
    console.error('Delete Helpline Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete helpline'
    });
  }
};

// Hard delete helpline (Super Admin only)
exports.hardDeleteHelpline = async (req, res) => {
  try {
    const { id } = req.params;
    const success = await HelplineConfig.hardDelete(id);

    if (!success) {
      return res.status(404).json({
        success: false,
        message: 'Helpline not found'
      });
    }

    res.json({
      success: true,
      message: 'Helpline permanently deleted'
    });
  } catch (error) {
    console.error('Hard Delete Helpline Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete helpline'
    });
  }
};

// Toggle active status
exports.toggleHelpline = async (req, res) => {
  try {
    const { id } = req.params;
    const helpline = await HelplineConfig.toggleActive(id);

    if (!helpline) {
      return res.status(404).json({
        success: false,
        message: 'Helpline not found'
      });
    }

    res.json({
      success: true,
      message: `Helpline ${helpline.is_active ? 'activated' : 'deactivated'}`,
      helpline
    });
  } catch (error) {
    console.error('Toggle Helpline Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle helpline'
    });
  }
};

// Reorder helplines
exports.reorderHelplines = async (req, res) => {
  try {
    const { orderArray } = req.body;

    if (!Array.isArray(orderArray)) {
      return res.status(400).json({
        success: false,
        message: 'orderArray must be an array'
      });
    }

    await HelplineConfig.reorder(orderArray);

    res.json({
      success: true,
      message: 'Helplines reordered successfully'
    });
  } catch (error) {
    console.error('Reorder Helplines Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reorder helplines'
    });
  }
};

module.exports = exports;
