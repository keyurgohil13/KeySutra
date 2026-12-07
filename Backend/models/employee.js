const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxLength: 80,
    },
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxLength: 100,
    },
    password: {
      type: String,
      required: true,
      maxLength: 200,
    },
    role: {
      type: String,
      required: true,
      trim: true,
      maxLength: 80,
    },
    accessRole: {
      type: String,
      enum: ['Admin', 'Editor', 'Viewer'],
      default: 'Viewer',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Employee', employeeSchema);
