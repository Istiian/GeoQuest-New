import { registerUser, loginUser, logoutUser, refreshToken, sendOTP, resetPassword} from '../controller/authController.js';
import express from 'express';
import { validateForm } from '../middleware/validateForm.js';
import { registerSchema, loginSchema } from '../validator/authValidator.js';
const router = express.Router();

router.post('/register', validateForm(registerSchema), registerUser);
router.post('/login', validateForm(loginSchema), loginUser);
router.post('/logout', logoutUser);
router.post('/refresh-token', refreshToken);
router.post('/send-OTP', sendOTP);
router.put('/reset-password', resetPassword);


export default router;