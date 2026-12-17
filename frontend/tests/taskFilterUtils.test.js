import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyTaskFiltersAndPagination,
  buildBackendTaskQueryParams,
  buildPageTokens,
  parseFiltersFromSearchParams,
  serializeFiltersToSearchParams,
  sortTasks,
} from '../src/utils/taskFilterUtils.js';
import { getZonedDueBoundsMs } from '../src/utils/dateUtils.js';

const REF_NOW = new Date('2026-12-16T12:00:00+05:30'); // Wednesday in Asia/Kolkata

const SAMPLE_TASKS = [
  {
    _id: 't1',
    title: 'Complete React Assignment',
    description: 'Build reusable filter toolbar',
    priority: 'high',
    dueDate: '2026-12-16T16:00:00+05:30', // Today future
    isCompleted: false,
    completedAt: null,
    createdAt: '2026-12-15T10:00:00.000Z',
  },
  {
    _id: 't2',
    title: 'Fix C++ (v2.0) [urgent]? bug',
    description: 'Contains regex special characters',
    priority: 'low',
    dueDate: '2026-12-17T10:00:00+05:30', // Tomorrow
    isCompleted: false,
    completedAt: null,
    createdAt: '2026-12-15T11:00:00.000Z',
  },
  {
    _id: 't3',
    title: 'Submit Weekly Review',
    description: 'Prepare assignment summary slides',
    priority: 'medium',
    dueDate: '2026-12-15T18:00:00+05:30', // Yesterday (overdue)
    isCompleted: false,
    completedAt: null,
    createdAt: '2026-12-14T09:00:00.000Z',
  },
  {
    _id: 't4',
    title: 'Archive Completed Notes',
    description: 'Finished earlier this week',
    priority: 'high',
    dueDate: '2026-12-14T09:00:00+05:30', // Monday start
    isCompleted: true,
    completedAt: '2026-12-14T10:00:00.000Z',
    createdAt: '2026-12-13T08:00:00.000Z',
  },
  {
    _id: 't5',
    title: 'Plan Next Month Goals',
    description: 'Long-term roadmap item',
    priority: 'medium',
    dueDate: '2026-12-28T10:00:00+05:30', // >7 days out
    isCompleted: false,
    completedAt: null,
    createdAt: '2026-12-16T05:00:00.000Z',
  },
];

