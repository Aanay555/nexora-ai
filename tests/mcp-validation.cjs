const ts = require('typescript');
const fs = require('node:fs');
const assert = require('node:assert/strict');

const source = fs.readFileSync('src/app/lib/mcp-validation.ts', 'utf8');
const js = ts.transpile(source, { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 });
const apiExports = {};
Function('exports', 'require', js)(apiExports, require);
const validate = apiExports.validateMcpSocialPublishInput;

assert.deepEqual(validate({ message: 'Hello', platforms: ['facebook'] }), {
  message: 'Hello',
  platforms: ['facebook'],
});
assert.equal(validate({ message: 'Hello' }), null, 'Instagram default requires media');
assert.ok(validate({
  message: 'Hello',
  platforms: ['instagram'],
  image_url: 'https://cdn.example.com/image.png',
}));
assert.ok(validate({
  message: 'Hello',
  platforms: ['facebook'],
  video_url: 'https://media.example.com/reel.mp4',
}));
assert.equal(validate({ message: 'Hello', platforms: ['facebook'], image_url: 'http://cdn.example.com/a.png' }), null);
assert.equal(validate({ message: 'Hello', platforms: ['facebook'], image_url: 'https://localhost/a.png' }), null);
assert.equal(validate({ message: 'Hello', platforms: ['facebook'], image_url: 'https://127.0.0.1/a.png' }), null);
assert.equal(validate({ message: 'Hello', platforms: ['facebook'], image_url: 'https://user:pass@cdn.example.com/a.png' }), null);
assert.equal(validate({ message: 'Hello', platforms: ['facebook'], image_url: 'https://cdn.example.com/a.png', video_url: 'https://cdn.example.com/a.mp4' }), null);
assert.equal(validate({ message: 'x'.repeat(2201), platforms: ['instagram'], image_url: 'https://cdn.example.com/a.png' }), null);
assert.equal(validate({ message: 'Hello', platforms: ['facebook', 'facebook'] }), null);
assert.equal(validate({ message: 'Hello', platforms: ['tiktok'] }), null);
assert.equal(validate({ message: 'Hello', platforms: ['facebook'], offer_id: 'not-a-uuid' }), null);
assert.equal(validate({ message: 'x'.repeat(5001), platforms: ['facebook'] }), null);
console.log('MCP social publishing validation: 14 checks passed');
