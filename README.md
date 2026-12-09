# Sweet Atlas · 甜味地理

直接用浏览器打开根目录的 `index.html` 即可离线演示。网页源码和静态资源在 `dist/`，开发入口为 `dist/index.html`。第一、二章在支持 WebGL 的浏览器中提供三维封面、镜头推进和地球仪，也可切换二维模式。

## 五章内容

- 序章恢复「可旋转星云版」的历史底图、浮雕标题、树桩蛋糕档案与原地旋转的黄铜地球仪。点击进入时由镜头推进再交接至第二章，空白区域的鼠标移动不驱动相机。
- 环球展厅以大西洋为默认视角，地球仪缓慢自转，可暂停、拖动、缩放、切换昼夜，也可搜索城市和国家飞行定位。二维地图可平移、缩放和点击国家。风味筛选为匹配国家填色，点开某国仍能查看其他国家的同风味分布。操作方式参考 [芝麻园地地球仪](https://zhimayuandi.com/tutorial/earth-globe/) 和 [Meowv 三维地球仪](https://meowv.com/tools/3d-globe/)。
- 数据分析分为地域分布和风味聚类。地域分布以四条统计带围绕世界地图，右侧为大洲构成和国家排行，下方为风味热力图和甜度分布，页底并排显示可横向滚动的风味矩阵和圆形词图。风味聚类包含 PCA 散点图、聚类画像雷达、原料相似度网络和各群代表风味点图。筛选支持双区域对照。
- 甜品星云用 287 款甜品的风味标签计算 Jaccard 相似度。三维力导向布局包含相似度引力、节点斥力、碰撞约束和星团中心引力。鼠标拖拽可旋转全景，滚轮缩放，也可开启或暂停自动旋转。节点位置在筛选时保持稳定，选中甜品后展开独立档案与相近甜品。样本量较大时节点统一使用低精度模型，保证帧率。
- 宿舍手册的索引可按冰箱、微波炉、明火、难度和风味筛选，也可跳转到本页食谱。甜度与难度散点图随食谱筛选更新，框选的分值范围与其他章节共享。各份档案标明工具、动手时间和静置时间，可展开食材清单与制作步骤。

## 主要文件

| 文件 | 职责 |
| --- | --- |
| `index.html`、`atlas.css`、`spatial.css`、`immersive.css` | 章节布局、二维视图和沉浸式界面 |
| `atlas.js`、`spatial-ui.js`、`immersive-ui.js` | 共享筛选、档案、抽屉、对比、过渡和二维降级入口 |
| `spatial-engine.js` | 共用 WebGL 渲染器、相机、射线拾取、画质和场景释放 |
| `immersive-cover.js`、`title-outlines.js`、`dist/art/campaign-*` | 历史封面、立体标题及镜头推进 |
| `immersive-globe.js`、`geographic-polish.css` | 全屏球体、二维地图与同风味变色 |
| `radial-analysis.js`、`silk-surfaces.js`、`radial-analysis.css`、`radial-charts.js`、`atlas-research.js` | 四轨曲面地图、分析专题、统计图形和下钻联动 |
| `nebula-space.js`、`nebula.js`、`nebula.css` | 三维力导向、透视投影、旋转、筛选和甜品档案 |
| `editorial-collections.js`、`editorial-collections.css` | 双甜品对比、甜品档案与宿舍手册 |
| `spatial-scenes.js`、`spatial-data-scenes.js` | 场景组件与共现网络 |
| `models-3d.js` | 甜品参数化网格、PBR 材质、近远景细节 |
| `geo-3d.js`、`globe-3d.js`、`map-data.js` | 经纬度、球面纹理、展开地图与样本弧线 |
| `data.js`、`expanded-data.js`、`world-data.js`、`DATA-SOURCES.md` | 数据、来源和评分口径 |
| `music.js` | 顶部导航栏的 Jingle Bells 背景音乐（WebAudio 实时合成，无外部音频文件） |

## 构建与校验

- `node tools/build-single.js`：把 `dist/` 的样式、脚本与 `dist/art/*.webp` 内联，重新生成根目录的单文件离线版 `index.html`。改动 `dist/` 后需要重跑一次。
- `node tools/check-data.js`：校验数据总量、国家与风味计数、大洲分布、重复 id、未知国家代码、未知风味标签和字段类型。
- 没有插画的新词条由 `atlas.js` 的 `dishGlyph()` 生成占位图（大陆配色圆盘加甜品名首字），不依赖额外图片文件。

## 来源与适用范围

- Three.js 0.160.1 由官方 npm 包固定版本分发，MIT 许可证随代码打包。没有外部三维资源请求。
- 地图采用 [Natural Earth 1:110m Admin 0 Countries](https://www.naturalearthdata.com/downloads/110m-cultural-vectors/110m-admin-0-countries/) v5.1.2 公共领域地理数据。地图精度受底图比例尺限制。
- 甜品模型为本项目制作的程序化模型。星云使用项目插画和渲染图。还原的封面资产沿用旧版原图，资产说明见 `COVER-ART.md`。
- 数字地球的陆地轮廓、地理定位和国界来自 Natural Earth。地貌纹理、海洋分层与薄云为程序绘制。
- 中文浮雕字以 Noto Serif SC 轮廓制作，字形授权见随源代码保留的 SIL Open Font 1.1 许可证。
- 287 条记录覆盖 161 个国家、6 个大洲与 68 个在用风味标签（标签字典共 71 个），其中 36 条为宿舍参考做法。数量、比例与共现描述本样本。弧线表示样本中共享风味的关系。
- 来源分两级：65 条早期策展记录附原始食谱链接；其余为按国家普查补充的概览型条目，标注文化背景、原料构成与简化做法，不附外链，界面显示为「概览条目」。
- 背景音乐旋律为公有领域作品 Jingle Bells（James Lord Pierpont，1857），由浏览器 WebAudio 实时合成，随页面打包，不引用第三方录音。
