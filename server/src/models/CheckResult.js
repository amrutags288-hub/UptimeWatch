const mongoose = require('mongoose');

const RETENTION_DAYS = 30;

const checkResultSchema = new mongoose.Schema({
  monitor: { type: mongoose.Schema.Types.ObjectId, ref: 'Monitor', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  statusCode: Number,
  responseTimeMs: Number,
  isUp: { type: Boolean, required: true },
  error: String,
  checkedAt: { type: Date, default: Date.now },
});

checkResultSchema.index({ monitor: 1, checkedAt: -1 });
checkResultSchema.index({ user: 1, checkedAt: -1 });
// Old history is deleted automatically to keep the database small
checkResultSchema.index({ checkedAt: 1 }, { expireAfterSeconds: RETENTION_DAYS * 24 * 3600 });

module.exports = mongoose.model('CheckResult', checkResultSchema);
