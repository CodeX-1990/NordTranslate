'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
    splitTranslationText,
    normalizeModelName,
    cleanTranslationText,
    introducedNumericFacts
} = require('../server');

test('normalizes Gemini model resource names', () => {
    assert.equal(normalizeModelName('models/gemini-3.5-flash-lite'), 'gemini-3.5-flash-lite');
    assert.equal(normalizeModelName('gemini-3.5-flash-lite'), 'gemini-3.5-flash-lite');
});

test('does not split text below the chunk limit', () => {
    assert.deepEqual(splitTranslationText('Short text'), ['Short text']);
});

test('splits oversized text into bounded chunks', () => {
    const text = ('A complete sentence. ').repeat(1200);
    const chunks = splitTranslationText(text);
    assert.ok(chunks.length > 1);
    assert.ok(chunks.every(chunk => chunk.length <= 12000));
    assert.equal(chunks.join('').replace(/\s+/g, ''),
        text.replace(/\s+/g, ''));
});

test('removes duplicate lines and document wrappers from translation output', () => {
    assert.equal(
        cleanTranslationText('<document>\nFörsta raden.\nFörsta raden.\nAndra raden.\n</document>'),
        'Första raden.\nAndra raden.'
    );
});

