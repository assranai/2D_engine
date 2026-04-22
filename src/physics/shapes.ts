import { Vector2 } from './math2d';
import { Transform } from './transform';
import { AABB } from './aabb';

export enum ShapeType {
  Circle,
  Polygon
}

export abstract class Shape {
  constructor(public type: ShapeType) {}

  /** 计算在给定变换下的 AABB */
  abstract computeAABB(transform: Transform): AABB;

  /** GJK 算法核心：获取在给定方向（世界坐标系）上的最远点 */
  abstract getSupport(direction: Vector2, transform: Transform): Vector2;

  /** 辅助函数：计算形状的质量和转动惯量（给定密度） */
  abstract computeMass(density: number): { mass: number; inertia: number };

  /** 判断一个世界坐标系下的点是否在形状内部 */
  abstract containsPoint(point: Vector2, transform: Transform): boolean;
}

export class Circle extends Shape {
  constructor(public radius: number) {
    super(ShapeType.Circle);
  }

  computeAABB(transform: Transform): AABB {
    const rVec = new Vector2(this.radius, this.radius);
    return new AABB(transform.position.sub(rVec), transform.position.add(rVec));
  }

  getSupport(direction: Vector2, transform: Transform): Vector2 {
    const dir = direction.normalize();
    return transform.position.add(dir.mul(this.radius));
  }

  computeMass(density: number): { mass: number; inertia: number } {
    const mass = density * Math.PI * this.radius * this.radius;
    const inertia = 0.5 * mass * this.radius * this.radius;
    return { mass, inertia };
  }

  containsPoint(point: Vector2, transform: Transform): boolean {
    const diff = point.sub(transform.position);
    return diff.magnitudeSquared() <= this.radius * this.radius;
  }
}

export class Polygon extends Shape {
  /**
   * 局部坐标系下的顶点。
   * 物理引擎要求多边形必须是凸多边形，且顶点按逆时针 (CCW) 顺序排列。
   * 同时，我们假设多边形的质心位于局部坐标系的原点 (0, 0)。
   */
  constructor(public localVertices: Vector2[]) {
    super(ShapeType.Polygon);
  }

  computeAABB(transform: Transform): AABB {
    let minX = Infinity, minY = Infinity;
    let maxX = -Infinity, maxY = -Infinity;

    for (const v of this.localVertices) {
      const worldV = transform.localToWorld(v);
      if (worldV.x < minX) minX = worldV.x;
      if (worldV.y < minY) minY = worldV.y;
      if (worldV.x > maxX) maxX = worldV.x;
      if (worldV.y > maxY) maxY = worldV.y;
    }

    return new AABB(new Vector2(minX, minY), new Vector2(maxX, maxY));
  }

  getSupport(direction: Vector2, transform: Transform): Vector2 {
    let bestProjection = -Infinity;
    let bestLocalVertex = this.localVertices[0];

    // 性能优化：将世界坐标系下的 direction 转换到局部坐标系下进行点积比较。
    // 这样可以避免将所有顶点转换到世界坐标系，大大减少矩阵乘法运算。
    // D_local = R^T * D_world
    const localDirX = direction.x * transform.cos + direction.y * transform.sin;
    const localDirY = -direction.x * transform.sin + direction.y * transform.cos;
    const localDir = new Vector2(localDirX, localDirY);

    for (const v of this.localVertices) {
      const proj = v.dot(localDir);
      if (proj > bestProjection) {
        bestProjection = proj;
        bestLocalVertex = v;
      }
    }

    // 找到局部最远点后，只将这一个点转换回世界坐标系
    return transform.localToWorld(bestLocalVertex);
  }

  computeMass(density: number): { mass: number; inertia: number } {
    let area = 0;
    let inertia = 0;
    const n = this.localVertices.length;

    // 使用格林公式 (Shoelace Formula) 计算多边形面积和转动惯量
    for (let i = 0; i < n; i++) {
      const p1 = this.localVertices[i];
      const p2 = this.localVertices[(i + 1) % n];
      
      // 叉积计算三角形面积的 2 倍
      const cross = p1.cross(p2); 
      area += cross;
      
      // 累加转动惯量积分项
      inertia += cross * (p1.dot(p1) + p1.dot(p2) + p2.dot(p2));
    }

    area *= 0.5;
    const mass = density * area;
    // 多边形转动惯量公式中的 1/12 因子
    inertia = (density / 12.0) * Math.abs(inertia);

    return { mass, inertia };
  }

  containsPoint(point: Vector2, transform: Transform): boolean {
    // 将点转换到局部坐标系
    const localPointX = point.x - transform.position.x;
    const localPointY = point.y - transform.position.y;
    
    // 逆旋转 (R^T * p)
    const px = localPointX * transform.cos + localPointY * transform.sin;
    const py = -localPointX * transform.sin + localPointY * transform.cos;
    const localPoint = new Vector2(px, py);

    // 射线法或叉乘法判断点是否在凸多边形内
    // 因为是逆时针凸多边形，点必须在所有边的左侧 (叉积 > 0)
    for (let i = 0; i < this.localVertices.length; i++) {
      const p1 = this.localVertices[i];
      const p2 = this.localVertices[(i + 1) % this.localVertices.length];
      const edge = p2.sub(p1);
      const toPoint = localPoint.sub(p1);
      if (edge.cross(toPoint) < 0) {
        return false; // 在某条边的右侧，说明在多边形外
      }
    }
    return true;
  }

  /** 辅助工厂方法：创建一个矩形 (Box) */
  static createBox(width: number, height: number): Polygon {
    const hw = width / 2;
    const hh = height / 2;
    // 必须按逆时针 (CCW) 顺序定义顶点
    return new Polygon([
      new Vector2(-hw, -hh), // 左下
      new Vector2(hw, -hh),  // 右下
      new Vector2(hw, hh),   // 右上
      new Vector2(-hw, hh)   // 左上
    ]);
  }
}
