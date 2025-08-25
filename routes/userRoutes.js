const router = require('express').Router();
const { register, login } = require('../controllers/userController');
const { authLimiter } = require('../middlewares/rateLimit');

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);

module.exports = router;
