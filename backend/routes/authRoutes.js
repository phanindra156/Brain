const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { handleValidation } = require('../middleware/validator');
const authController = require('../controllers/authController');

// Register (for initial setup). In production you may restrict this route.
router.post('/register', [
  body('name').notEmpty().withMessage('Name is required'),
  body('username').isLength({ min: 3 }).withMessage('Username min 3 chars'),
  body('password').isLength({ min: 6 }).withMessage('Password min 6 chars')
], handleValidation, authController.register);

router.post('/login', [
  body('username').notEmpty(),
  body('password').notEmpty()
], handleValidation, authController.login);

module.exports = router;
