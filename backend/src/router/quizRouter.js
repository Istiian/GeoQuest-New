import express from 'express';
import { getQuiz, submitQuiz, getLeaderboard } from '../controller/quizController.js';
import passport from 'passport';
import {submitQuizSchema} from '../validator/quizValidator.js';
import {validateForm} from '../middleware/validateForm.js';
const router = express.Router();


router.get('/retrieve', getQuiz);
router.post('/submit', validateForm(submitQuizSchema), submitQuiz);
router.get('/leaderboard', getLeaderboard);

export default router;