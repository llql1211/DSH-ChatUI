/**
 * Host half of the chat-ui plugin.
 *
 * Two jobs, both of which the browser cannot do reliably:
 *
 * 1. Make the chat workspace real before anything tries to adopt it. The client
 *    half identifies that workspace by its directory basename, so as long as
 *    this half guarantees `<harness home>/chat-ui` exists and is registered,
 *    the browser never has to guess a path or ask the operator to pick one.
 *
 * 2. Keep a chat session on DSH's own `chat` preset. A session that lives in the
 *    chat workspace may not be recomposed on another preset, and only the Host
 *    can promise that: the client half hides the new-chat row's 「Agent 模式」
 *    chip and the client-side navigation refusals cover the project chip, but a
 *    preset switch is also reachable from surfaces this plugin does not own —
 *    the settings section's "make default" writes the new default through to
 *    the current blank session — and the preset decides which tools the model
 *    holds at all. `chat` is a normal, pickable shipped preset, so work
 *    sessions are deliberately left free to use it; the rule is scoped to the
 *    chat workspace's directory, not to the preset id.
 *
 * No agent preset is declared here: the `chat` preset ships with DSH.
 *
 * The harness home is read from `DSH_HOME` with the same default the rest of the
 * deployment uses. Every job is best-effort: a failure costs a warning and
 * nothing else, because the client half already handles a missing preset (it
 * falls back to the deployment default) and a missing workspace (it falls back
 * to the directory picker). The second job is silent when the services it needs
 * are absent, and simply does not lock anything.
 */

import { mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

/** The durable workspace registry this row registers the chat directory in. */
export const inject = ['workspaceRegistry'];

/** The directory name the client half matches a workspace by. */
export const CHAT_DIRECTORY = 'chat-ui';

/** The shipped preset a chat session runs on. */
export const CHAT_PRESET = 'chat';

/**
 * What a blocked preset switch says. The client half already reads this field
 * class back out as the reason under DSH's own 「无法切换」 toast, so the wording
 * is the operator-facing message, not a log line.
 */
const LOCKED_PRESET_REASON =
  `聊天固定使用 ${CHAT_PRESET} 预设；要获得完整能力，请点侧边栏的「开始工作」。`;

/** The harness home `DSH_HOME` names, or the deployment's own default. */
function harnessHome() {
  return typeof process.env.DSH_HOME === 'string' && process.env.DSH_HOME !== ''
    ? process.env.DSH_HOME
    : join(homedir(), '.dsh');
}

/**
 * Create the chat-ui directory and register it as a workspace.
 * @param ctx - the Host context this row was mounted with.
 * @param home - the harness home.
 */
async function registerChatWorkspace(ctx, home) {
  const directory = join(home, CHAT_DIRECTORY);

  try {
    mkdirSync(directory, { recursive: true });
  } catch (reason) {
    ctx.logger?.warn?.(`[chat-ui] creating ${directory} failed: ${String(reason)}`);
    return;
  }

  try {
    if ((await ctx.workspaceRegistry.resolveByPath(directory)) !== undefined) return;
    const workspace = await ctx.workspaceRegistry.create(directory, '聊天');
    ctx.logger?.info?.(`[chat-ui] chat workspace ready at ${workspace.path}`);
  } catch (reason) {
    ctx.logger?.warn?.(`[chat-ui] registering ${directory} as a workspace failed: ${String(reason)}`);
  }
}

/**
 * The project directory a session was created in, when the Host knows it.
 * @param agent - the agent handle the gateway resolved for a preset switch.
 * @returns the absolute `cwd`, or undefined for anything unexpected.
 */
function sessionDirectory(agent) {
  try {
    const cwd = agent?.session?.header?.cwd;
    return typeof cwd === 'string' ? cwd : undefined;
  } catch (reason) {
    return undefined;
  }
}

/**
 * Refuse to move a chat session onto another agent preset.
 *
 * The patch sits on the service PROTOTYPE, where the shipped method is: the
 * gateway resolves a fresh traceable proxy of the one `agentPresets` instance
 * per invocation and reads the method off the prototype at call time, so one
 * patch covers every caller — the new-chat chip, the settings section, and any
 * surface added later. The disposer puts the original back when this row
 * unloads.
 *
 * @param ctx - the Host context this row was mounted with.
 * @param home - the harness home.
 */
function lockChatPreset(ctx, home) {
  const workspaceDirectory = join(home, CHAT_DIRECTORY);

  ctx.inject(['agentPresets'], (presetCtx) => {
    presetCtx.effect(() => {
      const proto = Object.getPrototypeOf(presetCtx.agentPresets);
      const original = proto === null ? undefined : proto.select;
      if (typeof original !== 'function') return undefined;

      proto.select = function select(agent, agentPreset) {
        if (agentPreset !== CHAT_PRESET && sessionDirectory(agent) === workspaceDirectory) {
          throw new Error(LOCKED_PRESET_REASON);
        }
        return original.call(this, agent, agentPreset);
      };

      return () => {
        proto.select = original;
      };
    }, 'chat-ui: chat preset lock');
  });
}

/**
 * Prepare everything a chat needs before the client half asks for it.
 * @param ctx - the Host context this row was mounted with.
 */
export async function apply(ctx) {
  const home = harnessHome();
  lockChatPreset(ctx, home);
  await registerChatWorkspace(ctx, home);
}
