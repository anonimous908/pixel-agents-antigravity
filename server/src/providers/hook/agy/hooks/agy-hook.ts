import * as fs from 'fs';

import { HOOK_API_PREFIX } from '../../../../constants.js';
import { liveServers, postToServer } from '../../claude/hooks/serverRegistry.js';
import { AGY_SESSION_ENV_VAR } from '../constants.js';

/** Tiempo máximo de espera al enviar un aviso al servidor local de Pixel Agents. */
const HOOK_POST_TIMEOUT_MS = 1500;

let debugLogPath = process.env['PIXEL_AGENTS_DEBUG_LOG'];
function hookDebug(line: string): void {
  if (!debugLogPath) return;
  try {
    fs.appendFileSync(debugLogPath, `${new Date().toISOString()} AGY_HOOK ${line}\n`);
  } catch {
    /* nunca romper el hook por un log */
  }
}

/** Respuesta que `agy` espera por stdout para continuar sin bloquearse. */
function buildAgyReply(eventName: string | undefined): string {
  if (eventName === 'PreToolUse') {
    return JSON.stringify({ decision: 'allow' });
  }
  return '{}';
}

let currentReply = '{}';
let exited = false;

/** Escribe la respuesta a `agy` y espera a que stdout se vacíe antes de salir. */
function writeReplyAndExit(reply: string): void {
  if (exited) return;
  exited = true;
  process.stdout.write(reply, () => process.exit(0));
}

async function main(): Promise<void> {
  let input = '';
  for await (const chunk of process.stdin) input += chunk;

  let data: Record<string, unknown>;
  try {
    data = JSON.parse(input) as Record<string, unknown>;
  } catch {
    hookDebug('exit reason=bad-stdin');
    writeReplyAndExit('{}');
    return;
  }

  const eventName =
    typeof data.hookEventName === 'string'
      ? data.hookEventName
      : typeof data.hook_event_name === 'string'
        ? data.hook_event_name
        : undefined;

  currentReply = buildAgyReply(eventName);

  // Priorizamos la etiqueta oculta de la terminal (+ Agent); si es externo, usamos conversationId.
  const envSessionId = process.env[AGY_SESSION_ENV_VAR];
  const conversationId = typeof data.conversationId === 'string' ? data.conversationId : undefined;
  const sessionId = envSessionId || conversationId;

  if (!eventName || !sessionId) {
    writeReplyAndExit(currentReply);
    return;
  }

  const label = `event=${eventName} sid=${sessionId.slice(0, 8)}`;
  const servers = liveServers(hookDebug, label);

  if (servers !== null) {
    if (!debugLogPath) {
      const withDebugLog = servers.find((s) => s.debugLog);
      if (withDebugLog?.debugLog) debugLogPath = withDebugLog.debugLog;
    }

    // Agregamos session_id y hook_event_name para compatibilidad directa con el servidor.
    const body = JSON.stringify({
      ...data,
      session_id: sessionId,
      hook_event_name: eventName,
    });

    await Promise.all(
      servers.map((server) =>
        postToServer(server, {
          path: `${HOOK_API_PREFIX}/agy`,
          body,
          label,
          debug: hookDebug,
          timeoutMs: HOOK_POST_TIMEOUT_MS,
        }),
      ),
    );
  }

  writeReplyAndExit(currentReply);
}

main().catch(() => {
  writeReplyAndExit(currentReply);
});
