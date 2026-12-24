const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    incident: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      required: true,
      index: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    body: {
      type: String,
      required: [true, 'Comment body is required'],
      trim: true,
      maxlength: [2000, 'Comment must be at most 2000 characters'],
    },
  },
  { timestamps: true }
);

commentSchema.index({ incident: 1, createdAt: 1 });

module.exports = mongoose.model('Comment', commentSchema);
