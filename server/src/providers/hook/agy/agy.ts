import * as os from 'os';
import * as path from 'path';

import type { AgentEvent, HookProvider } from '../../../../../core/src/provider.js';
import {
  BASH_COMMAND_DISPLAY_MAX_LENGTH,
  TASK_DESCRIPTION_DISPLAY_MAX_LENGTH,
} from '../../../constants.js';
import { areAgyHooksInstalled, installAgyHooks, uninstallAgyHooks } from './agyHookInstaller.js';
import {
  AGY_DEFAULT_CONTEXT_WINDOW,
  AGY_HOOK_EVENTS,
  AGY_PERMISSION_EXEMPT_TOOLS,
  AGY_READING_TOOLS,
  AGY_SESSION_ENV_VAR,
  AGY_SUBAGENT_TOOLS,
  AGY_TERMINAL_NAME_PREFIX,
} from './constants.js';

/** Convierte el nombre y argumentos reales de una herramienta de `agy` en texto legible. */
export function formatAgyToolStatus(toolName: string, input?: unknown): string {
  const inp = (input ?? {}) as Record<string, unknown>;
  const filePath = inp.Path ?? inp.AbsolutePath ?? inp.TargetFile ?? inp.file_path ?? inp.path;
  const base = typeof filePath === 'string' ? path.basename(filePath) : '';

  switch (toolName) {
    case 'read_file':
    case 'view_file':
    case 'view_file_outline':
    case 'view_code_item':
      return base ? `Reading ${base}` : 'Reading file';
    case 'write_file':
    case 'write_to_file':
      return base ? `Writing ${base}` : 'Writing file';
    case 'edit_file':
    case 'replace_file_content':
    case 'multi_replace_file_content':
      return base ? `Editing ${base}` : 'Editing file';
    case 'run_command': {
      const cmd =
        (typeof inp.CommandLine === 'string' && inp.CommandLine) ||
        (typeof inp.command === 'string' && inp.command) ||
        '';
      if (!cmd) return 'Running command';
      return `Running: ${
        cmd.length > BASH_COMMAND_DISPLAY_MAX_LENGTH
          ? cmd.slice(0, BASH_COMMAND_DISPLAY_MAX_LENGTH) + '\u2026'
          : cmd
      }`;
    }
    case 'grep_search':
      return 'Searching code';
    case 'find_by_name':
    case 'list_dir':
      return 'Searching files';
    case 'search_web':
      return 'Searching the web';
    case 'read_url_content':
      return 'Fetching web content';
    case 'ask_question':
      return 'Waiting for your answer';
    case 'invoke_subagent': {
      const role = typeof inp.Role === 'string' ? inp.Role : '';
      return role
        ? `Subtask: ${
            role.length > TASK_DESCRIPTION_DISPLAY_MAX_LENGTH
              ? role.slice(0, TASK_DESCRIPTION_DISPLAY_MAX_LENGTH) + '\u2026'
              : role
          }`
        : 'Running subtask';
    }
    default:
      return `Using ${toolName}`;
  }
}

/** Carpeta base donde `agy` guarda sus sesiones locales. */
function getSessionDirs(_workspacePath: string): string[] {
  return [path.join(os.homedir(), '.gemini', 'antigravity-cli', 'brain')];
}

/** Comando que se ejecuta en la terminal al presionar `+ Agent`. */
function buildLaunchCommand(
  sessionId: string,
  cwd: string,
  opts?: { bypassPermissions?: boolean; resume?: boolean },
): { command: string; args: string[]; env?: Record<string, string> } {
  const args: string[] = [];
  if (opts?.resume) {
    args.push('--resume', sessionId);
  }
  if (opts?.bypassPermissions) {
    args.push('--dangerously-skip-permissions');
  }
  return {
    command: 'agy',
    args,
    env: {
      PWD: cwd,
      [AGY_SESSION_ENV_VAR]: sessionId,
    },
  };
}

/** Traduce el JSON real enviado por los hooks de `agy` al formato común de Pixel Agents. */
function normalizeHookEvent(
  raw: Record<string, unknown>,
): { sessionId: string; event: AgentEvent } | null {
  const eventName =
    typeof raw.hookEventName === 'string'
      ? raw.hookEventName
      : typeof raw.hook_event_name === 'string'
        ? raw.hook_event_name
        : undefined;

  const sessionId =
    typeof raw.session_id === 'string'
      ? raw.session_id
      : typeof raw.conversationId === 'string'
        ? raw.conversationId
        : undefined;

  if (!eventName || !sessionId) return null;

  switch (eventName) {
    case 'SessionStart':
      return {
        sessionId,
        event: {
          kind: 'sessionStart',
          transcriptPath: typeof raw.transcriptPath === 'string' ? raw.transcriptPath : undefined,
          cwd: typeof raw.cwd === 'string' ? raw.cwd : undefined,
        },
      };

    case 'PreToolUse': {
      const toolCall =
        typeof raw.toolCall === 'object' && raw.toolCall !== null
          ? (raw.toolCall as Record<string, unknown>)
          : {};
      const toolName = typeof toolCall.name === 'string' ? toolCall.name : '';
      const toolInput =
        typeof toolCall.args === 'object' && toolCall.args !== null
          ? (toolCall.args as Record<string, unknown>)
          : {};
      const toolId =
        typeof toolCall.id === 'string' && toolCall.id ? toolCall.id : `hook-${Date.now()}`;

      return {
        sessionId,
        event: {
          kind: 'toolStart',
          toolId,
          toolName,
          input: toolInput,
        },
      };
    }

    case 'PostToolUse':
      return {
        sessionId,
        event: { kind: 'toolEnd', toolId: 'current' },
      };

    case 'Stop':
      return {
        sessionId,
        event: { kind: 'turnEnd', awaitingInput: false },
      };

    case 'PreInvocation':
    case 'PostInvocation':
    default:
      return null;
  }
}

async function installHooks(_serverUrl: string, _authToken: string): Promise<void> {
  await installAgyHooks();
}

async function uninstallHooks(): Promise<void> {
  await uninstallAgyHooks();
}

function areHooksInstalled(): Promise<boolean> {
  return Promise.resolve(areAgyHooksInstalled());
}

function consentDisclosure(): { headline: string; disclosure: string } {
  return {
    headline: 'One more thing: hooks!',
    disclosure: [
      `To bring your Antigravity agents to life in real time, Pixel Agents adds a "pixel-agents" entry for ${AGY_HOOK_EVENTS.length} Antigravity events in ~/.gemini/config/hooks.json. Your existing hooks are kept untouched.`,
      'Antigravity will send those events to the local Pixel Agents server on 127.0.0.1. Nothing leaves your machine.',
      'You can remove the hooks at any time from Settings → Instant Detection (Hooks).',
    ].join('\n\n'),
  };
}

export const agyProvider: HookProvider = {
  kind: 'hook',
  id: 'agy',
  displayName: 'Antigravity',
  protocolVersion: 1,

  normalizeHookEvent,

  installHooks,
  uninstallHooks,
  areHooksInstalled,
  consentDisclosure,

  formatToolStatus: formatAgyToolStatus,
  permissionExemptTools: AGY_PERMISSION_EXEMPT_TOOLS,
  subagentToolNames: AGY_SUBAGENT_TOOLS,
  readingTools: AGY_READING_TOOLS,
  terminalNamePrefix: AGY_TERMINAL_NAME_PREFIX,
  contextWindowForModel: () => AGY_DEFAULT_CONTEXT_WINDOW,

  getSessionDirs,
  buildLaunchCommand,
};
