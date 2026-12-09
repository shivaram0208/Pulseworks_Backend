const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const tasks = require('../controllers/taskController');

router.use('/auth', require('./authRoutes'));
router.use('/tasks', require('./taskRoutes'));
router.use('/admin', require('./adminRoutes'));
router.get('/activity', authenticate, tasks.activity);

module.exports = router;
