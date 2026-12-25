# 对象状态机

| 状态 | 含义 | 进入条件 | 行为 |
|---|---|---|---|
| 待机 IDLE | 关卡尚未开始 | 场景加载完成 | 等待开始 |
| 被吸引 ATTRACTED | 已选定当前吸引力最高目标 | 游戏开始或目标更新 | 计算目标方向 |
| 走路 WALKING | 正在向目标移动 | 有有效目标且可推进 | 按基础速度移动 |
| 撞墙 BLOCKED | 与有效临时墙接触 | 移动检测发现墙碰撞 | 阻止穿透，尝试沿墙切向滑动 |
| 失败 FAILED | 对象碰到任一目标 | 角色碰撞成立 | 停止更新，播放失败反馈 |
| 通关 CLEARED | 倒计时结束且未碰到目标 | 计时归零且未失败 | 停止更新，播放通关反馈 |

## 状态转移
```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> ATTRACTED: 开始关卡
    ATTRACTED --> WALKING: 目标确定
    WALKING --> ATTRACTED: 最高吸引力目标改变
    WALKING --> BLOCKED: 碰到有效墙
    BLOCKED --> WALKING: 沿墙滑动成功或墙消失
    BLOCKED --> ATTRACTED: 重新计算方向
    ATTRACTED --> FAILED: 碰到目标
    WALKING --> FAILED: 碰到目标
    BLOCKED --> FAILED: 碰到目标
    ATTRACTED --> CLEARED: 计时结束且未碰目标
    WALKING --> CLEARED: 计时结束且未碰目标
    BLOCKED --> CLEARED: 计时结束且未碰目标
```

## 约束
- FAILED 与 CLEARED 为终态；终态停止移动、碰撞与计时更新。
- 同一帧先处理目标碰撞，再处理计时归零，失败优先。
- 对象不接受方向摇杆或直接拖拽控制。
- 目标切换由固定吸引力规则决定，不调用 GPT。
- 墙消失后重新计算移动方向。
- 撞墙是临时阻挡状态，不是失败状态。
