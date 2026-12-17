import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildChangePasswordPayload,
  buildProfileUpdatePayload,
  changePasswordSchema,
  createUpdateProfileSchema,
} from '../src/validators/profileSchemas.js';
import { formatMemberSince } from '../src/utils/dateUtils.js';

test('formatMemberSince renders Month YYYY in Asia/Kolkata', () => {
  assert.equal(formatMemberSince('2026-12-01T10:00:00.000Z'), 'Member since December 2026');
  assert.equal(formatMemberSince(''), 'Member since —');
});

test('update profile allows name-only change without currentPassword', () => {
  const schema = createUpdateProfileSchema('aryan.test@example.com');
  const result = schema.safeParse({
    name: '  Aryan S. Sawant  ',
    email: 'aryan.test@example.com',
    currentPassword: '',
  });

  assert.equal(result.success, true);
  assert.equal(result.data.name, 'Aryan S. Sawant');
  assert.equal(result.data.email, 'aryan.test@example.com');

  const built = buildProfileUpdatePayload(result.data, {
    name: 'Aryan Sawant',
    email: 'aryan.test@example.com',
  });
  assert.equal(built.hasChanges, true);
  assert.equal(built.nameChanged, true);
  assert.equal(built.emailChanged, false);
  assert.deepEqual(built.payload, { name: 'Aryan S. Sawant' });
});

test('update profile ignores case/whitespace differences when checking email change', () => {
  const schema = createUpdateProfileSchema('aryan.test@example.com');
  const result = schema.safeParse({
    name: 'Aryan Sawant',
    email: '  ARYAN.TEST@EXAMPLE.COM ',
  });

  assert.equal(result.success, true);
  const built = buildProfileUpdatePayload(result.data, {
    name: 'Aryan Sawant',
    email: 'aryan.test@example.com',
  });
  assert.equal(built.hasChanges, false);
  assert.deepEqual(built.payload, {});
});

test('update profile requires currentPassword when email changes', () => {
  const schema = createUpdateProfileSchema('aryan.test@example.com');
  const missingPassword = schema.safeParse({
    name: 'Aryan Sawant',
    email: 'new.email@example.com',
    currentPassword: '',
  });

  assert.equal(missingPassword.success, false);
  assert.equal(missingPassword.error.issues[0].path[0], 'currentPassword');

  const withPassword = schema.safeParse({
    name: 'Aryan Sawant',
    email: '  New.Email@Example.com ',
    currentPassword: 'CurrentPassword123',
  });

  assert.equal(withPassword.success, true);
  const built = buildProfileUpdatePayload(withPassword.data, {
    name: 'Aryan Sawant',
    email: 'aryan.test@example.com',
  });
  assert.equal(built.emailChanged, true);
  assert.deepEqual(built.payload, {
    email: 'new.email@example.com',
    currentPassword: 'CurrentPassword123',
  });
});

test('update profile rejects short names and unauthorized fields', () => {
  const schema = createUpdateProfileSchema('aryan.test@example.com');

  const shortName = schema.safeParse({
    name: ' A ',
    email: 'aryan.test@example.com',
  });
  assert.equal(shortName.success, false);

  const extraField = schema.safeParse({
    name: 'Aryan Sawant',
    email: 'aryan.test@example.com',
    role: 'admin',
  });
  assert.equal(extraField.success, false);
});

test('change password validates 15-char minimum, mismatch, equality, and no trimming', () => {
  const tooShort = changePasswordSchema.safeParse({
    currentPassword: 'old-password-12345',
    newPassword: 'short-password',
    confirmNewPassword: 'short-password',
  });
  assert.equal(tooShort.success, false);

  const reused = changePasswordSchema.safeParse({
    currentPassword: 'SamePasswordValue123',
    newPassword: 'SamePasswordValue123',
    confirmNewPassword: 'SamePasswordValue123',
  });
  assert.equal(reused.success, false);
  assert.equal(reused.error.issues[0].path[0], 'newPassword');

  const mismatch = changePasswordSchema.safeParse({
    currentPassword: 'CurrentPassword12345',
    newPassword: 'BrandNewPassword12345',
    confirmNewPassword: 'DifferentPassword12345',
  });
  assert.equal(mismatch.success, false);
  assert.equal(mismatch.error.issues[0].path[0], 'confirmNewPassword');

  const spaced = changePasswordSchema.safeParse({
    currentPassword: '  old pass 1234567  ',
    newPassword: '  new pass with spaces!  ',
    confirmNewPassword: '  new pass with spaces!  ',
  });
  assert.equal(spaced.success, true);
  assert.deepEqual(buildChangePasswordPayload(spaced.data), {
    currentPassword: '  old pass 1234567  ',
    newPassword: '  new pass with spaces!  ',
    confirmNewPassword: '  new pass with spaces!  ',
  });
});
