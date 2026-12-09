const router = require('express').Router(); const { protect, adminOnly } = require('../middleware/auth'); const { users } = require('../controllers/adminController');
router.get('/users', protect, adminOnly, users); module.exports = router;
