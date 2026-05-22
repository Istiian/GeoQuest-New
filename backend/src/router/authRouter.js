import { registerUser, loginUser, logoutUser, refreshToken } from '../controller/authController.js';
import express from 'express';
import { validateForm } from '../middleware/validateForm.js';
import { registerSchema, loginSchema } from '../validator/authValidator.js';
const router = express.Router();

router.post('/register', validateForm(registerSchema), registerUser);
router.post('/login', validateForm(loginSchema), loginUser);
router.post('/logout', logoutUser);
router.post('/refresh-token', refreshToken);


export default router;