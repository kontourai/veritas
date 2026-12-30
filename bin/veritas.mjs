#!/usr/bin/env node
import { statSync } from 'node:fs';
import { resolve } from 'node:path';
import packageManifest from '../package.json' with { type: 'json' };
import {
  runStandardsFeedbackDraftCli,
  runStandardsFeedbackObserveCli,
  runStandardsFeedbackMarkerCli,
  runStandardsFeedbackMarkerSuiteCli,
  runStandardsFeedbackRecommendCli,
  runStandardsFeedbackRecordCli,
  runStandardsFeedbackSummaryCli,
  runRecommendationCli,
  runReadinessCoverageCli,
  runInitCli,
  runReadinessCheckCli,
  runExplainCli,
  runBoundariesCheckCli,
  runAttestCli,
  runIntegrationsCli,
  runSetupRepoHooksCli,
  runClaudeCodePreToolUseCli,
  runClaudeCodeSessionEndCli,
  runCodexPreToolUseCli,
  runPrintPackageScriptsCli,
  runPrintCiSnippetCli,
  runPrintGitHookCli,
  runPrintRuntimeHookCli,
  runPrintStopHookCli,
  runPrintGovernanceBlockCli,
  runPrintCodexHookCli,
  runPrintClaudeCodePreToolUseHookCli,
  runApplyPackageScriptsCli,
  runApplyCiSnippetCli,
  runApplyGitHookCli,
  runApplyRuntimeHookCli,
  runApplyStopHookCli,
  runApplyCodexHookCli,
  runApplyClaudeCodePreToolUseHookCli,
  runApplyGovernanceBlocksCli,
  runClaimCli,
  runRepoConfigCheckCli,
} from '../src/index.mjs';

const MAIN_USAGE = `Usage:
  veritas plan [paths...] [--working-tree | --changed-from <ref> --changed-to <ref>] [--root <path>] [--json]
  veritas review --plan <path> --host-root <private-directory> --expires-at <ISO-date> [--root <path>] [--port <number>]
  veritas init [--root <path>] [--project-name <name>] [--evidence-check <cmd>] [--template <name>] [--force] [--no-agent-instructions] [--ignore-locally]
  veritas readiness [--check evidence|boundaries|coverage|config] [--root <path>] [--working-tree | --changed-from <ref> --changed-to <ref>] [--actor <id>] [--format feedback|json|trust-bundle] [--projection-output <path>]
  veritas explain <ruleId|workArea|filePath> [--file <path>] [--work-area <id>] [--json] [--root <path>]
  veritas attest bootstrap --actor <id> --approval-ref <ref> [--root <path>] [--non-interactive] [--valid-until-days <days>]
  veritas attest policy-change --actor <id> --approval-ref <ref> --message <text> [--root <path>] [--valid-until-days <days>]
  veritas attest recommendation <id> --accept|--reject --actor <id> [--approval-ref <ref>] [--message <text>] [--root <path>]
  veritas attest status|mcp [--root <path>]
  veritas mcp [--root <path>] [--allow-run] [--allow-record]
  veritas claim init|list|add|edit|remove|scaffold|validate [--root <path>]
  veritas setup repo-hooks [--root <path>] [--force]
  veritas apply governance-blocks|package-scripts|ci-snippet|git-hook|runtime-hook|stop-hook|codex-hook|claude-code-pre-tool-use-hook [--root <path>] [--force]
  veritas plugin list [--root <path>]
  veritas feedback draft --evidence <path> [--authority-settings <path>] [--output <path>] [--force]
  veritas feedback observe [--session-log <path>] [--tool auto|codex|claude-code|none] [--evidence <path>] [--output <path>]
  veritas feedback record (--evidence <path> | --draft <path>) [options]
  veritas feedback marker --scenario <path> --without-veritas-session-log <path> --with-veritas-session-log <path>
  veritas feedback marker-suite --suite <path>
  veritas feedback recommend [--root <path>] [--force] [--dry-run]
  veritas feedback summary [--root <path>]
  veritas recommendation list|show <id>|decide <id> [--accept|--reject] [--actor <id>] [--approval-ref <ref>] [--message <text>]
  veritas integrations codex|claude-code|cursor|copilot install|status|uninstall [--root <path>] [--force]
`;

