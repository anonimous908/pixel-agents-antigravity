/**
 * Constantes del proveedor Antigravity (`agy`).
 * Mantiene todo lo específico de `agy` separado del código oficial de Pixel Agents.
 */

/** Nombre del script puente compilado que `agy` ejecuta en cada evento. */
export const AGY_HOOK_SCRIPT_NAME = 'agy-hook.js';

/** Nombre visible de la terminal al presionar `+ Agent` (ej. "Antigravity #1"). */
export const AGY_TERMINAL_NAME_PREFIX = 'Antigravity';

/** Variable de entorno oculta que enlaza una terminal `+ Agent` con su personaje. */
export const AGY_SESSION_ENV_VAR = 'PIXEL_AGENTS_SESSION_ID';

/** Clave única dentro de `~/.gemini/config/hooks.json` (no pisa otros hooks del usuario). */
export const AGY_HOOK_KEY = 'pixel-agents';

/** Eventos reales de `agy` que escuchamos para mover al personaje en tiempo real. */
export const AGY_HOOK_EVENTS = [
  'SessionStart',
  'PreInvocation',
  'PreToolUse',
  'PostToolUse',
  'Stop',
] as const;

/** Herramientas de `agy` que muestran la animación de "leyendo" (el resto muestra "tecleando"). */
export const AGY_READING_TOOLS: ReadonlySet<string> = new Set([
  'read_file',
  'view_file',
  'view_file_outline',
  'view_code_item',
  'grep_search',
  'find_by_name',
  'list_dir',
  'search_web',
  'read_url_content',
]);

/** Herramientas de `agy` que lanzan subagentes. */
export const AGY_SUBAGENT_TOOLS: ReadonlySet<string> = new Set(['invoke_subagent']);

/** Herramientas que no deben disparar la burbuja automática de permiso. */
export const AGY_PERMISSION_EXEMPT_TOOLS: ReadonlySet<string> = new Set([
  'ask_question',
  'invoke_subagent',
  'read_file',
  'view_file',
  'list_dir',
  'find_by_name',
  'grep_search',
]);

/** Ventana de contexto por defecto para modelos de Antigravity (1M tokens). */
export const AGY_DEFAULT_CONTEXT_WINDOW = 1_000_000;
