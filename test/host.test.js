import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as plugin from '../src/index.js';
import { mkdir, mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';

const hostModules = process.env.DSH_HOST_MODULE_DIR;
const load = name => import(pathToFileURL(join(hostModules, '@deepseek-ai', name, 'lib/index.js')).href);

test('published DSH reads localized display metadata and icon', { skip: !hostModules }, async () => {
  const { readPluginMeta } = await load('dsh-app-boot');
  const meta = readPluginMeta('dsh-image-editor', new URL('../package.json', import.meta.url).href);
  assert.equal(meta.error, undefined);
  assert.equal(meta.title.zh, '神火图层编辑器');
  assert.equal(meta.title.en, 'Image Editor');
  assert(meta.description.zh.includes('默认浏览器'));
  assert(meta.description.en.includes('default browser'));
  assert(meta.icon);
});

test('published DSH accepts the package without a compatibility exemption', { skip: !hostModules }, async () => {
  const { evaluatePluginCompatibility } = await load('dsh-app-boot');
  const { default: manifest } = await import('../package.json', { with: { type: 'json' } });
  assert.equal(evaluatePluginCompatibility(manifest), undefined);
  for (const version of ['0.2.1-rc.5', '0.3.0-rc.4', '0.4.0-rc.1', '0.4.0-rc.2', '0.4.0', '0.4.1-alpha.1']) {
    assert.equal(evaluatePluginCompatibility(manifest, {}, version), undefined, version);
  }
  for (const version of ['0.3.0-rc.3', '0.4.0-alpha.1', '0.5.0-alpha.1', '0.5.0']) {
    assert.equal(evaluatePluginCompatibility(manifest, {}, version)?.exempted, false, version);
  }
});

// Newer Cordis hosts prefer use(), older hosts expose plugin().
const mount = (ctx, entry) => (ctx.use ?? ctx.plugin).call(ctx, entry);

async function loadServices(ctx, native = true) {
  const prompt = (await load('dsh-system-prompt')).default;
  if (prompt.inject?.includes('sessionProjections')) {
    await mount(ctx, (await load('dsh-session-data-persisted')).default).await();
    await mount(ctx, (await load('dsh-session-projection')).default).await();
  }
  await mount(ctx, prompt).await();
  await mount(ctx, (await load('dsh-tools')).default).await();
  if (native && ctx.tools.setRoot) await mount(ctx, await load('dsh-tool-registry-native')).await();
  await mount(ctx, (await load('dsh-skill')).default).await();
}

test('DSH loads the Skill, dispatches status and removes the tools on disposal', { skip: !hostModules }, async () => {
  const { Context } = await load('cordis');
  const ctx = new Context();
  const directory = await mkdtemp(join(tmpdir(), 'dsh-real-host-'));
  try {
    await loadServices(ctx);
    const session = { header: { cwd: directory } };
    const agent = { session };
    const signal = new AbortController().signal;
    ctx.provide('workingDirectory', {
      async ensure(owner, control) {
        assert.equal(owner, agent);
        assert.equal(control, signal);
        throw new Error('Workspace access denied');
      },
    });
    const scope = mount(ctx, { ...plugin, apply: c => plugin.apply(c, { dataDir: directory }) });
    await scope.await();
    const names = () => (ctx.tools.getAll?.() ?? ctx.tools.schemas()).map(tool => tool.name);
    assert(names().includes('shenhuo_editor_connect'));
    assert(names().includes('shenhuo_editor_download_psd'));
    assert((await ctx.skills.list({})).some(s => s.name === 'shenhuo-image-editor'));
    for (const fileTool of ['shenhuo_editor_upload_file', 'shenhuo_editor_download_psd']) {
      const tool = ctx.tools.get(fileTool);
      await assert.rejects(tool.execute({}, { agent, signal }), /Workspace access denied/);
    }
    // DSH 0.3+ dispatches a batch of wire calls. 0.2 dispatches one parsed call.
    const name = 'shenhuo_editor_status';
    const result = ctx.tools.setRoot
      ? (await ctx.tools.execute({ calls: [{ type: 'tool_call', id: 'status', name, arguments: '{}' }], signal })).results[0].result
      : await ctx.tools.execute({ callId: 'status', name, arguments: {}, signal });
    assert.equal(result.value.status, 'not_connected');
    await scope.dispose();
    assert(!names().includes('shenhuo_editor_connect'));
    assert(!(await ctx.skills.list({})).some(s => s.name === 'shenhuo-image-editor'));
  } finally {
    await ctx.fiber.dispose();
    await rm(directory, { recursive: true, force: true });
  }
});

test('DSH program mode exposes the Skill tools through the SDK and dispatches status', { skip: !hostModules }, async t => {
  const { Context } = await load('cordis');
  const ctx = new Context();
  const directory = await mkdtemp(join(tmpdir(), 'dsh-ptc-'));
  try {
    await loadServices(ctx, false);
    if (!ctx.tools.setRoot) return t.skip('DSH 0.2 has no program tool registry');
    const { PtcToolRegistry } = await load('dsh-tool-registry-ptc');
    // Use the host registry and nested call pipeline. Stand in only for the code evaluator.
    const runtime = {
      language: 'typescript', programFormat: 'function-body',
      resolve: request => ({ ...request, timeoutMs: null }),
      async run({ bindings }) {
        const status = await bindings[0].functions.shenhuo_editor_status({});
        return { output: [{ type: 'text', text: status.value.status }] };
      },
    };
    const root = new PtcToolRegistry(ctx, { name: 'run_code', runtime });
    root.mountRoot();
    const scope = mount(ctx, { ...plugin, apply: c => plugin.apply(c, { dataDir: directory }) });
    await scope.await();
    assert.deepEqual(ctx.tools.getAll().map(tool => tool.name), ['run_code']);
    assert(root.renderSdk({}).includes('shenhuo_editor_status'));
    const args = { code: 'inspect(await tools.shenhuo_editor_status({}))', description: 'Check Shenhuo status' };
    const { results } = await ctx.tools.execute({
      calls: [{ type: 'tool_call', id: 'status', name: 'run_code', arguments: JSON.stringify(args) }],
      signal: new AbortController().signal,
    });
    assert.deepEqual(results[0].result.value?.logs, ['not_connected'], JSON.stringify(results[0].result));
    await scope.dispose();
    assert(!root.bindings().some(tool => tool.name === 'shenhuo_editor_status'));
  } finally {
    await ctx.fiber.dispose();
    await rm(directory, { recursive: true, force: true });
  }
});

test('DSH 0.3+ tracks local and remote workspace changes in a live session', { skip: !hostModules }, async t => {
  const { Context } = await load('cordis');
  const ctx = new Context();
  const directory = await mkdtemp(join(tmpdir(), 'dsh-workspace-'));
  try {
    const prompt = (await load('dsh-system-prompt')).default;
    if (!prompt.inject?.includes('sessionProjections')) return t.skip('DSH 0.2 uses the older session format');
    for (const name of ['session-data-persisted', 'session-projection', 'fs-local', 'working-directory']) {
      await mount(ctx, (await load('dsh-' + name)).default).await();
    }
    const original = await realpath(directory);
    const current = join(original, 'current');
    await mkdir(current);
    const session = await ctx.sessionData.create('workspace-test', { cwd: original });
    try {
      const exec = { agent: { ctx, session }, signal: new AbortController().signal };
      const resolve = () => plugin.resolveCwd(exec, ctx.get('workingDirectory'));
      assert.equal(await resolve(), original);
      session.append([{ type: 'workspace-root/change', seq: 0, timestamp: Date.now(), data: { cwd: current } }]);
      assert.equal(await resolve(), current);
      session.append([{ type: 'workspace-root/change', seq: 1, timestamp: Date.now(),
        data: { cwd: current, host: { id: 'ssh', cwd: '/remote' } } }]);
      await assert.rejects(resolve(), /remote/i);
    } finally { await session.close(); }
  } finally {
    await ctx.fiber.dispose();
    await rm(directory, { recursive: true, force: true });
  }
});
