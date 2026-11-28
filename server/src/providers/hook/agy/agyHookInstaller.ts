/**
 * Instala y desinstala los avisos (hooks) de Pixel Agents en `~/.gemini/config/hooks.json`
 * usando una clave propia ("pixel-agents") para no tocar otros hooks del usuario.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { bundledScriptPath, copyBundledScript } from '../claude/bundledScripts.js';
import { AGY_HOOK_KEY, AGY_HOOK_SCRIPT_NAME } from './constants.js';

type HooksJson = Record<string, unknown>;

function getHooksFilePath(): string {
  return path.join(os.homedir(), '.gemini', 'config', 'hooks.json');
}

function readHooksFile(): HooksJson {
  const filePath = getHooksFilePath();
  if (!fs.existsSync(filePath)) return {};
  const raw = fs.readFileSync(filePath, 'utf-8').trim();
  if (!raw) return {};
  const parsed = JSON.parse(raw) as unknown;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('~/.gemini/config/hooks.json no es un objeto JSON válido');
  }
  return parsed as HooksJson;
}

function writeHooksFile(data: HooksJson): void {
  const filePath = getHooksFilePath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${filePath}.pixel-agents-tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2) + '\n', 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

function buildPixelAgentsHookSpec(): Record<string, unknown> {
  const scriptPath = bundledScriptPath(AGY_HOOK_SCRIPT_NAME);
  const handler = {
    type: 'command',
    command: `node "${scriptPath}"`,
    timeout: 5,
  };

  return {
    SessionStart: [handler],
    PreInvocation: [handler],
    PreToolUse: [
      {
        matcher: '*',
        hooks: [handler],
      },
    ],
    PostToolUse: [
      {
        matcher: '*',
        hooks: [handler],
      },
    ],
    Stop: [handler],
  };
}

/** Verifica si el bloque `pixel-agents` ya está registrado en `~/.gemini/config/hooks.json`. */
export function areAgyHooksInstalled(): boolean {
  try {
    const data = readHooksFile();
    return Object.prototype.hasOwnProperty.call(data, AGY_HOOK_KEY);
  } catch {
    return false;
  }
}

/** Agrega o actualiza el bloque `pixel-agents` en `~/.gemini/config/hooks.json`. */
export async function installAgyHooks(): Promise<void> {
  const data = readHooksFile();
  data[AGY_HOOK_KEY] = buildPixelAgentsHookSpec();
  writeHooksFile(data);
  console.log('[Pixel Agents] Antigravity hooks installed in ~/.gemini/config/hooks.json');
}

/** Elimina únicamente el bloque `pixel-agents` de `~/.gemini/config/hooks.json`. */
export async function uninstallAgyHooks(): Promise<void> {
  const filePath = getHooksFilePath();
  if (!fs.existsSync(filePath)) return;
  const data = readHooksFile();
  if (!Object.prototype.hasOwnProperty.call(data, AGY_HOOK_KEY)) return;
  delete data[AGY_HOOK_KEY];
  if (Object.keys(data).length === 0) {
    fs.unlinkSync(filePath);
  } else {
    writeHooksFile(data);
  }
  console.log('[Pixel Agents] Antigravity hooks removed from ~/.gemini/config/hooks.json');
}

/** Copia el script compilado `dist/hooks/agy-hook.js` a `~/.pixel-agents/hooks/`. */
export function copyAgyHookScript(extensionPath: string): boolean {
  return copyBundledScript(extensionPath, AGY_HOOK_SCRIPT_NAME);
}
