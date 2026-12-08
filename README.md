# SANTA // Interactive Christmas Web Exhibition

一组跳脱传统“大红大绿”刻板印象的**高审美、强交互圣诞主题 Web 实验展厅**。  
项目包含 **14 套差异化圣诞策划总案与视觉概念稿**，并已内置 **8 套可直接在浏览器运行的独立互动原型**（通过统一展厅首页一键切换）。

| 编号 | 展厅名称 | 视觉流派 | 路由 | 核心交互亮点 |
| :---: | :--- | :--- | :--- | :--- |
| **02** | **NORTH POLE ARCHIVE '94** | 博朗工业 · 瑞士网格 · CRT | `/#/archive94` | 极地雷达播报 · 阻尼旋钮开关 · 可撕取热敏愿望小票 PNG |
| **05** | **SILENT PIXEL EXPRESS** | 高精 16-bit 独立像素 | `/#/pixel-express` | WASD/点地漫游 · 16×16 像素画板挂树 · 12 礼盒极光烟花 |
| **06** | **XMAS BOY '96** | 半透明探索版复古掌机 | `/#/xmas-boy-96` | 物理拖拽插拔卡带 · 4 款 `160×144` 微游戏（含隐藏金卡带） |
| **07** | **SPLAT NOËL** | WebGL2 真 3DGS 高斯泼溅 | `/#/splat-noel` | 13.2 万高斯实景↔星尘变形 · 空间记忆钉 · 支持拖入 `.splat`/`.ply` |
| **10** | **SILENT MONOLITH // 24.12** | 纯白建筑极简 · 单色光影 | `/#/silent-monolith` | WebGL 实时冬至日光超长投影 · 折面泛音 · 1200×1600 盲压贺卡 |
| **11** | **THE WINTER GAZETTE** | 先锋黑白半调网点出版 | `/#/winter-gazette` | 实时印刷校对放大镜 · 照片转黑白粗网点 · 定制《午夜头版》海报 |
| **13** | **SOLSTICE NOCTURNE** | 暗黑哥特 · 铜版蚀刻 | `/#/solstice-nocturne` | 光标冷银提灯照亮暗影 · 午夜青铜钟 12 响 · 暗黑冬至塔罗签 |
| **14** | **MONOLITH SPLAT // NOIR 3DGS** | 纯黑白银盐 3DGS 辐射场 | `/#/monolith-splat` | 12 万黑白高斯浮岛 · 正负片 3D 反相 · 暴雪吹散重组 · 拖入 `.splat` |

---

## 已上线的 8 套交互原型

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

### 5. 方案 10 · 建筑留白雪境（`SILENT MONOLITH // 24.12`）
路由：`/#/silent-monolith`