const RUN_USAGE = `Usage:
  veritas readiness [--check evidence|boundaries|coverage|config] [--root <path>] [--working-tree | --changed-from <ref> --changed-to <ref>] [--actor <id>] [--format feedback|json|trust-bundle] [--projection-output <path>]
  veritas readiness --check evidence [--evidence-check-command <cmd> | --skip-evidence-check]
  veritas readiness --check boundaries --actor <id> [--diff <ref>] [--root <path>] [--repo-map <path>]

  Scope defaults to the working tree (staged, unstaged and untracked files).
  Committed changes are excluded. To qualify a branch, select both revision endpoints:
    veritas readiness --changed-from origin/main --changed-to HEAD
  An empty scope reports a warning: passing repository checks does not qualify committed changes.

  --evidence-check-command <cmd>  Runs in addition to the Repo Map's required checks and is itself
                                  required: a nonzero exit fails readiness. Takes exactly one non-empty
                                  command as the next argument (no --evidence-check-command=<cmd>);
                                  repeating it or combining it with --skip-evidence-check is an error.
`;

const FEEDBACK_USAGE = `Usage:
  veritas feedback draft --evidence <path> [--authority-settings <path>] [--output <path>] [--force]
  veritas feedback observe --session-log <path> [--evidence <path>] [--output <path>]
    [--reviewer-confidence <scale-entry|unknown>]
    [--time-to-green-minutes <number>]
    [--exception-count <number>]
    [--false-positive-rule <rule-id>]
    [--missed-issue <text>]
    [--note <text>]
  veritas feedback record --evidence <path> [--authority-settings <path>] [--output <path>] [--force]
  veritas feedback record --draft <path> [--authority-settings <path>] [--output <path>] [--force]
    --accepted-without-major-rewrite <true|false>
    --required-followup <true|false>
    --reviewer-confidence <scale-entry|unknown>
    --time-to-green-minutes <number>
    --exception-count <number>
    [--false-positive-rule <rule-id>]
    [--missed-issue <text>]
    [--note <text>]
  veritas feedback marker --scenario <path>
    --without-veritas-session-log <path>
    --with-veritas-session-log <path>
  veritas feedback marker-suite --suite <path>
  veritas feedback recommend [--root <path>] [--force] [--dry-run]
  veritas feedback summary [--root <path>]
`;

const PROPOSAL_USAGE = `Usage:
  veritas recommendation list [--root <path>] [--status proposed|accepted|rejected|all]
  veritas recommendation show <id> [--root <path>]
  veritas recommendation decide <id> --accept|--reject --actor <id> [--approval-ref <ref>] [--message <text>] [--root <path>]
`;

const ATTEST_USAGE = `Usage:
  veritas attest bootstrap --actor <id> --approval-ref <ref> [--root <path>] [--non-interactive] [--valid-until-days <days>]
  veritas attest policy-change --actor <id> --approval-ref <ref> --message <text> [--root <path>] [--valid-until-days <days>]
  veritas attest recommendation <id> --accept|--reject --actor <id> [--approval-ref <ref>] [--message <text>] [--root <path>]
  veritas attest status [--root <path>]
  veritas attest mcp [--root <path>] [--allow-record]
`;

const CLAIM_USAGE = `Usage:
  veritas claim init [--repo-name <name>] [--dry-run] [--force]
  veritas claim list
  veritas claim add --type <type> --facet <facet> --subject-type <type> --subject-id <id> --field <field> [--id <id>] [--impact low|medium|high|critical] [--policy-id <id>] [--metadata '{"key":"value"}']
  veritas claim edit --claim-id <id> [--type <type>] [--facet <facet>] [--subject-type <type>] [--subject-id <id>] [--field <field>] [--impact low|medium|high|critical] [--policy-id <id>] [--metadata '{"key":"value"}']
  veritas claim remove --claim-id <id>
  veritas claim scaffold --plugin <name>
  veritas claim validate
`;

