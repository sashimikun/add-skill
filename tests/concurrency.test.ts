import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir, homedir } from 'node:os';
import { addSkillToLock, saveSelectedAgents, readSkillLock } from '../src/skill-lock.js';

// Mock homedir
vi.mock('node:os', async (importOriginal) => {
  const mod = await importOriginal<typeof import('node:os')>();
  return {
    ...mod,
    homedir: vi.fn(),
  };
});

describe('skill-lock concurrency', () => {
  let tempHome: string;

  beforeEach(async () => {
    tempHome = await mkdtemp(join(tmpdir(), 'skills-cli-test-'));
    vi.mocked(homedir).mockReturnValue(tempHome);
  });

  afterEach(async () => {
    await rm(tempHome, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it('handles concurrent skill additions correctly', async () => {
    const skill1 = {
      source: 'owner/repo1',
      sourceType: 'github',
      sourceUrl: 'https://github.com/owner/repo1',
      skillFolderHash: 'hash1',
    };
    const skill2 = {
      source: 'owner/repo2',
      sourceType: 'github',
      sourceUrl: 'https://github.com/owner/repo2',
      skillFolderHash: 'hash2',
    };

    // Run concurrently
    await Promise.all([addSkillToLock('skill1', skill1), addSkillToLock('skill2', skill2)]);

    const lock = await readSkillLock();
    // If race condition exists, one might be missing
    expect(Object.keys(lock.skills)).toContain('skill1');
    expect(Object.keys(lock.skills)).toContain('skill2');
  });

  it('handles concurrent mixed operations correctly', async () => {
    const skill1 = {
      source: 'owner/repo1',
      sourceType: 'github',
      sourceUrl: 'https://github.com/owner/repo1',
      skillFolderHash: 'hash1',
    };

    // Run concurrently
    await Promise.all([addSkillToLock('skill1', skill1), saveSelectedAgents(['agent1'])]);

    const lock = await readSkillLock();
    // Check if we lost data
    const hasSkill = Object.keys(lock.skills).includes('skill1');
    const hasAgents = lock.lastSelectedAgents && lock.lastSelectedAgents.includes('agent1');

    expect(hasSkill).toBe(true);
    expect(hasAgents).toBe(true);
  });
});
