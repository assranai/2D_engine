import { Vector2 } from './math2d';
import { Shape, Circle, Polygon, ShapeType } from './shapes';
import { Transform } from './transform';

export interface EdgeFeature {
  v1: Vector2;
  v2: Vector2;
  maxVertex: Vector2;
}

export class ContactGenerator {
  /**
   * 主入口：根据形状类型分发接触点生成逻辑
   */
  static findContacts(
    shapeA: Shape, transformA: Transform,
    shapeB: Shape, transformB: Transform,
    normal: Vector2 // 从 A 指向 B 的法线
  ): Vector2[] {
    if (shapeA.type === ShapeType.Circle && shapeB.type === ShapeType.Circle) {
      return this.findCircleCircleContacts(shapeA as Circle, transformA, shapeB as Circle, transformB, normal);
    } else if (shapeA.type === ShapeType.Circle && shapeB.type === ShapeType.Polygon) {
      return this.findCirclePolygonContacts(shapeA as Circle, transformA, shapeB as Polygon, transformB, normal);
    } else if (shapeA.type === ShapeType.Polygon && shapeB.type === ShapeType.Circle) {
      // 注意：法线是从 A 指向 B，所以对于 B(Circle) 来说，法线需要反向
      return this.findCirclePolygonContacts(shapeB as Circle, transformB, shapeA as Polygon, transformA, normal.mul(-1));
    } else if (shapeA.type === ShapeType.Polygon && shapeB.type === ShapeType.Polygon) {
      return this.findPolygonPolygonContacts(shapeA as Polygon, transformA, shapeB as Polygon, transformB, normal);
    }
    return [];
  }

  private static findCircleCircleContacts(
    circleA: Circle, transformA: Transform,
    circleB: Circle, transformB: Transform,
    normal: Vector2
  ): Vector2[] {
    // 圆与圆的接触点在圆心连线上，取 A 表面上的点
    const contact = transformA.position.add(normal.mul(circleA.radius));
    return [contact];
  }

  private static findCirclePolygonContacts(
    circle: Circle, transformCircle: Transform,
    poly: Polygon, transformPoly: Transform,
    normal: Vector2 // 从 Circle 指向 Polygon
  ): Vector2[] {
    // 圆与多边形的接触点，取圆表面上沿着法线方向的点
    const contact = transformCircle.position.add(normal.mul(circle.radius));
    return [contact];
  }

  private static findPolygonPolygonContacts(
    polyA: Polygon, transformA: Transform,
    polyB: Polygon, transformB: Transform,
    normal: Vector2
  ): Vector2[] {
    // 1. 找到 A 和 B 在法线方向上的最优边 (Best Edge)
    const edgeA = this.getBestEdge(polyA, transformA, normal);
    const edgeB = this.getBestEdge(polyB, transformB, normal.mul(-1));

    // 2. 确定参考边 (Reference Edge) 和入射边 (Incident Edge)
    let refEdge: EdgeFeature, incEdge: EdgeFeature;
    let flip = false;

    const edgeAVec = edgeA.v2.sub(edgeA.v1).normalize();
    const edgeBVec = edgeB.v2.sub(edgeB.v1).normalize();

    // 比较哪条边更垂直于法线 (点积绝对值越小越垂直)
    if (Math.abs(edgeAVec.dot(normal)) <= Math.abs(edgeBVec.dot(normal))) {
      refEdge = edgeA;
      incEdge = edgeB;
    } else {
      refEdge = edgeB;
      incEdge = edgeA;
      flip = true;
    }

    // 3. Sutherland-Hodgman 裁剪
    const refDir = refEdge.v2.sub(refEdge.v1).normalize();
    
    // 参考边的法线 (指向外部)
    // 因为顶点是逆时针的，边向量 (x, y) 的向外法线是 (y, -x)
    const refNormal = new Vector2(refDir.y, -refDir.x);

    // 裁剪面 1：参考边起点，法线为 refDir
    const offset1 = refDir.dot(refEdge.v1);
    let clipPoints = this.clip(incEdge.v1, incEdge.v2, refDir, offset1);
    if (clipPoints.length < 2) return clipPoints;

    // 裁剪面 2：参考边终点，法线为 -refDir
    const offset2 = refDir.mul(-1).dot(refEdge.v2);
    clipPoints = this.clip(clipPoints[0], clipPoints[1], refDir.mul(-1), offset2);
    if (clipPoints.length < 2) return clipPoints;

    // 4. 过滤掉在参考边“上方”的点（即没有穿透的点）
    const contacts: Vector2[] = [];
    const refOffset = refNormal.dot(refEdge.maxVertex);
    
    for (const point of clipPoints) {
      const depth = refNormal.dot(point) - refOffset;
      // depth <= 0 表示点在参考边内部或边上（发生穿透）
      if (depth <= 0.001) { // 给予一点浮点数容差
        contacts.push(point);
      }
    }

    return contacts;
  }

  private static getBestEdge(poly: Polygon, transform: Transform, normal: Vector2): EdgeFeature {
    // 找到在 normal 方向上最远的顶点
    let maxProj = -Infinity;
    let maxIndex = 0;

    const vertices = poly.localVertices.map(v => transform.localToWorld(v));
    const count = vertices.length;

    for (let i = 0; i < count; i++) {
      const proj = vertices[i].dot(normal);
      if (proj > maxProj) {
        maxProj = proj;
        maxIndex = i;
      }
    }

    const v = vertices[maxIndex];
    const vPrev = vertices[(maxIndex - 1 + count) % count];
    const vNext = vertices[(maxIndex + 1) % count];

    // 比较相邻的两条边，看哪条边更垂直于 normal
    const leftEdge = v.sub(vPrev).normalize();
    const rightEdge = vNext.sub(v).normalize();

    if (Math.abs(leftEdge.dot(normal)) <= Math.abs(rightEdge.dot(normal))) {
      return { v1: vPrev, v2: v, maxVertex: v };
    } else {
      return { v1: v, v2: vNext, maxVertex: v };
    }
  }

  private static clip(v1: Vector2, v2: Vector2, n: Vector2, offset: number): Vector2[] {
    const points: Vector2[] = [];
    const d1 = v1.dot(n) - offset;
    const d2 = v2.dot(n) - offset;

    // 如果点在裁剪面内侧 (d >= 0)，保留该点
    if (d1 >= 0) points.push(v1);
    if (d2 >= 0) points.push(v2);

    // 如果两个点在裁剪面两侧，计算交点
    if (d1 * d2 < 0) {
      const alpha = d1 / (d1 - d2);
      const intersect = v1.add(v2.sub(v1).mul(alpha));
      points.push(intersect);
    }

    return points;
  }
}
