import { execFileSync } from 'child_process';
import * as path from 'path';
import { describe, expect, it } from 'vitest';

import { agyProvider, formatAgyToolStatus } from '../src/providers/hook/agy/agy.js';
import { AGY_SESSION_ENV_VAR } from '../src/providers/hook/agy/constants.js';

describe('agyProvider', () => {
  it('builds agy launch command with PIXEL_AGENTS_SESSION_ID', () => {
    const cmd = agyProvider.buildLaunchCommand!('sid-123', 'C:\\my-project');
    expect(cmd.command).toBe('agy');
    expect(cmd.args).toEqual([]);
    expect(cmd.env?.[AGY_SESSION_ENV_VAR]).toBe('sid-123');

    const bypass = agyProvider.buildLaunchCommand!('sid-123', 'C:\\my-project', {
      bypassPermissions: true,
    });
    expect(bypass.args).toContain('--dangerously-skip-permissions');
  });

  it('prefers terminal session_id over agy conversationId', () => {
    const result = agyProvider.normalizeHookEvent({
      hookEventName: 'Stop',
      session_id: 'sid-123',
      conversationId: 'conv-999',
    });
    expect(result?.sessionId).toBe('sid-123');
  });

  it('formats agy tools and classifies reading vs writing', () => {
    expect(formatAgyToolStatus('read_file', { Path: 'C:\\a\\hola.txt' })).toBe('Reading hola.txt');
    expect(formatAgyToolStatus('write_file', { Path: 'C:\\a\\app.ts' })).toBe('Writing app.ts');
    expect(formatAgyToolStatus('edit_file', { Path: 'C:\\a\\app.ts' })).toBe('Editing app.ts');
    expect(formatAgyToolStatus('run_command', { CommandLine: 'npm test' })).toBe(
      'Running: npm test',
    );
    expect(formatAgyToolStatus('ask_question', {})).toBe('Waiting for your answer');

    expect(agyProvider.readingTools.has('read_file')).toBe(true);
    expect(agyProvider.readingTools.has('write_file')).toBe(false);
  });

  it('agy-hook.js replies allow on PreToolUse and {} on Stop', () => {
    const script = path.resolve(__dirname, '../../dist/hooks/agy-hook.js');

    const preOut = execFileSync(process.execPath, [script], {
      input: JSON.stringify({ hookEventName: 'PreToolUse', conversationId: 'c1' }),
      encoding: 'utf-8',
    });
    expect(JSON.parse(preOut)).toEqual({ decision: 'allow' });

    const stopOut = execFileSync(process.execPath, [script], {
      input: JSON.stringify({ hookEventName: 'Stop', conversationId: 'c1' }),
      encoding: 'utf-8',
    });
    expect(JSON.parse(stopOut)).toEqual({});
  });
});
