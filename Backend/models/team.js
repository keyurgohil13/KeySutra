const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxLength: 80,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxLength: 500,
    },
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee',
      },
    ],
    lead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'createdByModel',
    },
    createdByModel: {
      type: String,
      enum: ['Employee', 'Admin'],
      default: 'Admin',
    },
  },
  { timestamps: true }
);

teamSchema.index({ members: 1 });

module.exports = mongoose.model('Team', teamSchema);
