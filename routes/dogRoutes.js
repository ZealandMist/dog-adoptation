const router = require('express').Router();
const auth = require('../middlewares/userMiddleware');
const validateObjectId = require('../middlewares/validateObjectId');
const {
  registerDog,
  adoptDog,
  removeDog,
  listMyRegisteredDogs,
  listMyAdoptedDogs,
  publicList,
} = require('../controllers/dogController');

// Public browsing (optional)
router.get('/', publicList);

// Authenticated operations
router.post('/', auth, registerDog);
router.post('/:id/adopt', auth, validateObjectId, adoptDog);
router.delete('/:id', auth, validateObjectId, removeDog);
router.get('/mine', auth, listMyRegisteredDogs);
router.get('/adopted/mine', auth, listMyAdoptedDogs);

module.exports = router;
