import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { resolveCwd } from '../src/index.js';

test('use the active DSH workspace after a session moves, preserving cancellation', async () => {
  const agent = { cwd: resolve('stale'), session: { header: { cwd: resolve('original') } } };
  const signal = new AbortController().signal;
  const service = {
    host(session) { assert.equal(session, agent.session); },
    async ensure(owner, control) {
      assert.equal(owner, agent);
      assert.equal(control, signal);
      return resolve('active');
    },
  };
  assert.equal(await resolveCwd({ agent, signal }, service), resolve('active'));
  assert.equal(await resolveCwd({ agent: { session: agent.session } }), resolve('original'));
});

test('remote, failed or invalid workspace selection must never use a stale local path', async () => {
  const exec = { agent: { session: { header: { cwd: resolve('old') } } } };
  const remote = { host: () => ({ id: 'ssh', cwd: '/remote' }), ensure: () => '/local' };
  await assert.rejects(resolveCwd(exec, remote), /remote/i);
  await assert.rejects(resolveCwd({ ...exec, host: { id: 'ssh' } }), /remote/i);
  await assert.rejects(resolveCwd(exec, { ensure: async () => { throw new Error('access denied'); } }), /access denied/);
  await assert.rejects(resolveCwd(exec, { ensure: () => 'relative' }), /workspace/);
  await assert.rejects(resolveCwd({}, { ensure: () => '/unrelated' }), /workspace/);
});
