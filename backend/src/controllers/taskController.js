import mongoose from 'mongoose';
import Task from '../models/Task.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import {
  DEFAULT_TIMEZONE,
  escapeRegex,
  getZonedDateBounds,
} from '../utils/dateRange.js';

const ALLOWED_UPDATE_FIELDS = ['title', 'description', 'priority', 'dueDate'];
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const STANDARD_SORT_MAP = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  nearest: { dueDate: 1, _id: 1 },
  farthest: { dueDate: -1, _id: -1 },
};

/**
 * Builds an owner-scoped MongoDB filter from validated query parameters.
 * Never spreads raw req.query; ownership (`userId`) cannot be overridden.
 */
const buildOwnerTaskFilter = (ownerObjectId, validatedQuery, now) => {
  const { search, status, priority, due } = validatedQuery;
  const andConditions = [];

  if (search && search.length > 0) {
    const safeRegex = new RegExp(escapeRegex(search), 'i');
    andConditions.push({
      $or: [{ title: safeRegex }, { description: safeRegex }],
    });
  }

  if (priority) {
    andConditions.push({ priority });
  }

  if (status === 'pending') {
    andConditions.push({ isCompleted: false });
  } else if (status === 'completed') {
    andConditions.push({ isCompleted: true });
  } else if (status === 'overdue') {
    andConditions.push({ isCompleted: false, dueDate: { $lt: now } });
  } else if (status === 'upcoming') {
    andConditions.push({
      isCompleted: false,
      dueDate: {
        $gte: now,
        $lte: new Date(now.getTime() + SEVEN_DAYS_MS),
      },
    });
  }

  if (due) {
    const { start, end } = getZonedDateBounds(due, now, DEFAULT_TIMEZONE);
    andConditions.push({
      dueDate: {
        $gte: start,
        $lt: end,
      },
    });
  }

  if (andConditions.length === 0) {
    return { userId: ownerObjectId };
  }

  return {
    userId: ownerObjectId,
    $and: andConditions,
  };
};

/**
 * POST /api/tasks
 * Creates a new personal task owned exclusively by the authenticated user.
 */
export const createTask = async (req, res) => {
  const { title, description, priority, dueDate } = req.validated.body;

  const task = await Task.create({
    userId: req.user._id,
    title,
    description,
    priority,
    dueDate,
    isCompleted: false,
    completedAt: null,
  });

  return ApiResponse.success(res, {
    statusCode: 201,
    message: 'Task created successfully',
    data: { task },
  });
};

/**
 * GET /api/tasks
 * Retrieves the authenticated user's tasks with search, status/priority/due
 * filtering, sorting (including custom priority ranking), and pagination.
 */
export const getTasks = async (req, res) => {
  const validatedQuery = req.validated.query;
  const { sort, page, limit } = validatedQuery;

  const ownerObjectId = new mongoose.Types.ObjectId(req.user._id);
  const now = new Date();
  const filter = buildOwnerTaskFilter(ownerObjectId, validatedQuery, now);
  const skip = (page - 1) * limit;

  let tasks;
  let totalTasks;

  if (sort === 'priority') {
    const [result] = await Task.aggregate([
      { $match: filter },
      {
        $addFields: {
          priorityRank: {
            $switch: {
              branches: [
                { case: { $eq: ['$priority', 'high'] }, then: 3 },
                { case: { $eq: ['$priority', 'medium'] }, then: 2 },
                { case: { $eq: ['$priority', 'low'] }, then: 1 },
              ],
              default: 0,
            },
          },
        },
      },
      { $sort: { priorityRank: -1, _id: -1 } },
      { $project: { priorityRank: 0 } },
      {
        $facet: {
          tasks: [{ $skip: skip }, { $limit: limit }],
          totalCount: [{ $count: 'count' }],
        },
      },
    ]);

    tasks = result?.tasks || [];
    totalTasks = result?.totalCount?.[0]?.count || 0;
  } else {
    const sortSpec = STANDARD_SORT_MAP[sort] || STANDARD_SORT_MAP.newest;
    [tasks, totalTasks] = await Promise.all([
      Task.find(filter).sort(sortSpec).skip(skip).limit(limit),
      Task.countDocuments(filter),
    ]);
  }

  const totalPages = totalTasks === 0 ? 0 : Math.ceil(totalTasks / limit);

  return ApiResponse.success(res, {
    statusCode: 200,
    message: 'Tasks retrieved successfully',
    data: {
      tasks,
      count: tasks.length,
      pagination: {
        currentPage: page,
        totalPages,
        totalTasks,
        limit,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1 && totalPages > 0,
      },
    },
  });
};

/**
 * GET /api/tasks/stats
 * Computes dashboard statistics strictly scoped to the authenticated user's tasks.
 */
