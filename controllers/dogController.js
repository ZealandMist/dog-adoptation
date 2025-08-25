const Dog = require('../models/Dog');
const getPagination = require('../utils/paginate');

const registerDog = async (req, res, next) => {
  try {
    const { name, description, gender, spayed_neutured, status } = req.body || {};
    if (!name) return res.status(400).json({ error: 'name is required' });
    if (spayed_neutured === undefined) return res.status(400).json({ error: 'spayed_neutured is required' });
    if (!gender) return res.status(400).json({ error: 'gender is required' });

    const dog = await Dog.create({
      name,
      description: description || '',
      owner: req.user.id,
      gender,
      spayed_neutured,
      status: status || 'available', // make sure 'available' is a valid enum
    });
    return res.status(201).json(dog);
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: 'validation error', details: err.errors });
    }
    next(err);
  }
};

const adoptDog = async (req, res, next) => {
  try {
    const dog = await Dog.findById(req.params.id);
    if (!dog) return res.status(404).json({ error: 'dog not found' });

    if (dog.status === 'adopted') {
      return res.status(409).json({ error: 'dog already adopted' });
    }
    if (String(dog.owner) === req.user.id) {
      return res.status(400).json({ error: 'cannot adopt your own dog' });
    }

    const { thankYouMessage } = req.body || {};
    const updated = await Dog.findByIdAndUpdate(
      dog._id,
      {
        status: 'adopted',
        adoptedBy: req.user.id,
        adoptedAt: new Date(),
        thankYouMessage: thankYouMessage || null,
      },
      { new: true }
    );

    return res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
};

const removeDog = async (req, res, next) => {
  try {
    const dog = await Dog.findById(req.params.id);
    if (!dog) return res.status(404).json({ error: 'dog not found' });

    if (String(dog.owner) !== req.user.id) {
      return res.status(403).json({ error: 'you can only remove your own dog' });
    }
    if (dog.status === 'adopted') {
      return res.status(409).json({ error: 'cannot remove a dog that has been adopted' });
    }

    await dog.deleteOne();
    return res.status(204).send();
  } catch (err) {
    next(err);
  }
};

const listMyRegisteredDogs = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { status } = req.query;

    const query = { owner: req.user.id };
    if (status) query.status = status; // "available" or "adopted"

    const [items, total] = await Promise.all([
      Dog.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Dog.countDocuments(query),
    ]);

    return res.status(200).json({
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
      items,
    });
  } catch (err) {
    next(err);
  }
};

const listMyAdoptedDogs = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const query = { adoptedBy: req.user.id };

    const [items, total] = await Promise.all([
      Dog.find(query).sort({ adoptedAt: -1 }).skip(skip).limit(limit),
      Dog.countDocuments(query),
    ]);

    return res.status(200).json({
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
      items,
    });
  } catch (err) {
    next(err);
  }
};

// (Optional public browsing)
const publicList = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { status, q } = req.query;

    const query = {};
    if (status) query.status = status;
    if (q) query.name = new RegExp(q, 'i');

    const [items, total] = await Promise.all([
      Dog.find(query, { thankYouMessage: 0 }).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Dog.countDocuments(query),
    ]);

    return res.status(200).json({ page, limit, total, pages: Math.ceil(total / limit), items });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  registerDog,
  adoptDog,
  removeDog,
  listMyRegisteredDogs,
  listMyAdoptedDogs,
  publicList
};