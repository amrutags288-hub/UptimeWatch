const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const c = require('../controllers/auth.controller');

router.post(
  '/register',
  body('name').trim().isLength({ min: 1, max: 60 }).withMessage('Name is required (max 60 characters)'),
  body('email').trim().isEmail().withMessage('Enter a valid email address').normalizeEmail(),
  body('password').isLength({ min: 8, max: 72 }).withMessage('Password must be 8 to 72 characters'),
  validate,
  c.register
);
router.post(
  '/login',
  body('email').trim().isEmail().withMessage('Enter a valid email address').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
  validate,
  c.login
);
router.get('/me', auth, c.me);

module.exports = router;