![SILENT MONOLITH // 24.12](./public/concepts/10-silent-monolith.svg)

- **视觉气质**：纯白美术馆折纸石膏雕塑 × 安藤忠雄斜射单色光影，极致克制的纯黑白灰建筑留白。
- **核心玩法**：
  - 实时 WebGL 软阴影雕塑（移动端无缝 Canvas 兜底），拖动底部 `09:00 — 23:59` 冬至日光时间标尺与预设时段（`DAWN / NOON / DUSK / MIDNIGHT`）实时旋转超长建筑投影并平滑过渡至午夜逆光剪影；
  - 轻掠几何折面触发微幅动态呼吸与 Web Audio 极简玻璃/钢琴泛音；
  - **`EMBOSS CARD`**：定制并导出 **1200×1600** 厚棉纸无色盲压（Blind Deboss）电子贺卡 PNG。

---

### 6. 方案 11 · 半调墨印圣诞报（`THE WINTER GAZETTE`）
路由：`/#/winter-gazette`

![THE WINTER GAZETTE](./public/concepts/11-winter-gazette.svg)

- **视觉气质**：先锋黑白独立艺术报，仅用再生纸白 `#EFECE4` 与浓黑油墨 `#111111`，双线瑞士分栏与粗网点版画。
- **核心玩法**：
  - **`P.01` 半调放大镜**：交互式印刷校对镜实时重采样网点，支持切换网屏角度（`15° / 45° / 75°`）、点距与抖动模式（`HALFTONE / BAYER / LINES`）以及反相底稿；
  - **`P.04` 雪暴抖动实验室**：拖拽卷起风雪涡流 + 3 段 Web Audio 午夜电台短曲；
  - **`P.08` 午夜头版排字机**：自由排写圣诞头版、选用内置版画或**上传本地照片实时转成黑白粗网点肖像**，一键导出严格双色 **1200×1600** 高清报纸海报 PNG。

---

### 7. 方案 13 · 哥特冬至圣殿（`SOLSTICE NOCTURNE`）
路由：`/#/solstice-nocturne`

![SOLSTICE NOCTURNE](./public/concepts/13-solstice-nocturne.svg)

- **视觉气质**：深渊黑 `#040406` × 铁银蚀刻哥特尖拱与玫瑰花窗 × 一缕克制干枯玫瑰血红火漆，暗黑浪漫高定仪式感。
- **核心玩法**：
  - **光标提灯探秘**：在近乎全黑的圣殿中移动冷银提灯，逐寸照亮蚀刻冬林、隐秘拉丁冬至铭文与幽鹿（可切换提灯/全景模式）；
  - **午夜青铜钟声**：点击或长按玫瑰花窗敲响带长尾混响的教堂青铜钟，银色声波涟漪震落雪尘，第 12 响触发午夜冬至蚀视觉高潮；
  - **暗黑冬至塔罗签**：从暗影抽取 3 张银线塔罗牌，翻牌盖印暗红火漆揭示 7 款原创蚀刻塔罗签之一，支持题签并导出 **1000×1600** 塔罗海报 PNG。

---

### 8. 方案 14 · 银盐高斯雪国（`MONOLITH SPLAT // NOIR 3DGS`）
路由：`/#/monolith-splat`

![MONOLITH SPLAT // NOIR 3DGS](./public/concepts/14-monolith-splat.svg)

- **视觉气质**：杉本博司黑白银盐摄影 × WebGL2 真各向异性 3D 高斯泼溅悬浮北欧尖顶教堂浮岛，零彩色污染。
- **核心玩法**：
  - 桌面端 12 万 / 移动端 7.2 万各向异性黑白高斯椭球 + 双 WebWorker 异步场景构建与深度排序；
  - **`POS / NEG` 正负片 3D 实时反相**：GPU 着色器一键将曜石黑暗房反转成纯白相纸墨黑负片；
  - **`[HOLD] SPLAT STORM` 吹散暴雪重组** + **`[PULSE] SCAN WAVE` 体积扫描银环** + **`SOLID ↔ CLOUD` 形态滑块**与胶片颗粒/曝光调节；
  - 支持拖入或上传真实 `.splat` / `.ply` 文件自动转为银盐黑白 3DGS 暗房模式，一键导出 **1600×1060** 银盐接触印相 PNG。

---

## 快速启动

### 环境要求
- Node.js `>= 18`（本项目验证环境为 Node `v24`）

### 方式一：Windows 一键启动
双击项目根目录的 [`start-preview.bat`](./start-preview.bat)，将自动启动 Vite 开发服务器并打开默认浏览器。

### 方式二：命令行启动
```bash
# 克隆仓库
git clone https://github.com/AbelWang324/2026-santa-celeweb.git
cd 2026-santa-celeweb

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
│   ├── concepts/              # 各方案高清概念效果图与黑白视觉稿
│   ├── proposals.md           # 8 套彩色/像素/3DGS 圣诞主题策划集
│   ├── web-proposal.md        # 8 套方案 Web 端完整产品与技术策划总案
│   └── monochrome-proposals.md # 6 套黑白与暗黑高阶审美策划案（方案 9–14）
├── public/
│   └── concepts/              # 展厅卡片缩略图资源
├── src/
│   ├── App.tsx                # Hash 路由与按需懒加载入口
│   ├── pages/
│   │   ├── Hub.tsx            # 统一展览大厅首页
│   │   └── Hub.css
│   └── experiences/
│       ├── types.ts           # 展厅与各方案共享接口契约
│       ├── archive94/         # 方案 2：零下二十度实验室
│       ├── pixelExpress/      # 方案 5：雪夜像素电车小镇
│       ├── xmasBoy96/         # 方案 6：圣诞口袋卡带机
│       ├── splatNoel/         # 方案 7：冬夜记忆切片（3DGS）
│       ├── silentMonolith/    # 方案 10：建筑留白雪境（纯白极简）
│       ├── winterGazette/     # 方案 11：半调墨印圣诞报（黑白出版）
│       ├── solsticeNocturne/  # 方案 13：哥特冬至圣殿（暗黑风）
│       └── monolithSplat/     # 方案 14：银盐高斯雪国（黑白 3DGS）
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
全部 14 套圣诞主题方案的视觉概念与 Web 端产品规划均收录于：
- [docs/proposals.md](./docs/proposals.md)
- [docs/web-proposal.md](./docs/web-proposal.md)
- [docs/monochrome-proposals.md](./docs/monochrome-proposals.md)
