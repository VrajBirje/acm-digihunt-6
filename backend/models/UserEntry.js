const mongoose = require('mongoose');

const userEntrySchema = new mongoose.Schema({
  code: { 
    type: String, 
    required: true 
  },
  userId: { 
    type: String, 
    required: true 
  },
  timestamp: { 
    type: Date, 
    default: Date.now 
  },
  isWinner: { 
    type: Boolean, 
    default: false 
  },
  clueType: { 
    type: String, 
    enum: ['clue1', 'clue2', 'clue3', null], 
    default: null 
  },
  clueMessage: { 
    type: String, 
    default: '' 
  }
}, {
  timestamps: true
});

// Create unique index for userId to ensure one entry per user
userEntrySchema.index({ userId: 1 }, { unique: true });

module.exports = mongoose.model('UserEntry', userEntrySchema);