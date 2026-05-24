import axios from 'axios';
import User from '../models/User.js';
import redisClient from '../../redis.js';

export const getQuiz = async (req, res) => {
    const userId = req.user._id.toString();
    try {
        // Clear any existing correct answers for the user before fetching new quiz data
        await redisClient.del(`correct_answers_${userId}`);
        const response = await axios.get('https://opentdb.com/api.php?amount=10');

        switch (response.data.response_code) {
            case 0:
                break;
            case 1:
                if (response.data.results.length === 0) {
                    res.status(404).json({ error: 'No questions found' });
                } else {
                    res.status(404).json({ error: 'Insufficient questions found' });
                }
                break;
            case 2:
                res.status(400).json({ error: 'Invalid parameter' });
                break;
            case 3:
                res.status(500).json({ error: 'Token not found' });
                break;
            case 4:
                res.status(500).json({ error: 'Token empty' });
                break;
            case 5:
                res.status(500).json({ error: 'Token limit exceeded' });
                break;
            default:
                res.status(500).json({ error: 'Unknown error' });
        }


        // Extract correct answers
        const correctAnswers = response.data.results.map((q, index) => ({
            questionID: index,
            correct_answer: q.correct_answer
        }));

        const quizSessionData = {
            userId,
            correctAnswers,
            timestamp: Date.now()
        };

        // Format the quiz data to include all answers and shuffle them
        const formattedData = response.data.results.map((q, index) => {
            const allAnswers = [...q.incorrect_answers, q.correct_answer];
            const shuffledAnswers = allAnswers.sort(() => Math.random() - 0.5);
            return {
                questionID: index,
                category: q.category,
                type: q.type,
                difficulty: q.difficulty,
                question: q.question,
                allAnswers: shuffledAnswers
            };
        });

        // Store the quiz session data in Redis with a TTL of 15 minutes
        await redisClient.setEx(`quiz_session_${userId}`, 900, JSON.stringify(quizSessionData));

        res.status(200).json(formattedData);
    } catch (error) {
        console.error('Error fetching quiz data:', error);
        res.status(500).json({ error: 'Failed to fetch quiz data' });
    }
}

export const submitQuiz = async (req, res) => {
    const userId = req.user._id.toString();
    const userResponses = req.body.answers;

    try {
        const savedQuizData = await redisClient.get(`quiz_session_${userId}`);
        if (!savedQuizData) {
            return res.status(400).json({ error: 'No quiz data found for user' });
        }

        const quizSessionData = JSON.parse(savedQuizData);
        const correctAnswers = quizSessionData.correctAnswers;

        // Count correct answers
        const correctCount = correctAnswers.reduce((count, answer) => {
            const userAnswer = userResponses.find(ua => ua.questionID === answer.questionID);
            return (userAnswer && userAnswer.answer === answer.correct_answer) ? count + 1 : count;
        }, 0);

        // Calculate score based on correct answers and time taken
        const timeTaken = (Date.now() - quizSessionData.timestamp) / 1000;
        const numQuestions = correctAnswers.length;
        const maxScore = numQuestions * 200;
        const baseScore = (correctCount / numQuestions) * maxScore;
        const maxTime = 900;
        const minTimeFactor = 0.2;
        const timeFactor = Math.max(minTimeFactor, 1 - timeTaken / maxTime);
        const finalScore = Math.round(baseScore * timeFactor);

        // Update user's highest score if the new score is higher
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        if (finalScore > user.highestScore) {
            console.log(`Updating highest score for user ${user.username} from ${user.highestScore} to ${finalScore}`);
            await redisClient.zAdd('leaderboard', [{ score: finalScore, value: user._id.toString() }]);
            user.highestScore = finalScore;
            await user.save();
        };

        // Clear quiz session data from Redis after submission
        await redisClient.del(`quiz_session_${userId}`);

        res.status(200).json({ message: 'Quiz submitted successfully', finalScore, correctAnswers });

    } catch (error) {
        console.error('Error submitting quiz:', error);
        res.status(500).json({ error: 'Failed to submit quiz' });
    }
}

export const getLeaderboard = async (req, res) => {
    try {
        const leaderboardData = await redisClient.zRangeWithScores('leaderboard', 0, 9);

        res.status(200).json(leaderboardData);
    } catch (error) {
        console.error('Error fetching leaderboard:', error);
        res.status(error.status).json({ error: 'Failed to fetch leaderboard' });
    }
};
