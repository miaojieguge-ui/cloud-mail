const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { test } = require('node:test');
const assert = require('node:assert/strict');

const css = readFileSync(resolve(__dirname, '../src/styles/theme.css'), 'utf8');

function tokenBlock(selector) {
  const start = css.indexOf(selector + ' {');
  assert.notEqual(start, -1, 'Missing token block: ' + selector);
  const body = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries([...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)]
    .map(match => [match[1], match[2].trim()]));
}

const light = tokenBlock('html:root');
const dark = { ...light, ...tokenBlock('html:root.dark') };

function tokenValue(tokens, key) {
  assert.ok(tokens[key], 'Missing token: ' + key);
  return tokens[key].replace(/var\((--[\w-]+)\)/g, (_, name) => tokenValue(tokens, name));
}

function luminance(hex) {
  assert.match(hex, /^#[\da-f]{6}$/i);
  const channels = hex.match(/[\da-f]{2}/gi).map(channel => parseInt(channel, 16) / 255);
  return channels.map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
}

function contrast(a, b) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

test('all design-token references resolve in both themes', () => {
  const names = new Set([...css.matchAll(/var\((--cm-[\w-]+)/g)].map(match => match[1]));
  for (const tokens of [light, dark]) {
    for (const name of names) assert.ok(tokenValue(tokens, name));
  }
});

for (const [theme, tokens] of [['light', light], ['dark', dark]]) {
  test(theme + ' key text and buttons have at least 4.5:1 contrast', () => {
    const pairs = [
      ['--cm-text', '--cm-canvas'],
      ['--cm-text', '--cm-selected'],
      ['--cm-text-muted', '--cm-surface'],
      ['--cm-text-subtle', '--cm-canvas'],
      ['--el-text-color-placeholder', '--cm-surface'],
      ['--cm-on-brand', '--cm-brand'],
      ['--cm-on-brand', '--cm-brand-hover'],
      ['--cm-on-brand', '--cm-brand-active'],
    ];
    for (const [fg, bg] of pairs) {
      assert.ok(contrast(tokenValue(tokens, fg), tokenValue(tokens, bg)) >= 4.5,
        theme + ': ' + fg + ' on ' + bg + ' fails contrast');
    }
  });
}

test('theme defines responsive and reduced-motion foundations', () => {
  assert.match(css, /@media\s*\(max-width:\s*767px\)/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(css, /:focus-visible/);
});
