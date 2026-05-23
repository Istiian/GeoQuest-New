import jsonwebtoken from 'jsonwebtoken';
import dotenv from 'dotenv';
import bycrypt from 'bcrypt';
dotenv.config();

export const generateAccessToken = (user) => {
    return jsonwebtoken.sign({ id: user._id, username: user.username }, process.env.ACCESS_TOKEN_SECRET, { expiresIn: '1h' });
}

export const generateRefreshToken = (user) => {
    return jsonwebtoken.sign({ id: user._id, username: user.username }, process.env.REFRESH_TOKEN_SECRET, { expiresIn: '7d' });
}

export const generateOTP = () => {
    return Math.floor(100000 + Math.random() * 900000).toString(); // Generate a 6-digit OTP
}

export const hashPassword = async (password) => {
    const salt = await bycrypt.genSalt(10);
    return await bycrypt.hash(password, salt);
}


