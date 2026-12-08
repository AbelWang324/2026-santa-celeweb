# SANTA // Interactive Christmas Web Exhibition

一组跳脱传统“大红大绿”刻板印象的**高审美、强交互圣诞主题 Web 实验展厅**。  
项目既包含 **8 套差异化策划总案与概念效果图**，也内置了已可直接在浏览器体验的 **4 套独立互动原型**（通过统一展厅入口一键切换）。

---

## 已上线的 4 套交互原型

### 1. 方案 2 · 零下二十度实验室（`NORTH POLE ARCHIVE '94`）
路由：`/#/archive94`

![NORTH POLE ARCHIVE '94](./docs/concepts/02-north-pole-archive.jpg)

- **视觉气质**：Dieter Rams 博朗工业硬件 × 瑞士国际主义网格 × 1994 复古磷光 CRT 终端。
- **核心玩法**：
  - 可跳过 BIOS 开机自检 + 6 座城市可点击 CRT 极地雪橇雷达播报；
  - 可拖拽/滚轮调节的阻尼金属旋钮（`SWEEP RPM` / `SNOW DENSITY`）与机械拨动开关（`AURORA` / `SNOW` / `RADAR`）；
  - **热敏愿望小票打印机**：输入收件人与愿望，伴随马达声逐行吐出带条形码与红色 `APPROVED` 印章的小票，支持鼠标下拉撕纸并导出 1200px 高清 PNG；
  - 全套 Web Audio 合成机械与打印音效。

---

### 2. 方案 5 · 雪夜像素电车小镇（`SILENT PIXEL EXPRESS`）
路由：`/#/pixel-express`

![SILENT PIXEL EXPRESS](./docs/concepts/05-silent-pixel-express.jpg)

- **视觉气质**：高精 16-bit 独立游戏冬夜美学，纯代码 Canvas 像素引擎与暖光辉光渲染。
- **核心玩法**：
  - 使用 `WASD` / 方向键、点击地面或移动端虚拟键操控红围巾像素小人在落雪广场漫游；
  - **`[P]` 16×16 像素挂饰画板**：亲手绘制圣诞挂饰与祝福语，直接挂到广场圣诞树上（本地持久化保存）；
  - **复古圣诞电车巡游**、**热可可木屋特调**、**12 份隐藏礼盒寻宝**（集齐触发像素极光与烟花庆典）；
  - 内置 `8-BIT WINTER.MOD` Web Audio 芯片音乐电台（3 首原创曲目 + 动态频谱）。

---

### 3. 方案 6 · 圣诞口袋卡带机（`XMAS BOY '96`）
路由：`/#/xmas-boy-96`

![XMAS BOY '96](./docs/concepts/06-xmas-boy-96.jpg)

- **视觉气质**：半透明磨砂冰晶探索版掌机（可见内部 PCB 电路与焊点）× 物理可插拔像素卡带。
- **核心玩法**：
  - **拖拽卡带插入顶部卡槽**（或双击快速切换），伴随卡扣音效与经典开机动画运行 4 款原生 `160×144` 像素微游戏：
    - `01 SNOWMAN`：像素雪人换装与名片生成；
    - `02 CAROL MIX`：4 通道 8-bit 圣诞颂歌节拍编曲机；
    - `03 GIFT DROP`：雪橇空投烟囱街机计分小游戏；
    - `04 STARLIGHT`（隐藏金卡带）：在标题界面输入 `↑ ↑ ↓ ↓ ← → ← → B A` 解锁；
  - 支持屏幕实体按键点击与键盘操控（方向键/`WASD`、`Z`/`X`、`Enter`、`Shift`），附复古说明书与 PNG 明信片导出。

---

### 4. 方案 7 · 冬夜记忆切片 · 3DGS（`SPLAT NOËL`）
路由：`/#/splat-noel`

![SPLAT NOËL](./docs/concepts/07-splat-noel.jpg)

- **视觉气质**：WebGL2 真各向异性 **3D Gaussian Splatting（3D 高斯泼溅）** 辐射场渲染，将暖光北欧木屋一角与边缘消散的金色星尘光斑封存在曜石黑虚空中。
- **核心玩法**：
  - 桌面端 13.2 万 / 移动端 8.4 万各向异性高斯椭球 + WebWorker 异步深度排序，入场星尘聚拢成屋；
  - **`SOLID ↔ CLOUD` 变形滑块**：实时在摄影级实景、发光油画光斑与星尘云之间平滑过渡；
  - 电影运镜分镜（`HEARTH` / `TREE` / `WINDOW` / `TABLE`）、3D 空间记忆钉、种下专属发光许愿星与空间环境音效；
  - **`DROP .SPLAT` 实拍扩展**：支持直接拖入或上传真实 `.splat` / `.ply` 3DGS 扫描文件实时预览，并可一键导出明信片 PNG。

---

## 快速启动

### 环境要求
- Node.js `>= 18`（本项目验证环境为 Node `v24`）

### 方式一：Windows 一键启动
双击项目根目录的 [`start-preview.bat`](./start-preview.bat)，将自动启动 Vite 开发服务器并打开默认浏览器。

### 方式二：命令行启动
```bash
# 安装依赖（国内网络建议附加镜像源）
npm install --registry=https://registry.npmmirror.com

# 启动本地开发服务（默认 http://localhost:5173/）
npm run dev
```

### 校验与构建
```bash
# TypeScript 严格类型检查
npm run typecheck

# 生产构建（输出至 dist/）
npm run build

# 预览生产构建产物
npm run preview
```

---

## 目录结构

```text
santa/
├── docs/
│   ├── concepts/           # 8 套方案高清概念效果图
│   ├── proposals.md        # 8 套圣诞主题创意策划集
│   └── web-proposal.md     # 8 套方案 Web 端完整产品与技术策划总案
├── public/
│   └── concepts/           # 展厅卡片缩略图资源
├── src/
│   ├── App.tsx             # Hash 路由与按需懒加载入口
│   ├── pages/
│   │   ├── Hub.tsx         # 统一展览大厅首页
│   │   └── Hub.css
│   └── experiences/
│       ├── types.ts        # 展厅与各方案共享接口契约
│       ├── archive94/      # 方案 2：零下二十度实验室
│       ├── pixelExpress/   # 方案 5：雪夜像素电车小镇
│       ├── xmasBoy96/      # 方案 6：圣诞口袋卡带机
│       └── splatNoel/      # 方案 7：冬夜记忆切片（3DGS）
├── start-preview.bat       # Windows 一键预览脚本
├── AGENTS.md               # 仓库 Git 提交约定
└── package.json
```

---

## 技术栈
- **框架与构建**：React 18 · TypeScript · Vite 6
- **图形与 3D**：Three.js · WebGL2 自定义 GLSL3 高斯泼溅着色器 · HTML5 Canvas 2D · WebWorker
- **音频与图标**：原生 Web Audio API 实时合成 · Lucide React

## 策划文档
除已实现的 4 套原型外，其余 4 套方案（极夜纸雕剧场、融雪玻璃工坊、午夜圣诞夜市、极光悬浮雪国岛 3DGS）的完整视觉概念与 Web 端产品规划均收录于：
- [docs/proposals.md](./docs/proposals.md)
- [docs/web-proposal.md](./docs/web-proposal.md)
