import { describe, it, expect } from 'vitest';
import { Vector2 } from '../math2d';
import { RigidBody, BodyType } from '../rigidbody';

describe('RigidBody', () => {
  it('should initialize with correct type and transform', () => {
    const rb = new RigidBody(BodyType.Dynamic, new Vector2(10, 20), Math.PI);
    expect(rb.type).toBe(BodyType.Dynamic);
    expect(rb.transform.position.x).toBe(10);
    expect(rb.transform.position.y).toBe(20);
    expect(rb.transform.rotation).toBe(Math.PI);
  });

  it('should handle mass and inertia for Dynamic bodies', () => {
    const rb = new RigidBody(BodyType.Dynamic);
    rb.setMass(2.0);
    expect(rb.mass).toBe(2.0);
    expect(rb.invMass).toBe(0.5);

    rb.setInertia(4.0);
    expect(rb.inertia).toBe(4.0);
    expect(rb.invInertia).toBe(0.25);
  });

  it('should force invMass and invInertia to 0 for Static/Kinematic bodies', () => {
    const staticRb = new RigidBody(BodyType.Static);
    staticRb.setMass(10);
    expect(staticRb.invMass).toBe(0);
    
    const kinematicRb = new RigidBody(BodyType.Kinematic);
    kinematicRb.setInertia(10);
    expect(kinematicRb.invInertia).toBe(0);
  });

  it('should accumulate forces and torques correctly', () => {
    const rb = new RigidBody(BodyType.Dynamic);
    rb.addForce(new Vector2(10, 0));
    rb.addForce(new Vector2(0, 5));
    expect(rb.force.x).toBe(10);
    expect(rb.force.y).toBe(5);

    rb.addTorque(15);
    rb.addTorque(-5);
    expect(rb.torque).toBe(10);
  });

  it('should ignore forces for Static/Kinematic bodies', () => {
    const staticRb = new RigidBody(BodyType.Static);
    staticRb.addForce(new Vector2(10, 10));
    staticRb.addTorque(5);
    expect(staticRb.force.x).toBe(0);
    expect(staticRb.torque).toBe(0);
  });

  it('should calculate torque correctly when adding force at a point', () => {
    const rb = new RigidBody(BodyType.Dynamic, new Vector2(5, 5));
    // 在世界坐标 (6, 5) 处施加向上的力 (0, 10)
    // r = (6, 5) - (5, 5) = (1, 0)
    // tau = r x F = (1 * 10) - (0 * 0) = 10
    rb.addForceAtPoint(new Vector2(0, 10), new Vector2(6, 5));
    
    expect(rb.force.x).toBe(0);
    expect(rb.force.y).toBe(10);
    expect(rb.torque).toBe(10);
  });

  it('should clear forces correctly', () => {
    const rb = new RigidBody(BodyType.Dynamic);
    rb.addForce(new Vector2(10, 10));
    rb.addTorque(20);
    
    rb.clearForces();
    expect(rb.force.x).toBe(0);
    expect(rb.force.y).toBe(0);
    expect(rb.torque).toBe(0);
  });
});
