
🔍 Reviewing: https://github.com/sashimikun/add-skill/pull/3
   Question: Review quality of PR as a senior software engineer

Reviewing PR: sashimikun/add-skill#3
Question: Review quality of PR as a senior software engineer


╭─────────────────────────────────── Review ───────────────────────────────────╮
│               PR Review: Fix race condition in skill-lock.json               │
│                                                                              │
│ Verdict: Changes Requested                                                   │
│                                                                              │
│ This is a great initiative. Centralizing the read/write logic into           │
│ src/skill-lock.ts significantly cleans up the code and the mkdir atomic      │
│ pattern is a standard, cross-platform solution for file locking.             │
│                                                                              │
│ However, there is a critical robustness issue regarding stale locks that     │
│ needs to be addressed before merging, as it could leave users permanently    │
│ blocked if the CLI crashes.                                                  │
│                                                                              │
│ 1. 🚨 Critical: Stale Lock Handling                                          │
│                                                                              │
│ The current implementation of acquireLock loops 50 times and then throws an  │
│ error if the lock directory exists. Scenario: If the user's process crashes  │
│ (SIGKILL, power loss, or unhandled exception) precisely after mkdir but      │
│ before releaseLock, the .lock directory remains on the disk. Consequence:    │
│ All future execution of the CLI will fail with "Could not acquire lock"      │
│ until the user manually finds and deletes the hidden                         │
│ .agents/.skill-lock.json.lock directory.                                     │
│                                                                              │
│ Recommendation: Implement a "Time to Live" (TTL) check in the acquireLock    │
│ retry loop.                                                                  │
│                                                                              │
│  1 If EEXIST occurs, check the mtime (modified time) of the lock folder.     │
│  2 If the lock is older than X seconds (e.g., 10-15s), assume the owning     │
│    process died.                                                             │
│  3 Forcefully remove the stale lock and attempt to acquire it again.         │
│                                                                              │
│ 2. Test Validity                                                             │
│                                                                              │
│ The new test tests/concurrency.test.ts uses Promise.all to run operations    │
│ "concurrently".                                                              │
│                                                                              │
│  • Observation: Since Node.js is single-threaded, this primarily tests the   │
│    asynchronous interleaving of your code logic, not true OS-level file      │
│    contention.                                                               │
│  • Feedback: This is acceptable for a unit/integration test to ensure the    │
│    updateSkillLock wrapper works as expected. However, strictly speaking, it │
│    doesn't prove that two separate terminal instances wouldn't overwrite     │
│    each other (though mkdir guarantees they won't). I'm fine with this test  │
│    as-is, but be aware of its limitations.                                   │
│                                                                              │
│ 3. Code Quality & Nitpicks                                                   │
│                                                                              │
│ src/skill-lock.ts                                                            │
│                                                                              │
│  • Use rm instead of rmdir: In releaseLock, you use rmdir(lockPath). If the  │
│    OS (like macOS) injects a .DS_Store file into that directory, rmdir will  │
│    fail because the directory isn't empty.                                   │
│                                                                              │
│     // Recommended                                                           │
│     await rm(lockPath, { recursive: true, force: true });                    │
│                                                                              │
│  • Performance: 100ms delay * 50 retries = 5 seconds of waiting. This is     │
│    reasonable for a CLI, but you might consider checking for stale locks     │
│    sooner (e.g., after 1-2 seconds) to avoid making the user wait 5 seconds  │
│    just to be told it failed.                                                │
│                                                                              │
│ src/cli.ts                                                                   │
│                                                                              │
│  • The refactoring to remove readSkillLock / writeSkillLock and replace them │
│    with the transactional updateSkillLock pattern is excellent. It forces    │
│    correct usage.                                                            │
│                                                                              │
│ Summary                                                                      │
│                                                                              │
│ Please address the Stale Lock issue. Once that is handled (even with a       │
│ simple timeout check), this will be solid.                                   │
│                                                                              │
│ Sources                                                                      │
│                                                                              │
│  • ['src/skill-lock.ts'                                                      │
│  • 'tests/concurrency.test.ts'                                               │
│  • 'src/cli.ts']                                                             │
│                                                                              │
│ ---------------------------------------------------------------------------- │
│                                                                              │
│ AsyncReview • gemini/gemini-3-pro-preview                                    │
╰──────────────────────────────────────────────────────────────────────────────╯
