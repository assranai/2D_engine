import { describe, it, expect } from 'vitest';
import { Vector2 } from '../math2d';
import { Transform } from '../transform';

describe('Transform', () => {
  it('should initialize and cache sin/cos correctly', () => {
    const t = new Transform(new Vector2(1, 2), Math.PI / 2);
    expect(t.position.x).toBe(1);
    expect(t.position.y).toBe(2);
    expect(t.rotation).toBe(Math.PI / 2);
    expect(t.sin).toBeCloseTo(1);
    expect(t.cos).toBeCloseTo(0);
  });

  it('should update sin/cos when rotation is set', () => {
    const t = new Transform();
    t.setRotation(Math.PI);
    expect(t.sin).toBeCloseTo(0);
    expect(t.cos).toBeCloseTo(-1);
  });

  it('should convert local to world coordinates correctly', () => {
    const t = new Transform(new Vector2(5, 5), Math.PI / 2); // 位于(5,5)，逆时针旋转90度
    const localPoint = new Vector2(1, 0);
    
    // (1,0) 旋转90度变成 (0,1)，加上平移 (5,5) 变成 (5,6)
    const worldPoint = t.localToWorld(localPoint);
    expect(worldPoint.x).toBeCloseTo(5);
    expect(worldPoint.y).toBeCloseTo(6);
  });

  it('should convert world to local coordinates correctly', () => {
    const t = new Transform(new Vector2(5, 5), Math.PI / 2);
    const worldPoint = new Vector2(5, 6);
    
    // (5,6) 相对于 (5,5) 是 (0,1)，逆向旋转90度变成 (1,0)
    const localPoint = t.worldToLocal(worldPoint);
    expect(localPoint.x).toBeCloseTo(1);
    expect(localPoint.y).toBeCloseTo(0);
  });
});
