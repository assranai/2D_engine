import { Scene } from './Scene';
import { World } from '../physics/world';
import { RigidBody, BodyType } from '../physics/rigidbody';
import { Polygon, Circle } from '../physics/shapes';
import { Vector2 } from '../physics/math2d';
import { WheelJoint, RevoluteJoint, DistanceJoint } from '../physics/solver';

/**
 * 车辆场景 - 演示 WheelJoint 车轮约束
 * 用于展示简单的车辆悬挂系统
 */
export class VehicleScene implements Scene {
  name = "10. 车辆悬挂 (Vehicle)";
  description = "演示 WheelJoint 车轮约束 - 简化的车辆悬挂系统";

  init(world: World): void {
    world.setConfig({ gravity: new Vector2(0, -20) }); // 稍大的重力

    // 地面 - 带坡度
    const ground = new RigidBody(BodyType.Static, new Vector2(0, -5));
    const groundShape = Polygon.createBox(40, 1);
    world.addBody(ground, groundShape);

    // 障碍物
    const bump = new RigidBody(BodyType.Static, new Vector2(8, -4));
    const bumpShape = Polygon.createBox(2, 1);
    world.addBody(bump, bumpShape);

    // ===== 车辆底盘 =====
    const chassis = new RigidBody(BodyType.Dynamic, new Vector2(-5, 2));
    chassis.setMass(10);
    chassis.setInertia(10);
    const chassisShape = Polygon.createBox(5, 1);
    world.addBody(chassis, chassisShape);

    // ===== 车轮 =====
    const wheelFL = new RigidBody(BodyType.Dynamic, new Vector2(-7, 0));
    wheelFL.setMass(1);
    wheelFL.setInertia(1);
    const wheelFLShape = new Circle(0.6);
    world.addBody(wheelFL, wheelFLShape);

    const wheelFR = new RigidBody(BodyType.Dynamic, new Vector2(-3, 0));
    wheelFR.setMass(1);
    wheelFR.setInertia(1);
    const wheelFRShape = new Circle(0.6);
    world.addBody(wheelFR, wheelFRShape);

    // ===== 悬挂约束 (WheelJoint) =====
    // 前轮悬挂
    const suspensionFL = new WheelJoint(
      chassis, wheelFL,
      new Vector2(-2, -0.5),  // chassis 左前
      new Vector2(0, 0),      // wheel 中心
      new Vector2(1, 0)        // 悬挂轴向
    );
    suspensionFL.enableMotorJoint(500, 15); // 马达: 最大扭矩500, 速度15 rad/s
    world.addJoint(suspensionFL);

    // 后轮悬挂
    const suspensionFR = new WheelJoint(
      chassis, wheelFR,
      new Vector2(2, -0.5),   // chassis 右后
      new Vector2(0, 0),
      new Vector2(1, 0)
    );
    world.addJoint(suspensionFR);

    // ===== 可选: 车顶的装饰 (展示焊接) =====
    const roof = new RigidBody(BodyType.Dynamic, new Vector2(-5, 4));
    roof.setMass(2);
    roof.setInertia(2);
    const roofShape = Polygon.createBox(3, 0.3);
    world.addBody(roof, roofShape);

    // 焊接车顶到底盘
    const roofWeld = new DistanceJoint(
      chassis, roof,
      new Vector2(0, 0.5),
      new Vector2(0, 0)
    );
    world.addJoint(roofWeld);
  }
}