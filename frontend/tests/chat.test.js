import test from 'node:test';
import assert from 'node:assert/strict';
import { getSources } from '../src/utils/citations.js';
import { readReply } from '../src/api/chat.js';

const repo = { htmlUrl: 'https://github.com/example/repo/', defaultBranch: 'feature/dev #2' };
const source = { filePath: 'project/My Program#.java', startLine: null, endLine: null };

test('file-only citations omit null ranges and consolidate repeated chunks', () => {
  const results = getSources([source, source, null, {}, { filePath: ' ' }], repo);
  assert.equal(results.length, 1);
  assert.equal(results[0].label, 'project/My Program#.java');
  assert.equal(
    results[0].href,
    'https://github.com/example/repo/blob/feature/dev%20%232/project/My%20Program%23.java',
  );
});

test('single lines and distinct ranges get precise GitHub anchors', () => {
  const results = getSources(
    [
      { ...source, startLine: '8', endLine: 8 },
      { ...source, startLine: 8, endLine: 10 },
      { ...source, startLine: 8 },
      { ...source, startLine: 20, endLine: 2 },
      { ...source, startLine: 0, endLine: 1 },
    ],
    repo,
  );
  assert.deepEqual(
    results.map((s) => s.lines),
    [':8', ':8–10', ':20', ''],
  );
  assert.match(results[0].href, /#L8$/);
  assert.match(results[1].href, /#L8-L10$/);
});

test('unusable URLs leave readable text and never form unsafe links', () => {
  for (const htmlUrl of ['https://github.com.evil.test', 'javascript:alert(1)', '', null]) {
    assert.equal(getSources([source], { ...repo, htmlUrl })[0].href, null);
  }
  assert.equal(getSources([{ filePath: '../test' }], repo)[0].href, null);
  assert.deepEqual(getSources(null, repo), []);
});

function byteStream(value) {
  const bytes = new TextEncoder().encode(value);
  return new ReadableStream({
    start(controller) {
      // Worst-case fragmentation through line endings, UTF-8 and JSON escapes.
      for (let i = 0; i < bytes.length; i++) controller.enqueue(bytes.slice(i, i + 1));
      controller.close();
    },
  });
}

test('split Spring SSE handles CRLF, multibyte tokens, indentation and saved citations', async () => {
  const reply = { id: 'saved', role: 'ASSISTANT', content: 'Hi 👋\n  fn()', citations: [source] };
  const frames = [
    ': ping',
    'event:user_message\ndata:{"id":"question"}',
    'event:token\ndata:Hi',
    'event:token\ndata: 👋',
    'event: token\ndata: "\\n  fn()"',
    'event:assistant_message\ndata:' + JSON.stringify(reply),
    'event:done\ndata:[DONE]',
  ];
  const results = [];
  await readReply(byteStream(frames.join('\n\n').replaceAll('\n', '\r\n')), {
    onUserMessage: (v) => results.push(v.id),
    onToken: (v) => results.push(v),
    onAssistantMessage: (v) => results.push(v),
    onDone: (v) => results.push(v),
  });
  assert.deepEqual(results, ['question', 'Hi', ' 👋', '\n  fn()', reply, '[DONE]']);
});

test('batch frames preserve raw multi-line tokens and ignore trailing tokens after final answer', async () => {
  const chunk =
    'event:token\ndata:0\ndata:  false\n\nevent:assistant_message\ndata:{"id":"ok"}\n\n' +
    'event:token\ndata:duplicate\n\nevent:done\ndata:[DONE]\n\n';
  const tokens = [];
  await readReply(new Response(chunk).body, { onToken: (t) => tokens.push(t) });
  assert.deepEqual(tokens, ['0\n  false']);
});

test('truncated replies and server-side stream errors are not considered complete', async () => {
  await assert.rejects(readReply(byteStream('event:token\ndata:half\n\n')), /Connection lost/);
  await assert.rejects(readReply(byteStream('event:error\ndata:error\n\n')), /interrupted/);
  await assert.rejects(readReply(byteStream('event:done\ndata:[DONE]\n\n')), /without a saved response/);
});
