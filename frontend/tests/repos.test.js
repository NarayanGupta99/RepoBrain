import test from 'node:test';
import assert from 'node:assert/strict';
import { filterRepos, progress, sortRepos } from '../src/utils/repos.js';

test('unknown file counts remain indeterminate; reported progress stays within bounds', () => {
  assert.equal(progress({ filesTotal: 0, filesProcessed: 0 }), null);
  assert.equal(progress({ filesTotal: 6, filesProcessed: 2 }), 33);
  assert.equal(progress({ filesTotal: 6, filesProcessed: 8 }), 100);
});

test('filters combine case-insensitive search, visibility, language and index status', () => {
  const item = { name: 'Sample', language: 'Java', indexStatus: 'READY', isPrivate: true };
  const filters = { query: '  SAMPLE ', visibility: 'private', language: 'Java', status: 'READY' };
  const input = [
    item,
    { ...item, name: 'different' },
    { ...item, language: 'Go' },
    { ...item, indexStatus: 'FAILED' },
    { ...item, isPrivate: false },
  ];
  assert.deepEqual(filterRepos(input, filters), [item]);
});

test('pinned items sort first without mutating the server list', () => {
  const items = ['PENDING', 'READY', 'INDEXING', 'FAILED'].map((indexStatus, id) => ({
    indexStatus,
    id,
  }));
  assert.deepEqual(
    sortRepos(items, [0]).map((r) => r.id),
    [0, 2, 1, 3],
  );
  assert.deepEqual(
    items.map((r) => r.id),
    [0, 1, 2, 3],
  );
});