const SETUP_USAGE = `Usage:
  veritas setup repo-hooks [--root <path>] [--force]
`;

// Every `print` and `apply` target the CLI reference documents. Each entry names the handler, the
// flags the target accepts (a value type or an enum of allowed values), and its usage line. The
// router rejects an unknown flag, a missing or disallowed value, and a positional argument before
// the handler runs, so a malformed `apply` never writes.
const VALUE = 'value';
const FLAG = 'flag';
// A value that must name an existing directory: a mistyped --root must not create a new tree.
const ROOT = 'root';
const PRINT_TARGETS = {
  'package-scripts': {
    run: runPrintPackageScriptsCli,
    flags: { '--root': ROOT, '--evidence-check': VALUE },
    usage: 'veritas print package-scripts [--root <path>] [--evidence-check <cmd>]',
  },
  'ci-snippet': {
    run: runPrintCiSnippetCli,
    flags: { '--root': ROOT, '--evidence-check': VALUE },
    usage: 'veritas print ci-snippet [--root <path>] [--evidence-check <cmd>]',
  },
  'git-hook': {
    run: runPrintGitHookCli,
    flags: { '--root': ROOT, '--hook': ['post-commit', 'pre-push'] },
    usage: 'veritas print git-hook [--root <path>] [--hook post-commit|pre-push]',
  },
  'runtime-hook': {
    run: runPrintRuntimeHookCli,
    flags: { '--root': ROOT },
    usage: 'veritas print runtime-hook [--root <path>]',
  },
  'stop-hook': {
    run: runPrintStopHookCli,
    flags: { '--root': ROOT, '--tool': ['generic', 'claude-code', 'cursor'] },
    usage: 'veritas print stop-hook [--root <path>] [--tool generic|claude-code|cursor]',
  },
  'governance-block': {
    run: runPrintGovernanceBlockCli,
    flags: {},
    usage: 'veritas print governance-block',
  },
  'codex-hook': {
    run: runPrintCodexHookCli,
    flags: { '--root': ROOT, '--target-hooks-file': VALUE, '--codex-home': VALUE },
    usage: 'veritas print codex-hook [--root <path>] [--target-hooks-file <path>] [--codex-home <path>]',
  },
  'claude-code-pre-tool-use-hook': {
    run: runPrintClaudeCodePreToolUseHookCli,
    flags: { '--root': ROOT },
    usage: 'veritas print claude-code-pre-tool-use-hook [--root <path>]',
  },
};
const APPLY_TARGETS = {
  'package-scripts': {
    run: runApplyPackageScriptsCli,
    flags: { '--root': ROOT, '--evidence-check': VALUE, '--force': FLAG },
    usage: 'veritas apply package-scripts [--root <path>] [--evidence-check <cmd>] [--force]',
  },
  'ci-snippet': {
    run: runApplyCiSnippetCli,
    flags: { '--root': ROOT, '--output': VALUE, '--evidence-check': VALUE, '--force': FLAG },
    usage: 'veritas apply ci-snippet [--root <path>] [--output <path>] [--evidence-check <cmd>] [--force]',
  },
  'git-hook': {
    run: runApplyGitHookCli,
    flags: {
      '--root': ROOT,
      '--hook': ['post-commit', 'pre-push'],
      '--output': VALUE,
      '--configure-git': FLAG,
      '--force': FLAG,
    },
    usage: 'veritas apply git-hook [--root <path>] [--hook post-commit|pre-push] [--output <path>] [--configure-git] [--force]',
  },
  'runtime-hook': {
    run: runApplyRuntimeHookCli,
    flags: { '--root': ROOT, '--output': VALUE, '--force': FLAG },
    usage: 'veritas apply runtime-hook [--root <path>] [--output <path>] [--force]',
  },
  'stop-hook': {
    run: runApplyStopHookCli,
    flags: { '--root': ROOT, '--tool': ['generic', 'claude-code', 'cursor'], '--output': VALUE, '--force': FLAG },
    usage: 'veritas apply stop-hook [--root <path>] [--tool generic|claude-code|cursor] [--output <path>] [--force]',
  },
  'governance-blocks': {
    run: runApplyGovernanceBlocksCli,
    flags: { '--root': ROOT, '--force': FLAG },
    usage: 'veritas apply governance-blocks [--root <path>] [--force]',
  },
  'codex-hook': {
    run: runApplyCodexHookCli,
    flags: { '--root': ROOT, '--output': VALUE, '--target-hooks-file': VALUE, '--codex-home': VALUE, '--force': FLAG },
    usage: 'veritas apply codex-hook [--root <path>] [--output <path>] [--target-hooks-file <path> | --codex-home <path>] [--force]',
  },
  'claude-code-pre-tool-use-hook': {
    run: runApplyClaudeCodePreToolUseHookCli,
    flags: { '--root': ROOT, '--output': VALUE, '--force': FLAG },
    usage: 'veritas apply claude-code-pre-tool-use-hook [--root <path>] [--output <path>] [--force]',
  },
};

