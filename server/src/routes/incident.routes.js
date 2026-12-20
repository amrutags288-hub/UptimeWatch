const router = require('express').Router();
const { query } = require('express-validator');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const c = require('../controllers/incident.controller');

router.get(
  '/',
  auth,
  query('status').optional().isIn(['open', 'resolved']).withMessage('status must be open or resolved'),
  query('monitor').optional().isMongoId().withMessage('Invalid monitor id'),
  query('from').optional().isISO8601().withMessage('from must be a date'),
  query('to').optional().isISO8601().withMessage('to must be a date'),
  validate,
  c.list
);

module.exports = router;
