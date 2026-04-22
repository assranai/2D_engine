import { Scene } from './Scene';
import { World } from '../physics/world';
import { RigidBody, BodyType } from '../physics/rigidbody';
import { Polygon } from '../physics/shapes';
import { Vector2 } from '../physics/math2d';
import { DistanceJoint, RevoluteJoint } from '../physics/solver';

/**
 * 连杆场景 - 演示 DistanceJoint 距离约束
 * 用于展示连杆机构的运动
 */
export class LinkageScene implements Scene {
  name = "8. 连杆机构 (Linkage)";
  description = "演示 DistanceJoint 距离约束 - 四连杆机构";

  init(world: World): void {
    // 配置重力
    world.setConfig({ gravity: new Vector2(0, -9.81) });

    // 地面
    const ground = new RigidBody(BodyType.Static, new Vector2(0, -8));
    const groundShape = Polygon.createBox(30, 1);
    world.addBody(ground, groundShape);

    // 支点 (Static)
    const pivot1 = new RigidBody(BodyType.Static, new Vector2(-5, 0));
    pivot1.setMass(1);
    const pivotShape1 = Polygon.createBox(0.5, 0.5);
    world.addBody(pivot1, pivotShape1);

    const pivot2 = new RigidBody(BodyType.Static, new Vector2(5, 0));
    pivot2.setMass(1);
    const pivotShape2 = Polygon.createBox(0.5, 0.5);
    world.addBody(pivot2, pivotShape2);

    // 连杆 1
    const link1 = new RigidBody(BodyType.Dynamic, new Vector2(-3, 3));
    link1.setMass(1);
    link1.setInertia(1);
    const linkShape1 = Polygon.createBox(4, 0.3);
    world.addBody(link1, linkShape1);

    // 连杆 2
    const link2 = new RigidBody(BodyType.Dynamic, new Vector2(3, 5));
    link2.setMass(1);
    link2.setInertia(1);
    const linkShape2 = Polygon.createBox(3.5, 0.3);
    world.addBody(link2, linkShape2);

    // 连杆 3
    const link3 = new RigidBody(BodyType.Dynamic, new Vector2(0, 7));
    link3.setMass(1);
    link3.setInertia(1);
    const linkShape3 = Polygon.createBox(3, 0.3);
    world.addBody(link3, linkShape3);

    // 约束连接
    // 连杆1末端到连杆2始端
    const joint1 = new DistanceJoint(
      link1, link2,
      new Vector2(2, 0),  // link1 local anchor (右端)
      new Vector2(-1.75, 0)  // link2 local anchor (左端)
    );
    world.addJoint(joint1);

    // 连杆2末端到连杆3始端
    const joint2 = new DistanceJoint(
      link2, link3,
      new Vector2(1.75, 0),
      new Vector2(-1.5, 0)
    );
    world.addJoint(joint2);

    // 支点约束 (可选 - 使用 Revolute 固定端点)
    const pivotJoint1 = new RevoluteJoint(
      pivot1, link1,
      new Vector2(0, 0),
      new Vector2(-2, 0)
    );
    world.addJoint(pivotJoint1);

    const pivotJoint2 = new RevoluteJoint(
      pivot2, link3,
      new Vector2(0, 0),
      new Vector2(1.5, 0)
    );
    world.addJoint(pivotJoint2);
  }
}