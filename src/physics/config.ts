import { Vector2 } from './math2d';

/**
 * 物理引擎配置接口
 * 所有参数均可配置，便于工程分析与实验
 */
export interface PhysicsConfig {
  // ========== 求解器配置 ==========
  /** 求解器迭代次数 (默认 50) */
  velocityIterations: number;
  positionIterations: number;

  // ========== 物理常数 ==========
  /** 重力加速度向量 (默认 [0, -9.81] m/s²) */
  gravity: Vector2;

  // ========== 约束求解配置 ==========
  /**
   * Baumgarte 稳定化因子 (默认 0.2)
   * 用于位置修正，防止穿透
   * 较大值 = 更硬约束，可能抖动
   * 较小值 = 更柔软，可能穿透
   */
  baumgarteFactor: number;

  /**
   * 允许的微小穿透阈值 (默认 0.01)
   * 小于此深度的穿透不进行位置修正
   */
  penetrationSlop: number;

  /**
   * 恢复系数截止速度 (默认 1.0 m/s)
   * 相对速度低于此值时不应用弹性恢复
   */
  restitutionSlop: number;

  // ========== 碰撞检测配置 ==========
  /** 启用连续碰撞检测 CCD (默认 false) */
  enableCCD: boolean;

  // ========== 性能配置 ==========
  /** 启用 Warm Starting (默认 true) */
  enableWarmStarting: boolean;
}

/**
 * 默认物理配置
 */
export const DEFAULT_PHYSICS_CONFIG: PhysicsConfig = {
  velocityIterations: 50,
  positionIterations: 50,
  gravity: new Vector2(0, -9.81),
  baumgarteFactor: 0.2,
  penetrationSlop: 0.01,
  restitutionSlop: 1.0,
  enableCCD: false,
  enableWarmStarting: true,
};

/**
 * 快速创建配置的工具函数
 */
export function createPhysicsConfig(
  partial: Partial<PhysicsConfig> = {}
): PhysicsConfig {
  return {
    ...DEFAULT_PHYSICS_CONFIG,
    ...partial,
    // 确保 Vector2 是新实例，不能直接修改默认对象
    gravity: partial.gravity 
      ? new Vector2(partial.gravity.x, partial.gravity.y)
      : new Vector2(DEFAULT_PHYSICS_CONFIG.gravity.x, DEFAULT_PHYSICS_CONFIG.gravity.y),
  };
}