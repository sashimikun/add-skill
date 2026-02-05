
🔍 Reviewing: https://github.com/sashimikun/add-skill/pull/2
   Question: Review quality of PR as a senior software engineer

Reviewing PR: sashimikun/add-skill#2
Question: Review quality of PR as a senior software engineer


╭─────────────────────────────────── Review ───────────────────────────────────╮
│ As a Senior Software Engineer, I have reviewed the PR. While the intent to   │
│ add regression testing for agent persistence is good, there are critical     │
│ issues regarding test isolation and environment handling that need to be     │
│ addressed before merging.                                                    │
│                                                                              │
│ ❌ Critical Issues (Request Changes)                                         │
│                                                                              │
│  1 Global Side Effects (process.env.HOME):                                   │
│     • The Problem: Modifying process.env.HOME (Lines 22, 35) is a global     │
│       side effect. In a parallelized test environment (like Vitest default), │
│       this will leak into other tests running concurrently, causing flaky    │
│       failures.                                                              │
│     • The Fix: Mock os.homedir() instead of mutating the process             │
│       environment.                                                           │
│                                                                              │
│     import os from 'os';                                                     │
│     vi.mock('os');                                                           │
│     vi.mocked(os.homedir).mockReturnValue(tempHome);                         │
│                                                                              │
│  2 File System Pollution:                                                    │
│     • The Problem: Creating a temp-home-test directory in process.cwd()      │
│       (Line 21) causes "junk" files in the developer's workspace if the test │
│       crashes before cleanup. It can also trigger file-watchers, causing     │
│       infinite test loops.                                                   │
│     • The Fix: Use the system's temporary directory via os.tmpdir() or       │
│       fs.mkdtemp.                                                            │
│  3 Cross-Platform Fragility:                                                 │
│     • The Problem: Relying on process.env.HOME breaks on Windows, which      │
│       typically uses USERPROFILE or HOMEPATH. If the application code uses   │
│       os.homedir(), this test might not even be testing the actual logic     │
│       used in production on Windows machines.                                │
│                                                                              │
│ 💡 Suggestions & Nitpicks                                                    │
│                                                                              │
│  • Mocking Hygiene: You are manually constructing the path to                │
│    tests/verify_agent_persistence.test.ts. Ensure afterEach cleanup (Line    │
│    45) is robust enough to handle permission errors, or use a library like   │
│    mock-fs (though explicit temp dirs are often better for integration       │
│    tests).                                                                   │
│  • Assertion Specificity: The assertion                                      │
│    expect(lock.lastSelectedAgents).toEqual(['cursor']) is good, but consider │
│    also verifying that the file permission is secure (e.g., 600 or 644) if   │
│    this file contains sensitive data (though less critical for just agent    │
│    names).                                                                   │
│                                                                              │
│ Summary                                                                      │
│                                                                              │
│ The test logic itself (verifying the lock file content and prompt            │
│ initialization) is sound and valuable. However, the implementation mechanism │
│ (environment mutation and local temp files) is fragile. Please refactor to   │
│ use os.tmpdir() and mock os.homedir().                                       │
│                                                                              │
│ Sources                                                                      │
│                                                                              │
│  • ['tests/verify_agent_persistence.test.ts:21 (Temp dir creation in cwd)'   │
│  • 'tests/verify_agent_persistence.test.ts:35 (Mutation of                   │
│    process.env.HOME)'                                                        │
│  • 'tests/verify_agent_persistence.test.ts:47 (Cleanup logic)']              │
│                                                                              │
│ ---------------------------------------------------------------------------- │
│                                                                              │
│ AsyncReview • gemini/gemini-3-pro-preview                                    │
╰──────────────────────────────────────────────────────────────────────────────╯
