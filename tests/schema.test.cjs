'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const schema = require('../theme.schema.json');
const { presets, roles, keys, cleanName, serialize, convert } = require('../palette.js');

// Contract checks for this project's specific keywords and actual serializer
// output. These tests do not implement a general JSON Schema validator.
const theme = schema.properties.theme;
const fields = theme.properties;
const color = schema.$defs.color;
const hex = new RegExp(color.pattern, 'u');
const namePattern = new RegExp(fields.name.pattern, 'u');

function checkClosedObject(spec, expectedKeys) {
  assert.equal(spec.type, 'object');
  assert.equal(spec.additionalProperties, false);
  assert.deepEqual([...spec.required].sort(), [...expectedKeys].sort());
  assert.deepEqual(Object.keys(spec.properties).sort(), [...expectedKeys].sort());
}

function validName(name) {
  if (typeof name !== 'string') return false;
  const length = Array.from(name).length;
  return length >= fields.name.minLength && length <= fields.name.maxLength && namePattern.test(name);
}

function validOpacity(value) {
  return Number.isInteger(value) && value >= fields.opacity.minimum && value <= fields.opacity.maximum;
}

function checkSerialized(input) {
  const text = serialize(input);
  const data = JSON.parse(text);
  assert.deepEqual(Object.keys(data).sort(), [...schema.required].sort());
  assert.equal(data.format, schema.properties.format.const);
  assert.deepEqual(Object.keys(data.theme).sort(), [...theme.required].sort());
  assert.ok(fields.id.enum.includes(data.theme.id));
  assert.ok(validName(data.theme.name));
  assert.ok(validOpacity(data.theme.opacity));
  for (const key of keys) {
    assert.equal(typeof data.theme[key], color.type);
    assert.match(data.theme[key], hex);
  }
  assert.deepEqual(convert(text), data.theme);
  return data.theme;
}

test('v1 declares two closed objects with every palette field required', () => {
  assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  checkClosedObject(schema, ['format', 'theme']);
  assert.equal(schema.properties.format.const, 'tintshell-v1');
  assert.equal(keys.length, 8);
  checkClosedObject(theme, ['id', 'name', 'opacity', ...keys]);
  assert.equal(fields.id.type, 'string');
  assert.equal(presets.length, 6);
  assert.deepEqual([...fields.id.enum].sort(), [...presets.map(p => p.id), 'custom'].sort());
  for (const key of keys) {
    assert.equal(fields[key].$ref, '#/$defs/color');
    assert.equal(fields[key].title, roles[key]);
  }
});

test('all six exported preset files have exactly the declared keys and values', () => {
  for (const preset of presets) assert.deepEqual(checkSerialized(preset), preset);
});

test('color constraints match six hexadecimal digits with a leading hash', () => {
  assert.equal(color.type, 'string');
  assert.equal(color.minLength, 7);
  assert.equal(color.maxLength, 7);
  for (const value of ['#ABCDEF', '#000000', '#ab12CD']) assert.match(value, hex);
  for (const value of ['#fff', '#zz1122', '#123456FF', 'abcdef', '#FF2233\n']) {
    assert.doesNotMatch(value, hex);
  }
});

test('names accept one to 28 Unicode code points after palette cleanup', () => {
  assert.equal(fields.name.type, 'string');
  assert.equal(fields.name.minLength, 1);
  assert.equal(fields.name.maxLength, 28);
  for (const value of ['夜', '海 🌊', '🌊'.repeat(28), '秋  山']) {
    assert.ok(validName(value));
    assert.equal(cleanName(value), value);
  }
  for (const value of ['', ' ', ' 春', '春 ', '\n', '春\u0000夜', '虹\u202e', '\ud800', '🌊'.repeat(29)]) {
    assert.ok(!validName(value));
  }
});

test('integer opacity endpoints are inclusive and custom exports are canonical', () => {
  assert.equal(fields.opacity.type, 'integer');
  assert.equal(fields.opacity.minimum, 40);
  assert.equal(fields.opacity.maximum, 100);
  for (const opacity of [39, 101, 40.5, '40', null]) assert.ok(!validOpacity(opacity));
  for (const opacity of [40, 100]) {
    const saved = checkSerialized({
      ...presets[0], name: '  🌿 春分  ', opacity, id: 'custom', accent: '#abcd00', extra: true,
    });
    assert.equal(saved.id, 'custom');
    assert.equal(saved.name, '🌿 春分');
    assert.equal(saved.opacity, opacity);
    assert.equal(saved.accent, '#ABCD00');
    assert.ok(!Object.hasOwn(saved, 'extra'));
  }
});
