
🔍 Reviewing: https://github.com/sashimikun/add-skill/pull/1
   Question: Review quality of PR as a senior software engineer

Reviewing PR: sashimikun/add-skill#1
Question: Review quality of PR as a senior software engineer


╭─────────────────────────────────── Review ───────────────────────────────────╮
│       Code Review: feat: Remember last selected agents in add command        │
│                                                                              │
│ Author: @sashimikun                                                          │
│ Verdict: Approve                                                             │
│                                                                              │
│ Summary                                                                      │
│                                                                              │
│ This PR improves the DX of the add command by persisting the user's selected │
│ agents to skill-lock.json. This "memory" feature means users don't have to   │
│ repeatedly select their preferred agents (e.g., Cursor, Claude Code) every   │
│ time they add a skill.                                                       │
│                                                                              │
│ 1. Code Quality & Architecture                                               │
│                                                                              │
│  • Refactoring (DRY): The extraction of promptForAgents in src/add.ts is a   │
│    great architectural choice. It centralizes the selection logic, making    │
│    the command handlers (handleRemoteSkill, etc.) cleaner and isolating the  │
│    state management logic.                                                   │
│  • Robustness: The implementation in src/add.ts correctly wraps the file     │
│    read operation in a try/catch block:                                      │
│                                                                              │
│     try {                                                                    │
│       lastSelected = await getLastSelectedAgents();                          │
│     } catch {                                                                │
│       // Silently ignore errors reading lock file                            │
│     }                                                                        │
│                                                                              │
│    This ensures that a corrupted lock file or permission issue won't crash   │
│    the entire installation process—a critical pattern for CLI tools.         │
│  • Type Safety: The casting as AgentType[] is handled safely because it is   │
│    immediately preceded by a filter against validAgents, ensuring no invalid │
│    strings sneak into the typed array.                                       │
│                                                                              │
│ 2. Logic & Correctness                                                       │
│                                                                              │
│  • Filtering: The logic to filter lastSelected against validAgents is        │
│    verified. This prevents edge cases where a user might have an old agent   │
│    in their lock file that is no longer supported by the CLI, preventing     │
│    runtime errors in the prompt library.                                     │
│  • Schema Design: Storing this in skill-lock.json (likely in the user's home │
│    dir) is the correct place for global user preferences, keeping the        │
│    project-local config clean.                                               │
│                                                                              │
│ 3. Testing                                                                   │
│                                                                              │
│  • Coverage: The new test file src/add-prompt.test.ts is comprehensive (+131 │
│    lines).                                                                   │
│  • Mocking: The tests correctly mock the side effects (@clack/prompts,       │
│    ./skill-lock.js), allowing for deterministic tests of the "remembering"   │
│    logic without actually writing to disk during CI.                         │
│                                                                              │
│ 4. Suggestions / Nitpicks                                                    │
│                                                                              │
│  • None blocking. The implementation is clean, follows the project's         │
│    existing patterns, and includes necessary tests.                          │
│                                                                              │
│ Conclusion: The PR is ready to merge. It addresses the user request with a   │
│ robust implementation that degrades gracefully on error.                     │
│                                                                              │
│ Sources                                                                      │
│                                                                              │
│  • ['src/add.ts'                                                             │
│  • 'src/skill-lock.ts'                                                       │
│  • 'src/add-prompt.test.ts']                                                 │
│                                                                              │
│ ---------------------------------------------------------------------------- │
│                                                                              │
│ AsyncReview • gemini/gemini-3-pro-preview                                    │
╰──────────────────────────────────────────────────────────────────────────────╯
