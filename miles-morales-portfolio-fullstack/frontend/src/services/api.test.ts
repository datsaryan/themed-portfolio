import { describe, expect, it } from 'vitest';
import { fitErrorFromStatus } from './api';

describe('fitErrorFromStatus', () => {
  it('maps backend status codes to visitor-facing errors', () => {
    expect(fitErrorFromStatus(429)).toBe('rate-limited');
    expect(fitErrorFromStatus(400)).toBe('invalid');
    expect(fitErrorFromStatus(502)).toBe('unavailable');
    expect(fitErrorFromStatus(503)).toBe('unavailable');
    expect(fitErrorFromStatus(500)).toBe('unavailable');
  });
});
