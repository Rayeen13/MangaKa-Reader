// Run with Node: node desktop/tests/prepare-line-endings-test.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');

const root = path.resolve(__dirname, '../..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'mangaka-line-endings-'));
const textInputs = [
  'index.html', 'manifest.webmanifest', 'sw.js',
  'web/file-size.js', 'shared/reading-controls.css', 'shared/reading-controls.js', 'shared/workspace-overlays.js', 'shared/bookmark-state.js', 'desktop/prepare.cjs', 'desktop/desktop-patches.cjs',
  'desktop/desktop-ui.js', 'desktop/source-policy.js', 'desktop/import-order.js', 'desktop/chapter-selection.js',
  'desktop/desktop-ui.css', 'desktop/theme-variants.css', 'desktop/profile.css', 'desktop/theme-art.css', 'shared/liquid-glass.css', 'shared/collection-layout.css', 'shared/card-preferences.js', 'shared/glass-material.js', 'shared/modal-layout.js', 'shared/modal-layout.css', 'shared/inset-shell.css', 'shared/inset-shell.js', 'shared/inset-shell-patches.cjs', 'shared/library-dashboard.js', 'shared/library-dashboard.css', 'shared/dashboard-patches.cjs', 'shared/motion.css', 'shared/motion-settings.js', 'desktop/theme-art.js', 'desktop/onboarding.js', 'desktop/host-bridge.js', 'desktop/content-filter.js', 'desktop/navigation.js', 'desktop/cover-loader.js', 'desktop/tooltips.js',
];
const artNames = fs.readdirSync(path.join(root, 'desktop/theme-art'));
textInputs.push(...artNames.map(name=>'desktop/theme-art/'+name));
const iconNames = fs.readdirSync(path.join(root, 'icons'));
const outputs = [
  'index.html', 'manifest.webmanifest', 'sw.js', 'desktop-ui.css',
  'host-bridge.js', ...artNames.map(name=>'theme-art/'+name), ...iconNames.map(name => 'icons/' + name),
];

try {
  let baseline;
  for (const endings of ['lf', 'crlf', 'mixed']) {
    const fixture = path.join(temp, endings);
    const originals = new Map();
    for (const rel of textInputs) {
      const lf = fs.readFileSync(path.join(root, rel), 'utf8').replace(/\r\n/g, '\n');
      let line = 0;
      const value = endings === 'lf' ? lf : lf.replace(/\n/g, () =>
        endings === 'crlf' || line++ % 2 === 0 ? '\r\n' : '\n');
      originals.set(rel, Buffer.from(value, 'utf8'));
      const target = path.join(fixture, rel);
      fs.mkdirSync(path.dirname(target), {recursive: true});
      fs.writeFileSync(target, originals.get(rel));
    }
    fs.cpSync(path.join(root, 'icons'), path.join(fixture, 'icons'), {recursive: true});
    execFileSync(process.execPath, [path.join(fixture, 'desktop/prepare.cjs')]);
    const generated = new Map(outputs.map(rel => [
      rel, fs.readFileSync(path.join(fixture, 'desktop/frontend', rel)),
    ]));
    assert.match(generated.get('index.html').toString('utf8'), /body=desktopBookmarkBody\(\)/);
    for (const [rel, original] of originals) {
      assert.deepEqual(fs.readFileSync(path.join(fixture, rel)), original, rel + ' changed');
    }
    if (!baseline) baseline = generated;
    else for (const rel of outputs) assert.deepEqual(generated.get(rel), baseline.get(rel), rel + ' differs with ' + endings);
    // Rebuilding unchanged assets must not touch their modification times.
    const file = path.join(fixture, 'desktop/frontend/index.html');
    const before = fs.statSync(file).mtimeMs;
    execFileSync(process.execPath, [path.join(fixture, 'desktop/prepare.cjs')]);
    assert.equal(fs.statSync(file).mtimeMs, before);
    console.log('PASS: ' + endings + ' checkout, identical generated assets and unchanged inputs');
  }
} finally {
  fs.rmSync(temp, {recursive: true, force: true});
}
