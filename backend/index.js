import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bodyParser from 'body-parser';
import cookieParser from 'cookie-parser';
import passport from 'passport';
import httpErrors from 'http-errors';
import { rateLimit } from 'express-rate-limit';
import connectDB from './db.js';
import authRouter from './src/router/authRouter.js';
import quizRouter from './src/router/quizRouter.js';
import './passport.js'; 
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(passport.initialize());

// Connect to MongoDB
connectDB();

import './src/scheduler/leaderboardScheduler.js';
// Routes
app.use('/quizzes', passport.authenticate('jwt', { session: false }), quizRouter);
app.use('/auth', authRouter);

app.get('/', (req, res) => {
    res.send('Welcome to the GeoQuest API');
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, 
  message: 'Too many requests, please try again after 15 minutes' 
});
app.use(limiter);

// Error handling
app.use((req, res, next) => {
  next(httpErrors(404, 'Not Found'));
});

// Global error handler
app.use((err, req, res, next) => {
  res.status(err.status || 500);
  res.json({
    error: {
      message: err.message,
    },
  });
});
