import { Router } from 'express';
import {
  getProfile,
  updateProfile,
  changePassword,
} from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import { verifyCsrf } from '../middleware/csrfMiddleware.js';
import { passwordLimiter } from '../middleware/rateLimiter.js';
import validate from '../middleware/validate.js';
import {
  updateProfileSchema,
  changePasswordSchema,
} from '../validators/userValidator.js';

const router = Router();

// All profile routes require an authenticated session
router.use(protect);

router.get('/profile', getProfile);
router.patch(
  '/profile',
  verifyCsrf,
  validate(updateProfileSchema),
  passwordLimiter,
  updateProfile
);
router.patch(
  '/change-password',
  verifyCsrf,
  validate(changePasswordSchema),
  passwordLimiter,
  changePassword
);

export default router;
