import { Scene } from './Scene';
import { World } from '../physics/world';
import { RigidBody, BodyType } from '../physics/rigidbody';
import { Polygon, Circle } from '../physics/shapes';
import { Vector2 } from '../physics/math2d';

export class BasicFallScene implements Scene {
  name = "1. 基础落体与反弹 (Basic Fall)";
  description = "验证重力积分、GJK/EPA 碰撞检测以及恢复系数 (Restitution)。";

  init(world: World): void {
    // 1. 地面建模
    const ground = new RigidBody(BodyType.Static, new Vector2(0, -10));
    const groundShape = Polygon.createBox(40, 2);
    world.addBody(ground, groundShape);

    // 2. 动态物体建模：一个箱子
    const box = new RigidBody(BodyType.Dynamic, new Vector2(-5, 10), Math.PI / 6); // 初始倾斜 30 度
    const boxShape = Polygon.createBox(2, 2);
    const boxMass = boxShape.computeMass(1);
    box.setMass(boxMass.mass);
    box.setInertia(boxMass.inertia);
    box.restitution = 0.8;
    world.addBody(box, boxShape);

    // 3. 动态物体建模：一个圆球
    const circle = new RigidBody(BodyType.Dynamic, new Vector2(5, 15));
    const circleShape = new Circle(1.5);
    const circleMass = circleShape.computeMass(1);
    circle.setMass(circleMass.mass);
    circle.setInertia(circleMass.inertia);
    circle.restitution = 0.8;
    world.addBody(circle, circleShape);
  }
}
