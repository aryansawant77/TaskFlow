import { Router } from 'express';
import {
  createTask,
  getTasks,
  getTaskStats,
  getTaskById,
  updateTask,
  deleteTask,
  completeTask,
  reopenTask,
} from '../controllers/taskController.js';
import { protect } from '../middleware/authMiddleware.js';
import { verifyCsrf } from '../middleware/csrfMiddleware.js';
import validate from '../middleware/validate.js';
import {
  createTaskSchema,
  updateTaskSchema,
  taskQuerySchema,
  emptyTaskQuerySchema,
  validateTaskId,
} from '../validators/taskValidator.js';

const router = Router();

// All task routes require an authenticated user session
router.use(protect);

router.post('/', verifyCsrf, validate(createTaskSchema), createTask);
router.get('/', validate(taskQuerySchema, 'query'), getTasks);
// Register /stats before /:id so "stats" is never interpreted as a task ID
router.get('/stats', validate(emptyTaskQuerySchema, 'query'), getTaskStats);
router.get('/:id', validateTaskId, getTaskById);
router.patch('/:id', verifyCsrf, validateTaskId, validate(updateTaskSchema), updateTask);
router.delete('/:id', verifyCsrf, validateTaskId, deleteTask);
router.patch('/:id/complete', verifyCsrf, validateTaskId, completeTask);
router.patch('/:id/reopen', verifyCsrf, validateTaskId, reopenTask);

export default router;
