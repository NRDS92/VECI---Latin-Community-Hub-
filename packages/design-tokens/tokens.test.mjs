import assert from 'node:assert/strict';
import test from 'node:test';
import { renderAdapters, resolveTokens, source, version } from './build.mjs';

function luminance(color) {
  const channels = color.slice(1).match(/../g).map(channel => parseInt(channel, 16) / 255);
  const [r, g, b] = channels.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(foreground, background) {
  const [low, high] = [luminance(foreground), luminance(background)].sort((a, b) => a - b);
  return (high + 0.05) / (low + 0.05);
}

test('invalid theme coverage, color references and component aliases are rejected', () => {
  for (const mutate of [
    data => delete data.theme.dark.focus,
    data => { data.theme.light.focus = '@missing'; },
    data => { data.component.button.focus = 'color.absent'; },
  ]) {
    const data = structuredClone(source);
    mutate(data);
    assert.throws(() => resolveTokens(data));
  }
});

test('V2.1 shape keeps Badge and FilterChip independent and excludes reserved actions', () => {
  const { themes } = resolveTokens();
  const { button, badge, filterChip } = themes.light.component;
  assert.equal(badge.radius, 4);
  assert.equal(filterChip.radius, themes.light.radius.full);
  assert.deepEqual(Object.keys(button).sort(), ['disabled', 'focus', 'ghost', 'primary', 'radius', 'secondary']);
});

for (const [mode, theme] of Object.entries(resolveTokens().themes)) {
  test(mode + ' semantic and component contrast', () => {
    const { color, component } = theme;
    const backgrounds = [color.canvas, color.surface, color.overlay];
    const groups = {};
    function check(group, fg, bg, minimum) {
      const ratio = contrast(fg, bg);
      assert.ok(ratio >= minimum, group + ' ' + fg + '/' + bg + ': ' + ratio.toFixed(3));
      groups[group] = Math.min(groups[group] ?? Infinity, ratio);
    }
    for (const background of backgrounds) {
      for (const key of ['text', 'muted', 'success', 'error', 'warning', 'information']) {
        check('text/feedback', color[key], background, 4.5);
      }
      for (const key of ['focus', 'interactiveBorder', 'divider']) {
        check('focus/boundary', color[key], background, 3);
      }
      check('ghost', component.button.ghost.text, background, 4.5);
      for (const state of ['fill', 'hover', 'pressed']) {
        check('primary boundary', component.button.primary[state], background, 3);
      }
    }
    for (const variant of ['primary', 'secondary', 'ghost']) {
      const action = component.button[variant];
      for (const state of ['fill', 'hover', 'pressed']) {
        if (action[state] === 'transparent') continue;
        check(variant, action.text, action[state], 4.5);
        if (action.border) check('secondary border', action.border, action[state], 3);
      }
    }
    for (const text of Object.values(component.badge.text)) check('badge', text, component.badge.fill, 4.5);
    check('avatar', component.avatar.text, component.avatar.fill, 4.5);
    check('disabled label', component.button.disabled.text, component.button.disabled.fill, 4.5);
    console.log(mode + ' minimum ratios: ' + Object.entries(groups)
      .map(([group, ratio]) => group + '=' + ratio.toFixed(2)).join(', '));
  });
}

test('native adapter and CSS are deterministic and share the resolved palette', async () => {
  const files = renderAdapters();
  assert.deepEqual(files, renderAdapters());
  const native = await import('data:text/javascript,' + encodeURIComponent(files['native.mjs']));
  assert.equal(native.tokenVersion, version);
  assert.deepEqual(native.themes, resolveTokens().themes);
  assert.equal(native.getTheme(null), native.themes.light);
  assert.equal(native.getTheme('dark'), native.themes.dark);
  for (const mode of ['light', 'dark']) {
    assert.ok(files['web.css'].includes('--veci-color-canvas: ' + native.themes[mode].color.canvas));
  }
  assert.ok(files['web.css'].includes('--veci-component-badge-radius: 4px'));
  assert.ok(files['native.d.mts'].includes('export type ThemeMode'));
});
