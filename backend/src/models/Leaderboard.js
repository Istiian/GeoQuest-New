import mongoose from 'mongoose';

const leaderboardSchema = new mongoose.Schema({
    date: { type: Date, default: Date.now },
    entries: [
        {
            userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
            score: { type: Number, required: true }
        }
    ]
});

const Leaderboard = mongoose.model('Leaderboard', leaderboardSchema);

export default Leaderboard;