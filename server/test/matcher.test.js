import test from 'node:test';
import assert from 'node:assert/strict';
import { findSkills, matchResume } from '../src/matcher.js';

test('does not confuse Java with JavaScript', () => {
  assert.deepEqual(findSkills('JavaScript developer'), ['JavaScript']);
});

test('recognises aliases and punctuation', () => {
  assert.deepEqual(findSkills('Node.js, ReactJS, C++ and Postgres.'), ['C++', 'SQL', 'React', 'Node.js']);
});

test('scores matched and missing skills', () => {
  const m = matchResume('Python and SQL', 'Need Python, SQL, Docker and AWS');
  assert.equal(m.score, 50);
  assert.deepEqual(m.missing, ['Docker', 'AWS']);
});

test('gives no score when the job lists no known skill', () => {
  assert.equal(matchResume('Python', 'We want a nice person').score, null);
});

test('ignores everyday meanings of rest, express and excel', () => {
  assert.deepEqual(findSkills('You will express ideas, excel at teamwork and do the rest'), ['Teamwork']);
  assert.deepEqual(findSkills('Express, REST and Excel'), ['Express', 'REST APIs', 'Excel']);
});
