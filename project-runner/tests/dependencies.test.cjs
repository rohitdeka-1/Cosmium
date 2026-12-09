const { test } = require('node:test');
const assert = require('node:assert/strict');
const { checkDependencies, matchesNodeVersion } = require('../dependencies.cjs');

const nodeProject = dependencies => [{ path: 'package.json', content: JSON.stringify({ dependencies }) }];
const pythonProject = content => [{ path: 'requirements.txt', content }];

test('allows preinstalled packages only when the requested version matches', () => {
  assert.doesNotThrow(() => checkDependencies(nodeProject({ express: '^5.0.0', bullmq: '6.7.12' })));
  assert.throws(() => checkDependencies(nodeProject({ express: '^4.18.2' })), /runner has 5\.3\.0/);
  assert.throws(() => checkDependencies(nodeProject({ unknown: '1.0.0' })), /not available/);
  assert.throws(() => checkDependencies(nodeProject({ express: 'https://example.com/package.tgz' })), /unsupported version/);
  assert.throws(() => checkDependencies([{ path: 'package.json', content: '{' }]), /valid JSON/);
  assert.equal(matchesNodeVersion('0.2.4', '^0.2.3'), true);
  assert.equal(matchesNodeVersion('0.3.0', '^0.2.3'), false);
  assert.equal(matchesNodeVersion('1.3.0', '~1.2.0'), false);
});

test('checks Python requirements without executing or downloading them', () => {
  assert.doesNotThrow(() => checkDependencies(pythonProject('# API\nFlask==3.1.2\nredis\n')));
  assert.throws(() => checkDependencies(pythonProject('Flask==2.0.0')), /runner has 3\.1\.2/);
  assert.throws(() => checkDependencies(pythonProject('unknown==1.0.0')), /not available/);
  assert.throws(() => checkDependencies([{ path: 'api/requirements.txt', content: 'unknown==1.0.0' }]), /not available/);
  assert.throws(() => checkDependencies([{ path: 'server/package.json', content: JSON.stringify({ dependencies: { unknown: '1.0.0' } }) }]), /not available/);
  assert.throws(() => checkDependencies(pythonProject('-r https://example.com/deps.txt')), /not supported/);
  assert.throws(() => checkDependencies(pythonProject('requests>=2.0.0')), /exact versions/);
});
