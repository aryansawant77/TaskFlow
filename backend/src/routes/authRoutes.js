import { Router } from 'express';
import { register, login, getMe, logout } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { issueCsrfToken, verifyCsrf } from '../middleware/csrfMiddleware.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import validate from '../middleware/validate.js';
import { registerSchema, loginSchema } from '../validators/authValidator.js';

const router = Router();

router.get('/csrf-token', issueCsrfToken);
router.post('/register', verifyCsrf, validate(registerSchema), register);
router.post('/login', authLimiter, verifyCsrf, validate(loginSchema), login);
router.get('/me', protect, getMe);
router.post('/logout', protect, verifyCsrf, logout);

export default router;
