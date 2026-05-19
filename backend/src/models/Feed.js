const mongoose = require('mongoose');

const feedSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    coach: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 700
    },
    category: {
      type: String,
      trim: true,
      maxlength: 50,
      default: 'Coaching'
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

module.exports = mongoose.model('Feed', feedSchema);
