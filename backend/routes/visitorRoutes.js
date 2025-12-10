const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const visitorController = require('../controllers/visitorController');
const auth = require('../middleware/auth');
const { handleValidation } = require('../middleware/validator');

// create visitor
router.post('/', auth, [
  body('name').notEmpty().withMessage('Name is required'),
  body('mobile').notEmpty().withMessage('Mobile is required'),
  body('purpose').notEmpty().withMessage('Purpose is required')
], handleValidation, visitorController.createVisitor);

// update exit time
router.put('/:id/exit', auth, visitorController.updateExit);

// get visitors (by date query param)
router.get('/', auth, visitorController.getVisitors);

// get today (shortcut)
router.get('/today', auth, visitorController.getTodayVisitors);

module.exports = router;
