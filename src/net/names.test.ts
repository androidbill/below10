import { describe, expect, it } from 'vitest';
import { isRude } from './names';

describe('names', () => {
  it('turns away rude ones, however they are dressed up', () => {
    for (const name of ['Fuck', 'fuuuck you', 'F.U.C.K', 'sh1thead', '$lut', 'Big Ass', 'B1tch', '🦊 dick', 'MrAsshole']) {
      expect(isRude(name), name).toBe(true);
    }
  });
  it('leaves ordinary names alone', () => {
    for (const name of ['Bill', 'Cassie', 'Harshit', 'Dickson', 'Hancock', 'Scott', 'Essex Ed', 'Titus', 'A J', 'Grandma', '🐼 Max']) {
      expect(isRude(name), name).toBe(false);
    }
  });
});