function targetUsage(targets) {
  return `Usage:\n${Object.values(targets).map(({ usage }) => `  ${usage}\n`).join('')}`;
}

const PRINT_USAGE = targetUsage(PRINT_TARGETS);
const APPLY_USAGE = targetUsage(APPLY_TARGETS);

function isHelpToken(token) {
  return token === '--help' || token === '-h' || token === 'help';
}

function isExistingDirectory(path) {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

function validateTargetArgs(namespace, target, flags, argv) {
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    const spec = flags[token];
    if (spec === undefined) return `Unknown ${namespace} ${target} argument: ${token}`;
    if (spec === FLAG) continue;
    const value = argv[index + 1];
    if (value === undefined || value.startsWith('--')) return `${token} requires a value`;
    if (Array.isArray(spec) && !spec.includes(value)) {
      return `${token} must be one of ${spec.join(', ')}; got ${value}`;
    }
    if (spec === ROOT && !isExistingDirectory(resolve(cwd, value))) {
      return `${token} must name an existing directory; got ${value}`;
    }
    index += 1;
  }
  return null;
}

function runTarget(namespace, targets, usage, [target, ...targetArgs]) {
  const entry = Object.hasOwn(targets, target ?? '') ? targets[target] : null;
  if (!target || isHelpToken(target)) {
    writeStdout(usage);
    return;
  }
  if (!entry) {
    writeStderr(usage);
    process.exitCode = 1;
    return;
  }
  const validationError = validateTargetArgs(
    namespace,
    target,
    entry.flags,
    targetArgs.filter((token) => !isHelpToken(token)),
  );
  if (validationError) {
    writeStderr(`${validationError}\nUsage:\n  ${entry.usage}\n`);
    process.exitCode = 1;
  } else if (targetArgs.some(isHelpToken)) {
    writeStdout(`Usage:\n  ${entry.usage}\n`);
  } else {
    entry.run(targetArgs, { rootDir: cwd });
  }
}

function writeStdout(text) {
  process.stdout.write(text);
}

function writeStderr(text) {
  process.stderr.write(text);
}

function selectScopedUsage(kind, fallback, scoped = {}) {
  return scoped[kind] ?? fallback;
}

