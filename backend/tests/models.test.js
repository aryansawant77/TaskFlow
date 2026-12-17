import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import Task from '../src/models/Task.js';

const getValidationError = async (doc) => {
  try {
    await doc.validate();
    return null;
  } catch (error) {
    return error;
  }
};

describe('User Model Schema & Validation', () => {
  const createValidUserData = () => ({
    name: 'Aryan Sharma',
    email: 'Aryan.Sharma@Example.com',
    passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$placeholderSalt$placeholderHash',
  });

  it('passes validation for a valid user', async () => {
    const user = new User(createValidUserData());
    const error = await getValidationError(user);

    expect(error).toBeNull();
    expect(User.collection.collectionName).toBe('users');
    expect(User.schema.options.timestamps).toBe(true);
  });

  it('fails validation when name is missing', async () => {
    const data = createValidUserData();
    delete data.name;

    const user = new User(data);
    const error = await getValidationError(user);

    expect(error).not.toBeNull();
    expect(error.errors.name).toBeDefined();
  });

  it('fails validation when email is missing', async () => {
    const data = createValidUserData();
    delete data.email;

    const user = new User(data);
    const error = await getValidationError(user);

    expect(error).not.toBeNull();
    expect(error.errors.email).toBeDefined();
  });

  it('fails validation when email format is invalid', async () => {
    const user = new User({
      ...createValidUserData(),
      email: 'not-a-valid-email',
    });
    const error = await getValidationError(user);

    expect(error).not.toBeNull();
    expect(error.errors.email).toBeDefined();
  });

  it('fails validation when passwordHash is missing', async () => {
    const data = createValidUserData();
    delete data.passwordHash;

    const user = new User(data);
    const error = await getValidationError(user);

    expect(error).not.toBeNull();
    expect(error.errors.passwordHash).toBeDefined();
  });

  it('converts email to lowercase and trims whitespace', () => {
    const user = new User({
      ...createValidUserData(),
      email: '  USER.Name@Example.COM  ',
    });

    expect(user.email).toBe('user.name@example.com');
  });

  it('sets default tokenVersion to 0', () => {
    const user = new User(createValidUserData());

    expect(user.tokenVersion).toBe(0);
  });

  it('excludes passwordHash from JSON output and default query selection', () => {
    const user = new User(createValidUserData());
    const jsonOutput = user.toJSON();
    const serialized = JSON.parse(JSON.stringify(user));

    expect(jsonOutput.passwordHash).toBeUndefined();
    expect(serialized.passwordHash).toBeUndefined();
    expect(User.schema.path('passwordHash').options.select).toBe(false);
  });

  it('declares a unique email index without duplicate definitions', () => {
    const indexes = User.schema.indexes();
    const emailIndexes = indexes.filter(([fields]) => fields.email === 1);

    expect(User.schema.path('email').options.unique).toBe(true);
    expect(emailIndexes).toHaveLength(1);
    expect(emailIndexes[0][1].unique).toBe(true);
  });
});

