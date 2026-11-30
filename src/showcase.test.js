import { afterEach, expect, test, vi } from 'vitest';
import { api } from './api.js';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test('showcase provides sample data and blocks write requests without contacting the API', async () => {
  vi.stubEnv('VITE_SHOWCASE_MODE', 'true');
  const fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);

  await expect(api.staff()).resolves.toHaveLength(3);
  await expect(api.extraServices()).resolves.toHaveLength(3);
  await expect(api.info()).resolves.toMatchObject({ timezone: 'Asia/Dhaka', windowDays: 60 });
  await expect(api.book({})).rejects.toThrow(/read-only showcase/i);
  await expect(api.requestExtraService({})).rejects.toThrow(/read-only showcase/i);
  await expect(api.login({})).rejects.toThrow(/read-only showcase/i);
  expect(fetchMock).not.toHaveBeenCalled();
});
