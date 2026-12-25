# 别亲！火柴人防守

当前开发分支已实现可玩原型，并正在推进安装式 PWA 与跨平台产品化。包含 12 关（后段含多目标、干扰角色和组合障碍）、宏伟竞技场主画面、主菜单、每日挑战、战绩分享卡、荣耀殿堂成就系统，以及失败时合成的“啵”音效。H5 只是第一阶段载体，后续目标包含 Android 安装包与独立 HarmonyOS 适配。下载本分支并解压，保持 index.html 和 game.js 同目录，用浏览器打开 index.html。测试结果见 [MY-GAME-001-01](docs/TEST_001.md)。

## 项目目标
制作竖屏 2D 手机小游戏，先交付手机浏览器可玩的 H5 MVP。

## 核心玩法
恋爱脑火柴人对象自动朝场上吸引力最高的目标移动。玩家使用有限墨水画临时墙阻挡。倒计时结束时对象未碰到任何目标则通关；碰到目标则失败。

## 手机试玩
部署完成后使用 GitHub Pages 链接打开；不要通过 GitHub 文件源码预览打开 index.html。

## 产品化方向
- [产品化路线图（HTML 之外）](docs/PRODUCT_ROADMAP.md)
- [跨平台技术架构](docs/PLATFORM_ARCHITECTURE.md)
- PWA：已加入 manifest、图标、Service Worker 离线缓存和完整安装包构建；手机浏览器安装与断网冷启动待真机验收。
- Android / HarmonyOS：独立原生外壳阶段，尚未宣称完成。

## 文档入口
- [云服务禁令与无电脑流程](docs/CLOUD_POLICY.md)
- [MVP 计划与验收](docs/PLAN.md)
- [产品需求 PRD](docs/PRD.md)
- [关卡 JSON Schema](docs/LEVEL_SCHEMA.json)
- [对象状态机](docs/STATE_MACHINE.md)
- [技术架构](docs/ARCHITECTURE.md)
- [Codex 首个实现任务](docs/CODEX_TASK_001.md)
- [Dot 文档审查任务](docs/DOT_REVIEW_TASK.md)
- [三个示例关卡](docs/levels/)

## 最高级别约束
**禁止华为云。** 不得使用华为云任何产品、服务、域名、SDK、CLI、镜像源、CI/CD、云编译、云签名、代码托管或云开发环境。详见 [CLOUD_POLICY.md](docs/CLOUD_POLICY.md)。
