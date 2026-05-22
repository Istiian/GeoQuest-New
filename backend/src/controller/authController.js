import bcrypt from 'bcrypt';
import User from '../models/User.js';
import { generateAccessToken, generateRefreshToken, generateOTP, hashPassword } from '../utils/authUtil.js';
import { sendEmail } from '../utils/emailUtil.js';
import redisClient from '../../redis.js';

export const registerUser = async (req, res) => {
    const { username, email, password } = req.body;
    try{
        const passwordHash = await hashPassword(password);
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

export const sendOTP = async (req, res) => {
    const { email } = req.body;
    try {
        const user = await User.findOne({ email });
        const isOTPExists = await redisClient.get(`otp:${email}`);

        if (isOTPExists) {
            return res.status(429).json({ message: 'Too many OTP requests. Please try again later.' });
        }

        if (!user) {
            return res.status(400).json({ message: 'Email not found' });
        }

        const otp = generateOTP();
        await redisClient.set(`otp:${email}`, otp, { EX: 5 * 60 }); // Store OTP in Redis with 5 minutes expiration
       
        await sendEmail(email, 'OTP Verification', `Your OTP is: ${otp}`);

        res.status(200).json({ message: 'OTP sent to email' });
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
}

export const resetPassword = async (req, res) => {
    const { email, otp, newPassword, repeatPassword } = req.body;
    try {
        const storedOTP = await redisClient.get(`otp:${email}`);
        if (!storedOTP) {
            return res.status(400).json({ message: 'OTP expired or not found' });
        }
        console.log('Stored OTP:', storedOTP, 'Received OTP:', otp);
        if (parseInt(storedOTP) !== parseInt(otp)) {
            return res.status(400).json({ message: 'Invalid OTP' });
        }
        if (newPassword !== repeatPassword) {
            return res.status(400).json({ message: 'Passwords do not match' });
        }
        await redisClient.del(`otp:${email}`); // Delete OTP after successful verification
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: 'User not found' });
        }
        const hashedPassword = await hashPassword(newPassword);
        user.password = hashedPassword;
        await user.save();
        res.status(200).json({ message: 'Password reset successfully' });
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
}

