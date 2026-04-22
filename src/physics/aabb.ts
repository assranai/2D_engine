import { Vector2 } from './math2d';

export class AABB {
  constructor(public min: Vector2, public max: Vector2) {}

  /** 检测两个 AABB 是否相交 */
  overlaps(other: AABB): boolean {
    return (
      this.max.x >= other.min.x &&
      this.min.x <= other.max.x &&
      this.max.y >= other.min.y &&
      this.min.y <= other.max.y
    );
  }
}