describe('Task Model Schema & Validation', () => {
  const createValidTaskData = () => ({
    userId: new mongoose.Types.ObjectId(),
    title: 'Complete TaskFlow Phase 3',
    description: 'Design User and Task Mongoose schemas',
    priority: 'high',
    dueDate: new Date('2027-01-15T18:00:00.000Z'),
  });

  it('passes validation for a valid task', async () => {
    const task = new Task(createValidTaskData());
    const error = await getValidationError(task);

    expect(error).toBeNull();
    expect(Task.collection.collectionName).toBe('tasks');
    expect(Task.schema.options.timestamps).toBe(true);
  });

  it('fails validation when userId is missing', async () => {
    const data = createValidTaskData();
    delete data.userId;

    const task = new Task(data);
    const error = await getValidationError(task);

    expect(error).not.toBeNull();
    expect(error.errors.userId).toBeDefined();
  });

  it('fails validation when title is missing', async () => {
    const data = createValidTaskData();
    delete data.title;

    const task = new Task(data);
    const error = await getValidationError(task);

    expect(error).not.toBeNull();
    expect(error.errors.title).toBeDefined();
  });

  it('fails validation when title is empty or whitespace-only', async () => {
    const emptyTitleTask = new Task({
      ...createValidTaskData(),
      title: '',
    });
    const whitespaceTitleTask = new Task({
      ...createValidTaskData(),
      title: '   ',
    });

    const emptyError = await getValidationError(emptyTitleTask);
    const whitespaceError = await getValidationError(whitespaceTitleTask);

    expect(emptyError).not.toBeNull();
    expect(emptyError.errors.title).toBeDefined();
    expect(whitespaceError).not.toBeNull();
    expect(whitespaceError.errors.title).toBeDefined();
  });

  it('fails validation when priority is invalid', async () => {
    const task = new Task({
      ...createValidTaskData(),
      priority: 'urgent',
    });
    const error = await getValidationError(task);

    expect(error).not.toBeNull();
    expect(error.errors.priority).toBeDefined();
  });

  it('fails validation when dueDate is missing', async () => {
    const data = createValidTaskData();
    delete data.dueDate;

    const task = new Task(data);
    const error = await getValidationError(task);

    expect(error).not.toBeNull();
    expect(error.errors.dueDate).toBeDefined();
  });

  it('fails validation when dueDate is an invalid date', async () => {
    const taskWithInvalidString = new Task({
      ...createValidTaskData(),
      dueDate: 'not-a-valid-date',
    });
    const taskWithInvalidDate = new Task({
      ...createValidTaskData(),
      dueDate: new Date('invalid-date'),
    });

    const stringError = await getValidationError(taskWithInvalidString);
    const dateError = await getValidationError(taskWithInvalidDate);

    expect(stringError).not.toBeNull();
    expect(stringError.errors.dueDate).toBeDefined();
    expect(dateError).not.toBeNull();
    expect(dateError.errors.dueDate).toBeDefined();
  });

  it('sets default priority to medium', () => {
    const data = createValidTaskData();
    delete data.priority;

    const task = new Task(data);

    expect(task.priority).toBe('medium');
  });

  it('sets default isCompleted to false', () => {
    const task = new Task(createValidTaskData());

    expect(task.isCompleted).toBe(false);
  });

  it('sets default completedAt to null', () => {
    const task = new Task(createValidTaskData());

    expect(task.completedAt).toBeNull();
  });

  it('configures task ownership (userId) as immutable referencing User', () => {
    const userIdPath = Task.schema.path('userId');
    const originalOwner = new mongoose.Types.ObjectId();
    const otherOwner = new mongoose.Types.ObjectId();

    const task = new Task({
      ...createValidTaskData(),
      userId: originalOwner,
    });
    task.isNew = false;
    task.userId = otherOwner;

    expect(userIdPath.options.ref).toBe('User');
    expect(userIdPath.options.immutable).toBe(true);
    expect(task.userId.toString()).toBe(originalOwner.toString());
  });

  it('accepts past due dates to support overdue tasks', async () => {
    const pastDate = new Date('2020-01-15T10:30:00.000Z');
    const task = new Task({
      ...createValidTaskData(),
      dueDate: pastDate,
    });
    const error = await getValidationError(task);

    expect(error).toBeNull();
    expect(task.dueDate.toISOString()).toBe(pastDate.toISOString());
  });

  it('declares the required compound indexes without redundant userId index', () => {
    const indexes = Task.schema.indexes().map(([fields]) => fields);

    expect(indexes).toContainEqual({ userId: 1, dueDate: 1 });
    expect(indexes).toContainEqual({ userId: 1, isCompleted: 1, dueDate: 1 });
    expect(indexes).toContainEqual({ userId: 1, priority: 1 });
    expect(indexes).not.toContainEqual({ userId: 1 });
  });
});
