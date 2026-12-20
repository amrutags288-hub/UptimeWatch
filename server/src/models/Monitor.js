const mongoose = require('mongoose');

const monitorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    url: { type: String, required: true, trim: true },
    intervalMinutes: { type: Number, enum: [1, 5, 10, 30, 60], default: 5 },
    expectedStatus: { type: Number, min: 100, max: 599, default: 200 },
    isActive: { type: Boolean, default: true },
    // Denormalised "latest state" so the dashboard needs no extra queries
    lastCheckedAt: Date,
    lastStatus: { type: String, enum: ['pending', 'up', 'down'], default: 'pending' },
    lastResponseTimeMs: Number,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Monitor', monitorSchema);
