**[▶ 在线试玩《白玉京 · 月下瑶光》](https://turbo1993.github.io/baiyu-jing/)**　无需登录，点开即玩

# 白玉京 · 月下瑶光　V4

> 天上白玉京，五城十二楼。　—— 李白《经乱离后天恩流夜郎忆旧游书怀赠江夏韦太守良宰》

一款可以离线游玩的 3D 修仙游戏。你可以在凌云桥上第一次引气入体，也可以直接御剑，沿瀑布飞出南天门，从蓬莱的水面一路升到昆仑的云顶。

**[下载离线游戏](https://github.com/Turbo1993/baiyu-jing/raw/refs/heads/main/白玉京.html)**　·　[玩家手册](玩家手册.md)　·　[全部源码与素材](https://github.com/Turbo1993/baiyu-jing/archive/refs/heads/main.zip)　·　[人物建模](sculpture/人物工程.md)

![白玉京卷首，月下天宫与凌云桥](preview/卷首.jpg)

## 先玩起来

**在线游玩**　打开 [白玉京](https://turbo1993.github.io/baiyu-jing/)，选「踏入仙途」开始修炼，或选「云游观景」直接御剑。

**离线游玩**　下载根目录的 [白玉京.html](白玉京.html)，用新版 Edge 或 Chrome 打开。如果看到 GitHub 文件页，点击右上方 **Download raw file** 下载后再双击。下载了整个 ZIP 的话，先解压，再打开根目录里的同名文件。

游戏已内嵌脚本、模型数据、贴图、字体和声音。游玩不需要联网、安装 Node.js 或启动服务器。浏览器需要支持 WebGL 和 `DecompressionStream('gzip')`。

| 想做什么 | 从哪里开始 |
| --- | --- |
| 看风景 | 选「云游观景」直接御剑。按 **C** 换视角，**H** 隐藏界面，**G** 可看帧率和切换画质 |
| 第一次修炼 | 选「踏入仙途」，取道号、选灵根，在凌云桥找到守阙剑灵。靠近按 **F** 问道，按 **X** 打坐，在莲心最亮时按 **空格** 纳气 |
| 飞往十二楼 | 首次精准纳气后按 **J** 起剑，**WASD** 飞行，**E** 升、**Q** 降、**V** 俯冲、**L** 落地。靠近剑碑和宝匣按 **F** |
| 营造洞府 | 先留一株承露玉髓，攒够 18 灵石，按 **B → 洞府 → 仙府** 建聚灵玉阵。随后开药圃、炼丹、精炼飞剑，搭配灵根与功法 |
| 试剑与破境 | 与五城仙灵交谈选「问剑」，或按 **T** 试剑熟悉落雷和结印。大境界圆满且道行蓄满后再正式迎劫 |

**遇到卡顿**时，按 **G** 改为「流畅」，优先观察转动视角和贴水疾飞时的帧率。若遇到启动提示，请确认下载的是完整 HTML，并检查浏览器是否支持硬件加速和 WebGL。

| 蓬莱城 | 御剑 | 入定 |
| --- | --- | --- |
| ![蓬莱城远景](preview/蓬莱城.jpg) | ![御剑穿行](preview/御剑.jpg) | ![莲心纳气](preview/入定.jpg) |

## 进度与存档

进度保存在当前浏览器的本地存储里，共有三卷，**不会随代码或 GitHub 账号同步**。换浏览器、换电脑、移动文件，或者从离线版切到本地开发地址前，请先备份。

1. 在原版按 **B → 问道与图录 → 存档**，分别为要保留的卷导出 JSON。
2. 在新版选择目标卷，点「导入存档」，核对道号和境界后确认。只替换选中的一卷。
3. 同一存储空间首次进入 V4 时，如果没有 V4 进度，游戏会尝试从 `baiyujing.cultivation.v2` 迁移到 `baiyujing.cultivation.v4`，保留原档。

[玩家手册](玩家手册.md) 还列出了三套流派的配装、五把飞剑的觉醒词条、各城问剑奖励、天象事件和六境天劫的应对方法。

## 本地开发

普通开发和回归检查只用 Node.js 内置模块，建议使用 Node.js 22。Three.js 随仓库提供，无需先运行 `npm install`。

```sh
git clone https://github.com/Turbo1993/baiyu-jing.git
cd baiyu-jing
node serve.cjs
```

打开 [http://127.0.0.1:4173](http://127.0.0.1:4173)。服务只监听本机，直接读取 [dist/](dist/) 中的源码。修改后刷新浏览器，按 **Ctrl+C** 停止服务。

### 源码导览

| 关注点 | 从这些文件读起 |
| --- | --- |
| 启动与交互 | [index.html](dist/index.html) 定义界面和脚本顺序，[experience.js](dist/experience.js) 分阶段装入场景并连接各系统 |
| 五城与云海 | [world.js](dist/world.js)、[imperial.js](dist/imperial.js)、[karst.js](dist/karst.js)、[garden.js](dist/garden.js)、[mist.js](dist/mist.js)、[mirror.js](dist/mirror.js) |
| 身法与御剑 | [footing.js](dist/footing.js)、[flight.js](dist/flight.js)、[rider.js](dist/rider.js)、[wind-silk.js](dist/wind-silk.js)、[skimming.js](dist/skimming.js) |
| 修炼、洞府与存档 | [chronicle.js](dist/chronicle.js) 管静态数据，[cultivation.js](dist/cultivation.js) 管进度和存档，[dao.js](dist/dao.js) 管丹药与天劫规则，[estate.js](dist/estate.js) 管洞府和坊肆 |
| 斗法与历练 | [combat.js](dist/combat.js)、[duel.js](dist/duel.js)、[tempest.js](dist/tempest.js)、[trials.js](dist/trials.js)、[quests.js](dist/quests.js)、[omen.js](dist/omen.js) |
| 面板与画质 | [scrolls.js](dist/scrolls.js)、[journal.js](dist/journal.js)、[game-ui.js](dist/game-ui.js)、[quality.js](dist/quality.js)、[detail-budget.js](dist/detail-budget.js) |

### 构建与检查

在仓库根目录运行。**请修改 `dist/` 中的源文件。** 根目录的 `index.html` 供 GitHub Pages 使用，`白玉京.html` 供离线下载。两者由同一次打包生成，直接编辑会在下次打包时被覆盖。

| 命令 | 作用 |
| --- | --- |
| `node checks/verify.cjs --read-only` | 不重写文件，运行 16 组检查，适合刚克隆完仓库时使用 |
| `node make-standalone.cjs` | 按入口声明的顺序打包脚本，内联样式和资源，同时生成线上入口与离线版 |
| `node checks/standalone.cjs` | 快速检查两份入口是否一致，以及启动流程、脚本顺序和内嵌资源 |
| `node checks/verify.cjs` | 重新打包并跑完整回归，覆盖存档迁移、洞府、战斗、天劫、人物、场景与飞行等 |

如果校验提示 `standalone is stale`，先检查本地修改和换行符，再用同一 Node.js 版本重新打包并检查。完整回归通过后，建议分别打开开发地址和离线 HTML，体验一次起剑、落地和打开存档面板。

### 美术与建模

- [卷首与天幕的美术说明](art-direction.txt) · [原画与制作记录](source-art/) · [预览图集](preview/)
- [六位角色的 Blender 工程](sculpture/白玉京·人物.blend) · [归云头部](sculpture/归云.blend) · [凌云桥玉栏](sculpture/yubi.blend) · [莲灯](sculpture/lotus.blend)
- [人物工程说明](sculpture/人物工程.md) 记录了 Blender 5.2 的重建和烘焙步骤。网页负责实时姿态、脚步和衣袂。修改静态工程后，需同步更新相应的生成脚本与网页数据。
- 只有更换 `dist/art/` 下的 JPG 或 PNG 母图时，才需要使用 [pack-art.cjs](pack-art.cjs) 和可选的 `sharp` 模块。该脚本会覆盖对应的 WebP 文件。完成后重新打包并检查。

![五城照影，六位人物的 Blender 静态造型](preview/六人合照·Blender.png)

## 仓库与许可

本仓库公开供查阅和下载，原仓库由 **Turbo1993** 维护。项目原创部分未附加开源许可证。第三方组件沿用各自的许可，详见 [Three.js · MIT](dist/vendor/THREE-LICENSE.txt) 和 [Ma Shan Zheng · SIL OFL](dist/art/OFL.txt)。
