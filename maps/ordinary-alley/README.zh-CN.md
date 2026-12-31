# 南后街 · Nanhou Street


> 版权所有 © 2026 karlmoriaty · [GitHub](https://github.com/karlmoriaty) · [作品集仓库](https://github.com/karlmoriaty/3d-map-everywhere)

福州三坊七巷南后街的交互式三维文化导览，基于 Three.js 和真实 OpenStreetMap 街巷、建筑平面轮廓。白墙、瓦顶、窗棂、山墙和树木为风格化建模，并非摄影全景或测绘级实景模型。

在线预览：<https://karlmoriaty.github.io/3d-map-everywhere/play/ordinary-alley/>

## 主生成提示（原文）

> 根据网上的地图，实现一个3D的三坊七巷旅游全景图，要求可以交互、滚轮缩放，点击某个地点后，可以自动飞过去。

## 功能亮点

- 真实 OpenStreetMap 街巷与建筑平面轮廓：901 个建筑、107 段道路、294 个庭院内孔、20 个导览地点。
- 3D 白墙黛瓦古厝沙盘：道路、水体、公园、院落、马鞍墙、屋脊、窗棂、树木和街灯形成可读的街区层次。
- 支持左键拖拽旋转、右键拖拽平移、滚轮缩放，点击景点标签或左侧目录后相机平滑飞行。
- 支持景点搜索、名人故居/文化古迹/街巷筛选、3D/俯瞰视角、朝北、标签显隐和日夜切换。
- 内置五站空中漫游，可暂停、继续、手动跳转下一站或结束漫游；移动端支持触控操作。
- 所有近似坐标会显示“位置示意”，页面保留 © OpenStreetMap contributors 和 ODbL 许可入口。

## 展示图

![日间爱心树与白墙黛瓦](./images/cover.jpg?v=5)
![日间坊巷鸟瞰](./images/detail-aerial.jpg?v=5)
![俯瞰青石黛瓦](./images/detail-topdown.jpg?v=5)
![月夜灯火与爱心树](./images/detail-night.jpg?v=5)
![月夜坊巷灯火](./images/detail-night-lanes.jpg?v=5)

## 技术栈

| 依赖 | 版本 | 用途 |
| --- | --- | --- |
| Three.js | 0.180.x | 3D 场景、建筑建模、轨道相机和标签投影 |
| Vite | 6.x | 开发服务器和静态构建 |
| JavaScript / CSS | ES modules | 导览交互、响应式界面和程序化材质 |

## 运行与部署

需要 Node.js 20.19+ 或 22.12+。

```sh
npm install
npm run dev
```

以终端输出的本地地址为准。端口被占用时，Vite 会自动使用下一个端口。

```sh
npm run build
npm run preview
```

`dist/` 可部署到静态网站服务的根目录。地图数据、程序生成的材质和图标随项目打包，运行时不依赖第三方地图 API、在线字体或密钥。首次安装依赖需要网络。

GitHub Pages 直接托管提交后的 `dist/`：

```sh
npm ci
npm run build
```

在仓库根目录执行 `python3 -m http.server 8123` 后访问 `/sanfang-qixiang-atlas/dist/`，也可以使用 `npm run preview` 检查构建产物。

## 交互

- 左键拖拽旋转，右键拖拽平移，滚轮或工具栏缩放；触屏支持单指旋转、双指缩放和平移。
- 点击地图标签或景点目录，镜头平滑飞往对应地点并展示介绍。
- 按名称、街巷、地址或介绍内容搜索，可筛选名人故居、文化古迹和街巷。
- 支持三维/俯瞰视角、朝北、恢复全景、标签显隐及日夜切换。
- 五站空中漫游支持暂停、继续、下一站及结束；直接拖动地图会暂停漫游。
- 地图获得键盘焦点后，方向键平移，`+` / `-` 缩放，`Home` 恢复全景；`/` 搜索，`Esc` 关闭详情。
- 适配桌面、手机竖屏和低高度横屏，尊重系统的减少动画偏好。

## 数据及精度

使用 WGS84 坐标。街区原点为 `[119.2916, 26.085]`，场景 x 向东、z 向南，单位为米。901 个建筑轮廓、107 段道路及 294 个庭院内孔来自保存的 OSM 快照；20 个导览地点含逐点来源和精度标识。

小黄楼、二梅书屋及光禄吟台使用相应街段附近的近似位置，详情标注“位置示意”。虚线路线表示参观顺序，不提供实地步行导航。建筑高度、屋顶形式与装饰不是测绘数据。

完整来源和许可见 [sources.md](sources.md)。地图数据 © OpenStreetMap contributors，遵循 ODbL。

已验证：`npm run build`、生产静态资源加载、桌面/竖屏/低高度横屏布局、滚轮缩放、拖拽旋转、搜索筛选、点击飞行、俯瞰与日夜切换、空中漫游控制。

## 结构

- `src/main.js`：导览界面、相机飞行、交互、路线与标签投影。
- `src/district.js`：建筑轮廓建模、庭院、屋顶、实例化装饰与道路。
- `src/style.css`：响应式布局与视觉样式。
- `public/data/map.geojson`、`places.json`：随站点部署的地图数据。
- `public/data/osm-source.xml`、`prepare_map.py`：原始数据与转换脚本。
- `dist/`：GitHub Pages 使用的静态构建产物。

重新生成 GeoJSON：`python public/data/prepare_map.py`。更换地图范围后需要同步来源文档和 README 中的数据数量。

## 写实画面与素材移植

场景改用 HDR 写实渲染管线：`src/ultra/pipeline.js` 将场景渲染到带深度纹理的 HDR MSAA 目标，依次经过 GTAO（移植自 Minecraft 光影包 Photon）、景深（移植自 Orion）、AgX 色调映射与泛光合成（Ultra-Water 引擎），由烘培的 Hillaire 大气天空立方体贴图提供背景、雾色与环境光照。日间为暖阳灰瓦；夜间切换为月夜，屋檐窗格与灯笼自发光在泛光下呈现灯火，夜景曝光随镜头拉远自动补偿，保证全景与近景都清晰。

材质升级为 PBR：使用 Minecraft Java 资源包 xsrealism / xsrealism-pbr 的 1024–2048 px 贴图与法线、高光贴图，加工为黛瓦（`roof-*`）、青石板（`paving-*`）、粉墙（`plaster-*` 由石材质感提亮为石灰墙）、木构（`wood-*`）、台基与院墙（`stone-*`、`cobble-*`）、草地（`grass-*`）；树叶与树皮同样取自 xsrealism，以 alpha 镂空叶簇替换原来的纯色球簇，并为爱心树加上带黄花的树冠。建筑白墙沿墙面长度生成世界尺度 UV，屋顶随坡面铺设 0.3 m 级瓦片纹理；沿街立面增加了发光的木格窗与窗楣。贴图位于 `public/textures/`，加载逻辑在 `src/pbr.ts`。

进一步写实化：粉墙、黛瓦与青石板等 PBR 贴图以 1024 px 重新加工（雨痕、苔痕、瓦面色差、潮湿层次与更清晰的木纹），马鞍墙增加黛瓦压顶，屋顶按栋赋色，墙面用顶点色做出勒脚潮湿与檐下污渍渐变；沿街立面改为六格木窗棂并加木窗台；南后街增设老字号招幌、盆栽与石凳，夜间增加街灯暖光。画面清晰度方面：1× 屏幕以 1.25× 超采样渲染、最高支持 2× DPR，合成阶段加入轻度 unsharp mask，树叶用 alpha-to-coverage 抗锯齿，各向异性过滤提到 16×。性能方面，阴影贴图只在日夜切换时重绘；自适应分辨率只作为兜底（连续两个慢帧窗口才降档，最低保留基准的 85%，始终保留 4× MSAA），保证画面不会被明显降采样。

几何写实化：屋顶不再是一块平面，而是沿进深做举折凹曲线（每坡分六带裁剪贴地），檐口伸出瓦坡与深色封檐板，屋脊两端加翘角；马鞍墙提供曲线与叠涩阶梯两种轮廓并各自带瓦压顶；南后街沿街立面加入木柱、腰檐、木板铺面、双扇嵌板木门与带竹骨纹理的纸灯笼，二层增设木腰线与花格窗；其余墙面门洞配石门楣与台阶。院落前墙以瓦顶门楼收口，树木用噪声位移树冠并叠加 alpha 镂空叶片卡片，爱心树树冠外圈加一圈花叶卡片。

第三方光影/资源包来源与许可见 `src/ultra/THIRD_PARTY_NOTICES.md`（Photon、Orion、Ultra-Water、xsrealism、xsrealism-pbr；jg-rtx 与 Shaderpack-Vanilla-PT 因许可证不兼容仅作参考，未拷贝代码或素材）。

## 爱心树与实景照片

新增南后街爱心树独立模型：心形双叶树冠、分叉树干、板根与气根，点击可飞往近景。树位为街段示意定位。

20 个地点的详情均配有 Wikimedia Commons 实景照片，点击可放大查看；支持滚轮及按钮缩放（100%–400%）、放大后拖动、重置、Esc 或关闭按钮返回详情。图片随站点部署，手机端保留完整大图比例。

照片由各自作者按 CC BY-SA 授权，不属于代码的 MIT 许可范围。作者、来源、许可见 `public/data/photos.json` 与 [sources.md](sources.md)。发布版本仅做尺寸优化和 JPEG 压缩；景点预览为容器裁切。

- `src/heart-tree.js`：爱心树细节建模。
- `src/photos.js`：照片详情与可缩放查看器。
- `public/photos/`：20 张本地实景照片。


## TopoExport 布局比对

2026-09-23 已导出 Overture Buildings 2026 并按共同覆盖范围核对：原有 899 个轮廓匹配，新增 216 个不重叠轮廓，其中 63 个位于核心区。项目现有 1117 个建筑 Polygon（901 个 OSM + 216 个补充），保留原有 294 个庭院孔洞。

[查看对比图](comparison/building-comparison.png) · [方法、范围与许可](comparison/README.md)。新增轮廓是地图数据补充，未经实地测绘核实。
