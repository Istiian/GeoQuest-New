import joi from 'joi';

// Validation schema for user registration
export const registerSchema = joi.object({
    username: joi.string().alphanum().min(3).max(30).required(),
    email: joi.string().email().required(),
    password: joi.string().min(6).required()
});

export const loginSchema = joi.object({
    username: joi.string().alphanum().min(3).max(30).required(),
    password: joi.string().min(6).required()
});

export const otpSchema = joi.object({
    email: joi.string().email().required()
});

export const resetPasswordSchema = joi.object({
    email: joi.string().email().required(),
    otp: joi.string().length(6).required(),
    newPassword: joi.string().min(6).required(),
    repeatPassword: joi.string().valid(joi.ref('newPassword')).required().messages({
        'any.only': 'Repeat password must match new password'
    })
});
