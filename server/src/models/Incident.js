const mongoose = require('mongoose');

const incidentSchema = new mongoose.Schema({
  monitor: { type: mongoose.Schema.Types.ObjectId, ref: 'Monitor', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['open', 'resolved'], default: 'open' },
  startedAt: { type: Date, default: Date.now },
  resolvedAt: Date,
  durationSeconds: Number,
  reason: String,
});

incidentSchema.index({ user: 1, startedAt: -1 });
// A monitor can have at most ONE open incident: prevents duplicates if two checks overlap
incidentSchema.index(
  { monitor: 1 },
  { unique: true, partialFilterExpression: { status: 'open' } }
);

module.exports = mongoose.model('Incident', incidentSchema);
