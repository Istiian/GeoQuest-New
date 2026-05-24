import cron from 'node-cron';
import redisClient from '../../redis.js';
import Leaderboard from '../models/Leaderboard.js';

// Schedule to update the leaderboard every 25 minutes (you can adjust the schedule as needed)
cron.schedule('*/25 * * * *', async () => {
    try {
        // Fetch all user scores from Redis
        const leaderboardData = await redisClient.zRangeWithScores('leaderboard', 0, 9);

        await new Leaderboard({
            date: new Date(),
            entries: leaderboardData.map(entry => ({
                userId: entry.value,
                score: entry.score
            }))
        }).save();

        // Keep only the latest 10 snapshots in the database
        const oldSnapshots = await Leaderboard.find()
            .sort({ date: -1 })
            .skip(10)
            .select('_id');

        if (oldSnapshots.length > 0) {
            await Leaderboard.deleteMany({ _id: { $in: oldSnapshots.map(snapshot => snapshot._id) } });
        }

        console.log('Leaderboard updated successfully');
    } catch (error) {
        console.error('Error updating leaderboard:', error);
    }
});

