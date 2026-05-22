import bcrypt from 'bcrypt';
import User from '../models/User.js';
import { generateAccessToken, generateRefreshToken } from '../utils/authUtil.js';
import redisClient from '../../redis.js';

export const registerUser = async (req, res) => {
    const { username, email, password } = req.body;
    try{
        const passwordHash = await bcrypt.hash(password, 10);
        const existingUser = await User.findOne({ $or: [{ username }, { email }] });
        if(existingUser){
            return res.status(400).json({ message: 'Username or email already exists' });
        }
        const newUser = new User({ username, email, password: passwordHash });
        await newUser.save();
        res.status(201).json({ message: 'User registered successfully' });
    }catch(err){
        res.status(500).json({ message: 'Server error' });
    }
};

export const loginUser = async (req, res) => {
    const { username, password } = req.body;
    try{
        const user = await User.findOne({ username });
        if(!user){
            return res.status(400).json({ message: 'Invalid username or password' });
        }
        const isMatch = await bcrypt.compare(password, user.password);
        if(!isMatch){
            return res.status(400).json({ message: 'Invalid username or password' });
        }
        const accessToken = generateAccessToken(user);
        const refreshToken = generateRefreshToken(user);

        await redisClient.set(refreshToken, user._id.toString(), { EX: 7 * 24 * 60 * 60 }); // Store refresh token in Redis with 7 days expiration
        res.status(200).json({ message: 'Login successful', accessToken, refreshToken });
    }catch(err){
        res.status(500).json({ message: 'Server error' });
    }
}

export const logoutUser = async (req, res) => {
    const authHeader = req.headers['authorization'];
    console.log('AuthHeader:', authHeader);

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(400).json({ message: 'Refresh token is required' });
    }

    const refreshToken = authHeader.split(' ')[1];

    try {
        await redisClient.del(refreshToken);
        res.status(200).json({ message: 'Logout successful' });
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
}

export const refreshToken = async (req, res) => {
    const authHeader = req.headers['authorization'];

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(400).json({ message: 'Refresh token is required' });
    }

    const refreshToken = authHeader.split(' ')[1];

    try {
        const userId = await redisClient.get(refreshToken);
        if (!userId) {
            return res.status(401).json({ message: 'Invalid refresh token' });
        }
        const user = await User.findById(userId);
        if (!user) {
            return res.status(401).json({ message: 'User not found' });
        }
        const newAccessToken = generateAccessToken(user);
        res.status(200).json({ accessToken: newAccessToken });
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
}

