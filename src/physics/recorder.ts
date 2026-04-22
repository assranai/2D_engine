import { Vector2 } from './math2d';
import { RigidBody } from './rigidbody';

/**
 * 单帧仿真数据记录
 */
export interface FrameData {
  /** 时间戳 (秒) */
  time: number;
  /** 刚体状态数组 */
  bodies: BodyState[];
}

/**
 * 单个刚体的状态数据
 */
export interface BodyState {
  id: number;
  position: Vector2;
  velocity: Vector2;
  rotation: number;
  angularVelocity: number;
}

/**
 * 碰撞事件记录
 */
export interface CollisionEvent {
  /** 时间戳 */
  time: number;
  /** 刚体 A ID */
  bodyAId: number;
  /** 刚体 B ID */
  bodyBId: number;
  /** 碰撞点 */
  contactPoint: Vector2;
  /** 碰撞法线 */
  normal: Vector2;
  /** 穿透深度 */
  penetration: number;
  /** 冲量大小 */
  impulse: number;
}

/**
 * 仿真数据记录器
 * 用于记录整个仿真过程的刚体状态和碰撞事件
 */
export class SimulationRecorder {
  private frameData: FrameData[] = [];
  private collisionEvents: CollisionEvent[] = [];
  private startTime: number = 0;
  private currentTime: number = 0;
  private enabled: boolean = true;

  // 最大记录帧数 (0 = 无限制)
  private maxFrames: number = 0;
  // 最大碰撞事件数
  private maxCollisions: number = 10000;

  constructor(options?: { maxFrames?: number; maxCollisions?: number }) {
    this.maxFrames = options?.maxFrames ?? 0;
    this.maxCollisions = options?.maxCollisions ?? 10000;
  }

  /** 开始记录 */
  start(): void {
    this.frameData = [];
    this.collisionEvents = [];
    this.startTime = performance.now() / 1000;
    this.currentTime = 0;
    this.enabled = true;
  }

  /** 停止记录 */
  stop(): void {
    this.enabled = false;
  }

  /** 暂停/恢复记录 */
  pause(): void {
    this.enabled = false;
  }

  resume(): void {
    this.enabled = true;
  }

  /** 清空记录 */
  clear(): void {
    this.frameData = [];
    this.collisionEvents = [];
  }

  /** 记录当前帧 (通常由 World.step 调用) */
  recordFrame(bodies: RigidBody[], time: number): void {
    if (!this.enabled) return;

    // 检查帧数限制
    if (this.maxFrames > 0 && this.frameData.length >= this.maxFrames) {
      // 移除最旧的帧
      this.frameData.shift();
    }

    const frame: FrameData = {
      time,
      bodies: bodies.map(body => ({
        id: body.id,
        position: new Vector2(body.transform.position.x, body.transform.position.y),
        velocity: new Vector2(body.velocity.x, body.velocity.y),
        rotation: body.transform.rotation,
        angularVelocity: body.angularVelocity,
      })),
    };

    this.frameData.push(frame);
    this.currentTime = time;
  }

  /** 记录碰撞事件 */
  recordCollision(
    bodyAId: number,
    bodyBId: number,
    contactPoint: Vector2,
    normal: Vector2,
    penetration: number,
    impulse: number
  ): void {
    if (!this.enabled) return;

    // 检查事件数限制
    if (this.collisionEvents.length >= this.maxCollisions) {
      this.collisionEvents.shift();
    }

    this.collisionEvents.push({
      time: this.currentTime,
      bodyAId,
      bodyBId,
      contactPoint: new Vector2(contactPoint.x, contactPoint.y),
      normal: new Vector2(normal.x, normal.y),
      penetration,
      impulse,
    });
  }

  /** 获取所有帧数据 */
  getFrameData(): readonly FrameData[] {
    return this.frameData;
  }

  /** 获取所有碰撞事件 */
  getCollisionEvents(): readonly CollisionEvent[] {
    return this.collisionEvents;
  }

  /** 获取指定刚体的历史轨迹 */
  getBodyTrajectory(bodyId: number): { time: number; position: Vector2 }[] {
    const trajectory: { time: number; position: Vector2 }[] = [];
    
    for (const frame of this.frameData) {
      const body = frame.bodies.find(b => b.id === bodyId);
      if (body) {
        trajectory.push({
          time: frame.time,
          position: body.position,
        });
      }
    }

    return trajectory;
  }

  /** 获取帧数 */
  get frameCount(): number {
    return this.frameData.length;
  }

  /** 获取碰撞事件数 */
  get collisionCount(): number {
    return this.collisionEvents.length;
  }

  /** 是否正在记录 */
  get isRecording(): boolean {
    return this.enabled;
  }

  /** 导出为 JSON */
  toJSON(): string {
    return JSON.stringify({
      frames: this.frameData,
      collisions: this.collisionEvents,
      startTime: this.startTime,
      endTime: this.currentTime,
    }, (key, value) => {
      // 处理 Vector2 序列化
      if (value instanceof Vector2) {
        return { x: value.x, y: value.y };
      }
      return value;
    });
  }

  /** 从 JSON 导入 */
  static fromJSON(json: string): SimulationRecorder {
    const data = JSON.parse(json);
    const recorder = new SimulationRecorder();
    
    recorder.frameData = data.frames.map((frame: any) => ({
      time: frame.time,
      bodies: frame.bodies.map((b: any) => ({
        id: b.id,
        position: new Vector2(b.position.x, b.position.y),
        velocity: new Vector2(b.velocity.x, b.velocity.y),
        rotation: b.rotation,
        angularVelocity: b.angularVelocity,
      })),
    }));

    recorder.collisionEvents = data.collisions.map((c: any) => ({
      time: c.time,
      bodyAId: c.bodyAId,
      bodyBId: c.bodyBId,
      contactPoint: new Vector2(c.contactPoint.x, c.contactPoint.y),
      normal: new Vector2(c.normal.x, c.normal.y),
      penetration: c.penetration,
      impulse: c.impulse,
    }));

    recorder.startTime = data.startTime;
    recorder.currentTime = data.endTime;

    return recorder;
  }
}