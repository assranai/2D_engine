import { Vector2 } from './math2d';

export class Transform {
  public position: Vector2;
  public rotation: number;

  // 缓存正弦和余弦值以优化性能
  public sin: number;
  public cos: number;

  constructor(position: Vector2 = new Vector2(), rotation: number = 0) {
    this.position = position;
    this.rotation = rotation;
    this.sin = Math.sin(rotation);
    this.cos = Math.cos(rotation);
  }

  /** 设置旋转角度并更新缓存的三角函数值 */
  setRotation(angleRad: number): void {
    this.rotation = angleRad;
    this.sin = Math.sin(angleRad);
    this.cos = Math.cos(angleRad);
  }

  /**
   * 将局部坐标转换为世界坐标
   * P_world = R * P_local + Position
   */
  localToWorld(localPoint: Vector2): Vector2 {
    const x = localPoint.x * this.cos - localPoint.y * this.sin + this.position.x;
    const y = localPoint.x * this.sin + localPoint.y * this.cos + this.position.y;
    return new Vector2(x, y);
  }

  /**
   * 将世界坐标转换为局部坐标
   * P_local = R^T * (P_world - Position)
   */
  worldToLocal(worldPoint: Vector2): Vector2 {
    const dx = worldPoint.x - this.position.x;
    const dy = worldPoint.y - this.position.y;
    // 逆矩阵 R^T 的乘法
    const x = dx * this.cos + dy * this.sin;
    const y = -dx * this.sin + dy * this.cos;
    return new Vector2(x, y);
  }
}