describe('taskFilterUtils', () => {
  it('searches case-insensitively across title and description and escapes regex characters literally', () => {
    const byKeyword = applyTaskFiltersAndPagination(
      SAMPLE_TASKS,
      'all',
      { search: '  ASSIGNMENT  ' },
      REF_NOW
    );
    assert.deepEqual(
      byKeyword.items.map((t) => t._id),
      ['t1', 't3']
    );

    const bySpecialChars = applyTaskFiltersAndPagination(
      SAMPLE_TASKS,
      'all',
      { search: 'C++ (v2.0) [urgent]?' },
      REF_NOW
    );
    assert.equal(bySpecialChars.items.length, 1);
    assert.equal(bySpecialChars.items[0]._id, 't2');

    const emptySearch = applyTaskFiltersAndPagination(
      SAMPLE_TASKS,
      'all',
      { search: 'nonexistent-xyz' },
      REF_NOW
    );
    assert.equal(emptySearch.items.length, 0);
    assert.equal(emptySearch.pagination.totalTasks, 0);
    assert.equal(emptySearch.pagination.totalPages, 0);
  });

  it('filters by status and priority while preserving dedicated category constraints', () => {
    const pending = applyTaskFiltersAndPagination(
      SAMPLE_TASKS,
      'all',
      { status: 'pending' },
      REF_NOW
    );
    assert.equal(pending.pagination.totalTasks, 4);

    const completed = applyTaskFiltersAndPagination(
      SAMPLE_TASKS,
      'all',
      { status: 'completed' },
      REF_NOW
    );
    assert.deepEqual(completed.items.map((t) => t._id), ['t4']);

    const overdue = applyTaskFiltersAndPagination(
      SAMPLE_TASKS,
      'all',
      { status: 'overdue' },
      REF_NOW
    );
    assert.deepEqual(overdue.items.map((t) => t._id), ['t3']);

    const upcoming = applyTaskFiltersAndPagination(
      SAMPLE_TASKS,
      'all',
      { status: 'upcoming' },
      REF_NOW
    );
    assert.deepEqual(upcoming.items.map((t) => t._id), ['t2', 't1']);

    // Dedicated Completed category stays restricted to completed tasks even with priority filter
    const completedHigh = applyTaskFiltersAndPagination(
      SAMPLE_TASKS,
      'completed',
      { priority: 'high' },
      REF_NOW
    );
    assert.deepEqual(completedHigh.items.map((t) => t._id), ['t4']);
  });

  it('computes Asia/Kolkata date boundaries (Monday-Sunday, inclusive start, exclusive end)', () => {
    const weekBounds = getZonedDueBoundsMs('this-week', REF_NOW, 'Asia/Kolkata');
    assert.equal(
      new Date(weekBounds.startMs).toISOString(),
      '2026-12-13T18:30:00.000Z' // Mon Dec 14 00:00 IST
    );
    assert.equal(
      new Date(weekBounds.endMs).toISOString(),
      '2026-12-20T18:30:00.000Z' // Mon Dec 21 00:00 IST (exclusive)
    );

    const todayFiltered = applyTaskFiltersAndPagination(
      SAMPLE_TASKS,
      'all',
      { due: 'today' },
      REF_NOW
    );
    assert.deepEqual(todayFiltered.items.map((t) => t._id), ['t1']);

    const tomorrowFiltered = applyTaskFiltersAndPagination(
      SAMPLE_TASKS,
      'all',
      { due: 'tomorrow' },
      REF_NOW
    );
    assert.deepEqual(tomorrowFiltered.items.map((t) => t._id), ['t2']);

    const weekFiltered = applyTaskFiltersAndPagination(
      SAMPLE_TASKS,
      'all',
      { due: 'this-week' },
      REF_NOW
    );
    assert.equal(weekFiltered.pagination.totalTasks, 4);
  });

  it('sorts by newest, oldest, nearest, farthest, and non-alphabetical priority without mutating input', () => {
    const snapshot = SAMPLE_TASKS.map((t) => t._id);

    assert.deepEqual(
      sortTasks(SAMPLE_TASKS, 'newest').map((t) => t._id),
      ['t5', 't2', 't1', 't3', 't4']
    );
    assert.deepEqual(
      sortTasks(SAMPLE_TASKS, 'oldest').map((t) => t._id),
      ['t4', 't3', 't1', 't2', 't5']
    );
    assert.deepEqual(
      sortTasks(SAMPLE_TASKS, 'nearest').map((t) => t._id),
      ['t4', 't3', 't1', 't2', 't5']
    );
    assert.deepEqual(
      sortTasks(SAMPLE_TASKS, 'farthest').map((t) => t._id),
      ['t5', 't2', 't1', 't3', 't4']
    );
    assert.deepEqual(
      sortTasks(SAMPLE_TASKS, 'priority').map((t) => t.priority),
      ['high', 'high', 'medium', 'medium', 'low']
    );

    // Original array remains untouched
    assert.deepEqual(SAMPLE_TASKS.map((t) => t._id), snapshot);
  });

  it('paginates matching results after sorting and clamps out-of-range page numbers', () => {
    const page1 = applyTaskFiltersAndPagination(
      SAMPLE_TASKS,
      'all',
      { sort: 'nearest', page: 1, limit: 2 },
      REF_NOW
    );
    assert.deepEqual(page1.items.map((t) => t._id), ['t4', 't3']);
    assert.deepEqual(page1.pagination, {
      currentPage: 1,
      totalPages: 3,
      totalTasks: 5,
      limit: 2,
      hasNextPage: true,
      hasPreviousPage: false,
    });

    // Clamps page 99 down to page 3 (e.g. after deleting last item on a page)
    const clamped = applyTaskFiltersAndPagination(
      SAMPLE_TASKS,
      'all',
      { sort: 'nearest', page: 99, limit: 2 },
      REF_NOW
    );
    assert.equal(clamped.pagination.currentPage, 3);
    assert.deepEqual(clamped.items.map((t) => t._id), ['t5']);
    assert.equal(clamped.pagination.hasNextPage, false);
    assert.equal(clamped.pagination.hasPreviousPage, true);
  });

  it('normalizes URLSearchParams and builds clean backend query objects', () => {
    const rawParams = new URLSearchParams(
      'search=%20project%20&status=invalid&priority=HIGH&due=this-week&sort=priority&page=-3&limit=999'
    );
    const parsed = parseFiltersFromSearchParams(rawParams, 'all');
    assert.deepEqual(parsed, {
      search: 'project',
      status: 'all',
      priority: 'high',
      due: 'this-week',
      sort: 'priority',
      page: 1,
      limit: 10,
    });

    const serialized = serializeFiltersToSearchParams(parsed, 'all');
    assert.equal(
      serialized.toString(),
      'search=project&priority=high&due=this-week&sort=priority'
    );

    const backendQuery = buildBackendTaskQueryParams(parsed);
    assert.deepEqual(backendQuery, {
      search: 'project',
      priority: 'high',
      due: 'this-week',
      sort: 'priority',
      page: 1,
      limit: 10,
    });
    assert.equal('status' in backendQuery, false);
  });

  it('supports combined filters simultaneously and generates pagination ellipsis tokens', () => {
    const combined = applyTaskFiltersAndPagination(
      SAMPLE_TASKS,
      'all',
      {
        search: 'assignment',
        status: 'pending',
        priority: 'high',
        due: 'this-week',
        sort: 'nearest',
        page: 1,
        limit: 10,
      },
      REF_NOW
    );
    assert.equal(combined.pagination.totalTasks, 1);
    assert.equal(combined.items[0]._id, 't1');

    assert.deepEqual(buildPageTokens(5, 12), [
      1,
      'ellipsis-left',
      4,
      5,
      6,
      'ellipsis-right',
      12,
    ]);
  });
});
