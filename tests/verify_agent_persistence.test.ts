import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as p from '@clack/prompts';
import { promptForAgents } from '../src/add.js';
import { join } from 'path';
import { existsSync, rmSync, mkdirSync } from 'fs';
import { readFile } from 'fs/promises';

// Mock dependencies
vi.mock('@clack/prompts');
vi.mock('../src/telemetry.js', () => ({
  setVersion: vi.fn(),
  track: vi.fn(),
}));
vi.mock('../package.json', () => ({
  default: { version: '1.0.0' },
}));

// We don't mock skill-lock.js because we want to test its integration

describe('Agent Persistence Integration', () => {
  const tempHome = join(process.cwd(), 'temp-home-test');
  const originalHome = process.env.HOME;

  // Mock choices
  const choices: any[] = [
    { value: 'opencode', label: 'OpenCode' },
    { value: 'cursor', label: 'Cursor' },
    { value: 'claude-code', label: 'Claude Code' },
  ];

  beforeEach(() => {
    vi.clearAllMocks();

    // Setup temp home
    process.env.HOME = tempHome;
    if (existsSync(tempHome)) {
      rmSync(tempHome, { recursive: true, force: true });
    }
    mkdirSync(tempHome, { recursive: true });

    // Mock p.isCancel
    vi.mocked(p.isCancel).mockReturnValue(false);
  });

  afterEach(() => {
    // Restore home
    process.env.HOME = originalHome;
    if (existsSync(tempHome)) {
      rmSync(tempHome, { recursive: true, force: true });
    }
  });

  it('should remember selected agents across calls', async () => {
    // Step 1: User selects 'cursor'
    vi.mocked(p.multiselect).mockResolvedValueOnce(['cursor']);

    await promptForAgents('Select agents', choices, false);

    // Verify lock file created
    const lockPath = join(tempHome, '.agents', '.skill-lock.json');
    expect(existsSync(lockPath)).toBe(true);

    const lockContent = await readFile(lockPath, 'utf-8');
    const lock = JSON.parse(lockContent);
    expect(lock.lastSelectedAgents).toEqual(['cursor']);

    // Step 2: User runs command again
    // p.multiselect should be called with initialValues: ['cursor']
    // We mock the return value for the second call as well
    vi.mocked(p.multiselect).mockResolvedValueOnce(['cursor']);

    await promptForAgents('Select agents', choices, false);

    // Check the arguments passed to the SECOND call of multiselect
    expect(p.multiselect).toHaveBeenCalledTimes(2);
    const secondCallArgs = vi.mocked(p.multiselect).mock.calls[1][0];

    expect(secondCallArgs).toEqual(expect.objectContaining({
      initialValues: ['cursor']
    }));
  });

  it('should update remembered agents when selection changes', async () => {
    // Step 1: User selects 'cursor'
    vi.mocked(p.multiselect).mockResolvedValueOnce(['cursor']);
    await promptForAgents('Select agents', choices, false);

    // Step 2: User changes selection to 'opencode'
    vi.mocked(p.multiselect).mockResolvedValueOnce(['opencode']);
    await promptForAgents('Select agents', choices, false);

    // Verify lock file updated
    const lockPath = join(tempHome, '.agents', '.skill-lock.json');
    const lockContent = await readFile(lockPath, 'utf-8');
    const lock = JSON.parse(lockContent);
    expect(lock.lastSelectedAgents).toEqual(['opencode']);

    // Step 3: Run again, should default to 'opencode'
    vi.mocked(p.multiselect).mockResolvedValueOnce(['opencode']);
    await promptForAgents('Select agents', choices, false);

    const thirdCallArgs = vi.mocked(p.multiselect).mock.calls[2][0];
    expect(thirdCallArgs).toEqual(expect.objectContaining({
      initialValues: ['opencode']
    }));
  });
});
