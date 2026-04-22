import { describe, it, expect } from 'vitest';
import { Vector2 } from '../math2d';
import { AABB } from '../aabb';

describe('AABB', () => {
  it('should detect overlaps correctly', () => {
    const box1 = new AABB(new Vector2(0, 0), new Vector2(10, 10));
    const box2 = new AABB(new Vector2(5, 5), new Vector2(15, 15));
    const box3 = new AABB(new Vector2(11, 11), new Vector2(20, 20));

    expect(box1.overlaps(box2)).toBe(true);
    expect(box2.overlaps(box1)).toBe(true);
    
    expect(box1.overlaps(box3)).toBe(false);
    expect(box3.overlaps(box1)).toBe(false);
  });

  it('should detect edge touches as overlaps', () => {
    const box1 = new AABB(new Vector2(0, 0), new Vector2(10, 10));
    const box2 = new AABB(new Vector2(10, 0), new Vector2(20, 10));

    expect(box1.overlaps(box2)).toBe(true);
  });
});