async function runMcp(argv, attestationOnly = false) {
  const flags = { '--root': ROOT, '--allow-record': FLAG };
  if (!attestationOnly) flags['--allow-run'] = FLAG;
  const error = validateTargetArgs(attestationOnly ? 'attest' : 'veritas', 'mcp', flags, argv);
  if (error) throw new Error(error);
  const { parseArgs } = await import('node:util');
  const { values } = parseArgs({ args: argv, options: {
    root: { type: 'string' }, 'allow-record': { type: 'boolean' }, 'allow-run': { type: 'boolean' },
  } });
  const { serveVeritas } = await import('../src/mcp/server.mjs');
  await serveVeritas({
    rootDir: resolve(cwd, values.root ?? '.'), version: packageManifest.version, attestationOnly,
    allowRecord: values['allow-record'], allowRun: values['allow-run'],
  });
}

const [subcommand, ...args] = process.argv.slice(2);
const cwd = process.cwd();

process.on('uncaughtException', (error) => {
  process.stderr.write(`${error.message}\n`);
  process.exit(2);
});

if (subcommand === '--version' || subcommand === '-V') {
  writeStdout(`${packageManifest.version}\n`);
} else if (!subcommand || isHelpToken(subcommand)) {
  writeStdout(MAIN_USAGE);
} else if (subcommand === 'mcp') {
  if (args.some(isHelpToken)) writeStdout('Usage:\n  veritas mcp [--root <path>] [--allow-run] [--allow-record]\n');
  else await runMcp(args);
} else if (subcommand === 'plan') {
  if (args.some(isHelpToken)) writeStdout('Usage:\n  veritas plan <path> [paths...] [--working-tree | --changed-from <ref> --changed-to <ref>] [--root <path>] [--json]\n');
  else {
    const { runPlanCli } = await import('../src/cli/plan.mjs');
    runPlanCli(args);
  }
} else if (subcommand === 'review') {
  if (args.some(isHelpToken)) {
    writeStdout('Usage:\n  veritas review --plan <path> --host-root <private-directory> --expires-at <ISO-date> [--root <path>] [--port <number>]\n');
  } else {
    const {runGovernanceReviewCli} = await import('../src/cli/governance-review.mjs');
    await runGovernanceReviewCli(args);
  }
} else if (subcommand === 'init') {
  if (args.some(isHelpToken)) {
    writeStdout('Usage:\n  veritas init [--root <path>] [--project-name <name>] [--evidence-check <cmd>] [--template <name>] [--force] [--non-interactive] [--no-agent-instructions] [--ignore-locally]\n  veritas init --explore [--root <path>] [--project-name <name>] [--evidence-check <cmd>] [--output <path>]\n  veritas init --guided --answers <path> [--root <path>] [--project-name <name>] [--output <path>]\n  veritas init --apply --plan <path> [--root <path>] [--force]\n');
  } else {
    runInitCli(args, { rootDir: cwd });
  }
} else if (subcommand === 'attest') {
  const [kind, ...attestArgs] = args;
  if (!kind || isHelpToken(kind) || attestArgs.some(isHelpToken)) {
    writeStdout(ATTEST_USAGE);
  } else if (kind === 'mcp') {
    await runMcp(attestArgs, true);
  } else if (kind === 'recommendation') {
    runRecommendationCli('decide', attestArgs, { rootDir: cwd });
  } else if (['bootstrap', 'policy-change', 'status'].includes(kind)) {
    runAttestCli(kind, attestArgs, { rootDir: cwd });
  } else {
    writeStderr(ATTEST_USAGE);
    process.exitCode = 1;
  }
} else if (subcommand === 'claim') {
  if (args.some(isHelpToken)) {
    writeStdout(CLAIM_USAGE);
  } else {
    await runClaimCli(args, { rootDir: cwd });
  }
} else if (subcommand === 'setup') {
  const [kind, ...setupArgs] = args;
  if (!kind || isHelpToken(kind) || setupArgs.some(isHelpToken)) {
    writeStdout(SETUP_USAGE);
  } else if (kind === 'repo-hooks') {
    runSetupRepoHooksCli(setupArgs, { rootDir: cwd });
  } else {
    writeStderr(SETUP_USAGE);
    process.exitCode = 1;
  }
} else if (subcommand === 'print') {
  runTarget('print', PRINT_TARGETS, PRINT_USAGE, args);
} else if (subcommand === 'apply') {
  runTarget('apply', APPLY_TARGETS, APPLY_USAGE, args);
} else if (subcommand === 'plugin') {
  if (args.some(isHelpToken)) {
    writeStdout('Usage:\n  veritas plugin list [--root <path>]\n');
  } else {
    const { runPluginCli } = await import('../src/cli/plugins.mjs');
    await runPluginCli(args, { rootDir: cwd });
  }
} else if (subcommand === 'readiness') {
  if (args.some(isHelpToken)) {
    writeStdout(RUN_USAGE);
  } else {
    const checkIndex = args.indexOf('--check');
    const check = checkIndex >= 0 ? args[checkIndex + 1] : 'evidence';
    const forwarded = checkIndex >= 0
      ? args.filter((_, index) => index !== checkIndex && index !== checkIndex + 1)
      : args;
    if (check === 'boundaries') {
      runBoundariesCheckCli(forwarded, { rootDir: cwd });
    } else if (check === 'coverage') {
      await runReadinessCoverageCli(forwarded, { rootDir: cwd });
    } else if (check === 'config') {
      runRepoConfigCheckCli(forwarded, { rootDir: cwd });
    } else if (check === 'evidence') {
      await runReadinessCheckCli(forwarded, { rootDir: cwd });
    } else {
      writeStderr(RUN_USAGE);
      process.exitCode = 1;
    }
  }
} else if (subcommand === 'feedback') {
  const [kind, ...feedbackArgs] = args;
  if (!kind || isHelpToken(kind) || feedbackArgs.some(isHelpToken)) {
    writeStdout(
      selectScopedUsage(kind, FEEDBACK_USAGE, {
        draft:
          'Usage:\n  veritas feedback draft --evidence <path> [--authority-settings <path>] [--output <path>] [--force]\n    [--reviewer-confidence <scale-entry|unknown>]\n    [--time-to-green-minutes <number>]\n    [--exception-count <number>]\n    [--false-positive-rule <rule-id>]\n    [--missed-issue <text>]\n    [--note <text>]\n',
        observe:
          'Usage:\n  veritas feedback observe [--session-log <path>] [--tool auto|codex|claude-code|none] [--evidence <path>] [--output <path>] [--rewrite-threshold <ratio>] [--verbose]\n',
        record:
          'Usage:\n  veritas feedback record --evidence <path> [--authority-settings <path>] [--output <path>] [--force]\n  veritas feedback record --draft <path> [--authority-settings <path>] [--output <path>] [--force]\n    --accepted-without-major-rewrite <true|false>\n    --required-followup <true|false>\n    --reviewer-confidence <scale-entry|unknown>\n    --time-to-green-minutes <number>\n    --exception-count <number>\n    [--false-positive-rule <rule-id>]\n    [--missed-issue <text>]\n    [--note <text>]\n',
        marker:
          'Usage:\n  veritas feedback marker --scenario <path>\n    --without-veritas-session-log <path>\n    --with-veritas-session-log <path>\n',
        'marker-suite':
          'Usage:\n  veritas feedback marker-suite --suite <path>\n',
        recommend:
          'Usage:\n  veritas feedback recommend [--root <path>] [--force] [--dry-run]\n',
        summary:
          'Usage:\n  veritas feedback summary [--root <path>]\n',
      }),
    );
  } else if (kind === 'record') {
    runStandardsFeedbackRecordCli(feedbackArgs, { rootDir: cwd });
  } else if (kind === 'draft') {
    runStandardsFeedbackDraftCli(feedbackArgs, { rootDir: cwd });
  } else if (kind === 'observe') {
    runStandardsFeedbackObserveCli(feedbackArgs, { rootDir: cwd });
  } else if (kind === 'marker') {
    runStandardsFeedbackMarkerCli(feedbackArgs, { rootDir: cwd });
  } else if (kind === 'marker-suite') {
    runStandardsFeedbackMarkerSuiteCli(feedbackArgs, { rootDir: cwd });
  } else if (kind === 'recommend') {
    runStandardsFeedbackRecommendCli(feedbackArgs, { rootDir: cwd });
  } else if (kind === 'summary') {
    runStandardsFeedbackSummaryCli(feedbackArgs, { rootDir: cwd });
  } else {
    writeStderr(FEEDBACK_USAGE);
    process.exitCode = 1;
  }
} else if (subcommand === 'recommendation') {
  const [kind, ...recommendationArgs] = args;
  if (!kind || isHelpToken(kind) || recommendationArgs.some(isHelpToken) || !['list', 'show', 'decide'].includes(kind)) {
    writeStdout(PROPOSAL_USAGE);
  } else {
    runRecommendationCli(kind, recommendationArgs, { rootDir: cwd });
  }
} else if (subcommand === 'explain') {
  if (args.some(isHelpToken)) {
    writeStdout('Usage:\n  veritas explain <ruleId|workArea|filePath> [--file <path>] [--work-area <id>] [--root <path>] [--repo-map <path>] [--repo-standards <path>]\n');
  } else {
    runExplainCli(args, { rootDir: cwd });
  }
} else if (subcommand === 'integrations') {
  const [tool, action, ...integrationArgs] = args;
  if (!tool || !action || integrationArgs.some(isHelpToken) || !['codex', 'claude-code', 'cursor', 'copilot'].includes(tool) || !['install', 'status', 'uninstall'].includes(action)) {
    writeStdout('Usage:\n  veritas integrations codex|claude-code|cursor|copilot install|status|uninstall [--root <path>] [--force]\n');
  } else {
    runIntegrationsCli(tool, action, integrationArgs, { rootDir: cwd });
  }
} else if (subcommand === 'hooks') {
  // The Claude Code PreToolUse hook surface (docs/reference/cli.md "hooks claude-code"):
  // `pre-tool-use` is the runtime evaluator the installed hook shells into
  // (`veritas hooks claude-code pre-tool-use "$@"`, src/hooks/suggestions.mjs — veritas#119);
  // `print`/`apply` render and install that hook.
  const [runtime, action, ...hookArgs] = args;
  const HOOK_USAGE = 'Usage:\n  veritas hooks claude-code print [--root <path>]\n  veritas hooks claude-code apply [--root <path>] [--output <path>] [--force]\n  veritas hooks claude-code pre-tool-use [--file <path>] [--actor <id>] [--root <path>]\n  veritas hooks claude-code session-end [--root <path>]\n  veritas hooks codex pre-tool-use [--actor <id>] [--root <path>]\n';
  if (!runtime || isHelpToken(runtime) || hookArgs.some(isHelpToken) || isHelpToken(action)) {
    // `--help` must never fall through to `apply`, which writes the hook.
    writeStdout(HOOK_USAGE);
  } else if (runtime === 'codex' && action === 'pre-tool-use') {
    runCodexPreToolUseCli(hookArgs, { rootDir: cwd });
  } else if (runtime !== 'claude-code') {
    writeStderr(HOOK_USAGE);
    process.exitCode = 1;
  } else if (action === 'pre-tool-use') {
    runClaudeCodePreToolUseCli(hookArgs, { rootDir: cwd });
  } else if (action === 'session-end') {
    runClaudeCodeSessionEndCli(hookArgs, { rootDir: cwd });
  } else if (action === 'print') {
    runPrintClaudeCodePreToolUseHookCli(hookArgs, { rootDir: cwd });
  } else if (action === 'apply') {
    runApplyClaudeCodePreToolUseHookCli(hookArgs, { rootDir: cwd });
  } else {
    writeStderr(HOOK_USAGE);
    process.exitCode = 1;
  }
} else {
  writeStderr(MAIN_USAGE);
  process.exitCode = 1;
}
