const mongoose = require('mongoose');

const videoGroupSchema = new mongoose.Schema({
  timestamp: { 
    type: String, 
    unique: true, 
    required: true 
  },
  recordedAt: { 
    type: Date, 
    default: Date.now 
  },
  files: [
    {
      zoom: { 
        type: String, 
        enum: ['1x', '3x', '5x'], 
        required: true 
      },
      type: { 
        type: String, 
        enum: ['video', 'photo'], 
        required: true 
      },
      filePath: { 
        type: String, 
        required: true 
      },
    }
  ],
});

module.exports = mongoose.model('VideoGroup', videoGroupSchema);