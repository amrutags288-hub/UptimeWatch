const router = require('express').Router();
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const c = require('../controllers/monitor.controller');

// On create the name and URL are required; on update every field is optional
const rules = (isCreate) => {
  const field = (name) => (isCreate ? body(name) : body(name).optional());
  return [
    field('name').trim().isLength({ min: 1, max: 80 }).withMessage('Name is required (max 80 characters)'),
    field('url').trim().isURL({ protocols: ['http', 'https'], require_protocol: true }).withMessage('Enter a full URL starting with http:// or https://'),
    body('intervalMinutes').optional().isIn([1, 5, 10, 30, 60]).withMessage('Interval must be 1, 5, 10, 30 or 60 minutes').toInt(),
    body('expectedStatus').optional().isInt({ min: 100, max: 599 }).withMessage('Expected status must be between 100 and 599').toInt(),
    body('isActive').optional().isBoolean().withMessage('isActive must be true or false').toBoolean(),
  ];
};
const id = param('id').isMongoId().withMessage('Invalid monitor id');

router.use(auth);
router.get('/', c.list);
router.post('/', rules(true), validate, c.create);
router.get('/:id', id, validate, c.getOne);
router.put('/:id', id, rules(false), validate, c.update);
router.delete('/:id', id, validate, c.remove);
router.post('/:id/check-now', id, validate, c.checkNow);
router.get(
  '/:id/checks',
  id,
  query('status').optional().isIn(['up', 'down']).withMessage('status must be up or down'),
  query('from').optional().isISO8601().withMessage('from must be a date'),
  query('to').optional().isISO8601().withMessage('to must be a date'),
  validate,
  c.checks
);

module.exports = router;