export const getTaskStats = async (req, res) => {
  const ownerObjectId = new mongoose.Types.ObjectId(req.user._id);
  const now = new Date();
  const sevenDaysFromNow = new Date(now.getTime() + SEVEN_DAYS_MS);
  const { start: todayStart, end: todayEnd } = getZonedDateBounds(
    'today',
    now,
    DEFAULT_TIMEZONE
  );

  const [aggregated] = await Task.aggregate([
    { $match: { userId: ownerObjectId } },
    {
      $group: {
        _id: null,
        totalTasks: { $sum: 1 },
        pendingTasks: {
          $sum: { $cond: [{ $eq: ['$isCompleted', false] }, 1, 0] },
        },
        completedTasks: {
          $sum: { $cond: [{ $eq: ['$isCompleted', true] }, 1, 0] },
        },
        overdueTasks: {
          $sum: {
            $cond: [
              { $and: [{ $eq: ['$isCompleted', false] }, { $lt: ['$dueDate', now] }] },
              1,
              0,
            ],
          },
        },
        upcomingTasks: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $eq: ['$isCompleted', false] },
                  { $gte: ['$dueDate', now] },
                  { $lte: ['$dueDate', sevenDaysFromNow] },
                ],
              },
              1,
              0,
            ],
          },
        },
        todayTasks: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $eq: ['$isCompleted', false] },
                  { $gte: ['$dueDate', todayStart] },
                  { $lt: ['$dueDate', todayEnd] },
                ],
              },
              1,
              0,
            ],
          },
        },
        highPriorityPendingTasks: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $eq: ['$isCompleted', false] },
                  { $eq: ['$priority', 'high'] },
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);

  const totalTasks = aggregated?.totalTasks || 0;
  const completedTasks = aggregated?.completedTasks || 0;
  const completionPercentage =
    totalTasks === 0
      ? 0
      : Number(((completedTasks / totalTasks) * 100).toFixed(2));

  return ApiResponse.success(res, {
    statusCode: 200,
    message: 'Dashboard statistics retrieved successfully',
    data: {
      totalTasks,
      pendingTasks: aggregated?.pendingTasks || 0,
      completedTasks,
      overdueTasks: aggregated?.overdueTasks || 0,
      upcomingTasks: aggregated?.upcomingTasks || 0,
      todayTasks: aggregated?.todayTasks || 0,
      highPriorityPendingTasks: aggregated?.highPriorityPendingTasks || 0,
      completionPercentage,
    },
  });
};

/**
 * GET /api/tasks/:id
 * Retrieves a single task scoped by both task ID and authenticated owner ID.
 */
export const getTaskById = async (req, res) => {
  const { id: taskId } = req.validated.params;

  const task = await Task.findOne({
    _id: taskId,
    userId: req.user._id,
  });

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  return ApiResponse.success(res, {
    statusCode: 200,
    message: 'Task retrieved successfully',
    data: { task },
  });
};

/**
 * PATCH /api/tasks/:id
 * Atomically updates allowlisted task fields using an owner-scoped filter.
 */
export const updateTask = async (req, res) => {
  const { id: taskId } = req.validated.params;
  const validatedBody = req.validated.body;

  const updates = {};
  for (const field of ALLOWED_UPDATE_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(validatedBody, field)) {
      updates[field] = validatedBody[field];
    }
  }

  const task = await Task.findOneAndUpdate(
    { _id: taskId, userId: req.user._id },
    { $set: updates },
    {
      returnDocument: 'after',
      runValidators: true,
      upsert: false,
    }
  );

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  return ApiResponse.success(res, {
    statusCode: 200,
    message: 'Task updated successfully',
    data: { task },
  });
};

/**
 * DELETE /api/tasks/:id
 * Deletes a task only if it belongs to the authenticated user.
 */
export const deleteTask = async (req, res) => {
  const { id: taskId } = req.validated.params;

  const deletedTask = await Task.findOneAndDelete({
    _id: taskId,
    userId: req.user._id,
  });

  if (!deletedTask) {
    throw new ApiError(404, 'Task not found');
  }

  return res.status(200).json({
    success: true,
    message: 'Task deleted successfully',
  });
};

/**
 * PATCH /api/tasks/:id/complete
 * Marks an owner's task as completed and preserves the original completedAt
 * timestamp on repeated completion requests until the task is reopened.
 */
export const completeTask = async (req, res) => {
  const { id: taskId } = req.validated.params;

  let task = await Task.findOneAndUpdate(
    { _id: taskId, userId: req.user._id, isCompleted: false },
    { $set: { isCompleted: true, completedAt: new Date() } },
    { returnDocument: 'after', runValidators: true }
  );

  if (!task) {
    task = await Task.findOne({ _id: taskId, userId: req.user._id });
    if (!task) {
      throw new ApiError(404, 'Task not found');
    }
  }

  return ApiResponse.success(res, {
    statusCode: 200,
    message: 'Task marked as completed',
    data: { task },
  });
};

/**
 * PATCH /api/tasks/:id/reopen
 * Reopens an owner's task by resetting isCompleted to false and completedAt to null.
 */
export const reopenTask = async (req, res) => {
  const { id: taskId } = req.validated.params;

  const task = await Task.findOneAndUpdate(
    { _id: taskId, userId: req.user._id },
    { $set: { isCompleted: false, completedAt: null } },
    { returnDocument: 'after', runValidators: true }
  );

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  return ApiResponse.success(res, {
    statusCode: 200,
    message: 'Task reopened successfully',
    data: { task },
  });
};
