// Verify rebuilding never dirties tracked sources in a Git checkout.
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const git = (...args) => execFileSync('git', args, {cwd: root, encoding: 'utf8'});
assert.equal(git('ls-files', '--', 'desktop/frontend').trim(), '', 'Generated desktop files must not be tracked');
const source = path.join(root, 'index.html');
const original = fs.readFileSync(source);
execFileSync(process.execPath, [path.join(root, 'desktop/prepare.cjs')], {cwd: root});
for (const name of ['index.html', 'host-bridge.js', 'desktop-ui.css', 'sw.js', 'manifest.webmanifest', 'icons/icon-192.png', 'theme-art/sakura.svg']) {
  const rel = 'desktop/frontend/' + name;
  assert.ok(fs.statSync(path.join(root, rel)).size > 0, 'Missing ' + rel);
  assert.ok(git('check-ignore', '--', rel).trim(), 'Generated asset must be ignored: ' + rel);
}
assert.deepEqual(fs.readFileSync(source), original, 'Browser source was modified');
assert.equal(git('status', '--porcelain', '--untracked-files=all', '--', 'desktop/frontend').trim(), '', 'Rebuild must not dirty generated output');
console.log('PASS: generated desktop assets are untracked, ignored and reproducible');
