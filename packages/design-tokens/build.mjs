import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const readJson = name => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));
export const source = readJson('./tokens.json');
export const version = readJson('./package.json').version;
const hex = /^#[\da-f]{6}$/i;

function resolveTree(node, resolve) {
  if (typeof node === 'string') return resolve(node);
  return Object.fromEntries(Object.entries(node).map(([key, value]) => [key, resolveTree(value, resolve)]));
}

export function resolveTokens(data = source) {
  const { color, space, radius, typography, elevation } = data.primitive;
  const modes = ['light', 'dark'];
  if (Object.keys(data.theme).length !== modes.length || modes.some(mode => !data.theme[mode])) {
    throw new Error('Exactly two themes, light and dark, are required.');
  }
  if (Object.values(color).some(value => !hex.test(value))) throw new Error('Invalid brand color.');
  if (Object.keys(data.theme.light).sort().join() !== Object.keys(data.theme.dark).sort().join()) {
    throw new Error('Light and dark theme roles differ.');
  }
  const spacing = Object.fromEntries(space.map(value => [value, value]));
  if (space.some((value, index) => !Number.isInteger(value) || value <= (space[index - 1] ?? 0))) {
    throw new Error('Spacing must be a positive, strictly increasing integer scale.');
  }
  if (Object.values(radius).some(value => !Number.isInteger(value) || value <= 0)) {
    throw new Error('Invalid radius.');
  }
  for (const role of Object.values(typography)) {
    if (!role.family || !Number.isInteger(role.size) || role.size <= 0 ||
        !Number.isInteger(role.lineHeight) || role.lineHeight < role.size ||
        !Number.isInteger(role.weight) || role.weight < 100 || role.weight > 900) {
      throw new Error('Invalid typography role.');
    }
  }
  for (const role of Object.values(elevation)) {
    if (![role.offsetY, role.blur, role.opacity].every(Number.isFinite) ||
        role.blur < 0 || role.opacity < 0 || role.opacity > 1) throw new Error('Invalid elevation.');
  }
  const foundation = { space: spacing, radius, typography, elevation };
  const themes = Object.fromEntries(modes.map(mode => {
    const semantic = resolveTree(data.theme[mode], value => {
      const resolved = value.startsWith('@') ? color[value.slice(1)] : value;
      if (!hex.test(resolved)) throw new Error('Invalid semantic color: ' + value);
      return resolved;
    });
    const theme = { color: semantic, ...foundation };
    const component = resolveTree(data.component, value => {
      if (value === 'transparent') return value;
      const [group, key, extra] = value.split('.');
      if (extra || !['color', 'radius'].includes(group) || !Object.hasOwn(theme[group], key)) {
        throw new Error('Unknown component alias: ' + value);
      }
      return theme[group][key];
    });
    return [mode, { ...theme, component }];
  }));
  return { foundation, themes };
}

const kebab = key => key.replace(/[A-Z]/g, char => '-' + char.toLowerCase());
function variables(node, path = []) {
  return Object.entries(node).flatMap(([key, value]) => {
    const keys = [...path, kebab(key)];
    if (typeof value === 'object') return variables(value, keys);
    let cssValue = value;
    if (keys.at(-1) === 'family') cssValue = JSON.stringify(value);
    if (typeof value === 'number' && ['space', 'radius', 'size', 'line-height', 'offset-y', 'blur'].some(unit => keys.includes(unit))) {
      cssValue = keys[0] === 'typography' ? value / 16 + 'rem' : value + 'px';
    }
    return ['  --veci-' + keys.join('-') + ': ' + cssValue + ';'];
  }).join('\n');
}

export function renderAdapters(data = source) {
  const { foundation, themes } = resolveTokens(data);
  const vars = mode => variables({ color: themes[mode].color, component: themes[mode].component });
  const css = [
    '/* Generated from @veci/design-tokens ' + version + '. */',
    ':root {\n' + variables(foundation) + '\n}',
    '[data-veci-theme="light"], [data-veci-theme="system"] {\n  color-scheme: light;\n' + vars('light') + '\n}',
    '@media (prefers-color-scheme: dark) {\n  [data-veci-theme="system"] {\n    color-scheme: dark;\n' + vars('dark').replace(/^  /gm, '    ') + '\n  }\n}',
    '[data-veci-theme="dark"] {\n  color-scheme: dark;\n' + vars('dark') + '\n}',
  ].join('\n\n') + '\n';
  const json = JSON.stringify(themes, null, 2);
  return {
    'web.css': css,
    'native.mjs': 'export const tokenVersion = ' + JSON.stringify(version) + ';\nexport const themes = ' + json +
      ';\nexport function getTheme(mode) { return themes[mode === "dark" ? "dark" : "light"]; }\n',
    'native.d.mts': 'export declare const tokenVersion: ' + JSON.stringify(version) +
      ';\nexport declare const themes: ' + json + ';\nexport type ThemeMode = keyof typeof themes;\n' +
      'export type DesignTheme = (typeof themes)[ThemeMode];\n' +
      'export declare function getTheme(mode?: ThemeMode | null): DesignTheme;\n',
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  mkdirSync(new URL('./dist/', import.meta.url), { recursive: true });
  for (const [file, contents] of Object.entries(renderAdapters())) {
    writeFileSync(new URL('./dist/' + file, import.meta.url), contents);
  }
}
