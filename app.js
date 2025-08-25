require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const { connectDB } = require('./db');

const userRoutes = require('./routes/userRoutes');
const dogRoutes = require('./routes/dogRoutes');
const errorHandler = require('./middlewares/errorHandler');

const app = express();

// Security & core middlewares
app.use(helmet());
app.use(cors({ origin: '*', methods: ['GET', 'POST', 'DELETE'], allowedHeaders: ['Content-Type', 'Authorization'] }));
app.use(express.json()); // JSON parsing (Requirement 9)
app.use(morgan('dev'));

// Routes
app.use('/api/auth', userRoutes);
app.use('/api/dogs', dogRoutes);

// Healthcheck
app.get('/health', (req, res) => res.status(200).json({ status: 'ok' }));

// Error handler (keep last)
app.use(errorHandler);

// Only start server if not in test
if (require.main === module) {
  const port = process.env.PORT || 3000;
  connectDB(process.env.MONGODB_URI)
    .then(() => {
      app.listen(port, () => console.log(`API listening on http://localhost:${port}`));
    })
    .catch((err) => {
      console.error('Failed to connect to MongoDB', err);
      process.exit(1);
    });
}

module.exports = app;
