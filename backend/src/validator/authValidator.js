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
