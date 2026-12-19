# 科隆教堂 · Cologne Cathedral (Kölner Dom) — 3D Architectural Showcase

> Copyright © 2026 karlmoriaty · [GitHub](https://github.com/karlmoriaty) · [Portfolio repository](https://github.com/karlmoriaty/3d-map-everywhere)

A single-file, high-detail 3D showcase of Cologne Cathedral (Hohe Domkirche St. Petrus / Kölner Dom), built with HTML, CSS, JavaScript, and Three.js. It follows the real building at true scale (1 unit = 1 metre) with Gothic stone detail, and places it in a scene with the cathedral plaza terrace, the Rhine waterfront, the Hohenzollern Bridge, and day / blue-hour architectural lighting.

## Generation notes

- **Model**: Gemini 4 Neon
- **Environment**: Antigravity IDE (single-file procedural modelling in Three.js `0.170.0`, verified by rendering in a real browser)

## Features

- **True-scale full-elevation reconstruction**:
  - The Latin-cross, five-aisle basilica follows the official dimensions (overall length ≈ 143.8 m, transept width 86.2 m, west façade width 61.6 m, twin spires 157.3 m, main ridge 61.1 m, crossing spire 109.1 m).
  - **West façade and the 157.3 m openwork twin spires**: a five-storey façade, three deeply recessed multi-order Gothic portals, a giant central six-light window with an openwork gable; four corner pinnacles (*Ecktürmchen*) transition into the truly perforated octagonal lantern stage at 97.25 m and the 51 m perforated diamond-lattice stone spire, with instanced 3D crockets (*Krabben*) along eight diagonal ribs and an 8.3 m double-tiered eight-petal finial cross (*Kreuzblume*) at the top.
  - **Five-aisle nave, transept, and east choir**: a forest of two-tiered openwork flying buttresses with open pinnacle tabernacles, Gerhard Richter's modern stained-glass window in the south transept, the verdigris copper crossing spire (*Dachreiter*) with a gilded Star of Bethlehem, and the seven-sided east altar, the semi-circular ambulatory, and the seven radiating polygonal chapels (*Kapellenkranz*).
  - **Procedural stone and metal materials**: procedurally generated weathered dark-grey Drachenfels trachyte, light warm Obernkirchen sandstone, carved limestone, and standing-seam lead roof textures, mapped with a world-space, uniformly scaled triplanar box UV projection; 1024px ashlar/lead canvases with lichen, patina and baked vertex-colour weathering (ground-level soot, soffit occlusion, damp patches).
- **Daylight and blue-hour architectural lighting**:
  - Daylight uses natural sun, soft shadows, and a high cirrus sky.
  - The blue-hour scene follows the real *Licht Kunst Licht* lighting concept: deep indigo twilight sky, an early star, multi-layer 2700 K warm-gold wall-grazing wash shaders, warm glow inside the openwork spires, light transmitted through stained glass, vintage cast-iron plaza lamps, and golden reflections on the Rhine, with a smooth day–night transition.
- **Surroundings and camera interaction**:
  - Includes the raised granite cathedral plaza (*Domplatte*) with running-bond paving, processional bands and a circular granite medallion, stone benches, planters, bollards and a ticket kiosk; a 1:1 replica of the finial-cross monument, human-scale walking silhouettes that avoid the furniture, mixed linden / chestnut / young-tree avenues with tree pits, gabled Rhineland town-house rows framing the plaza, the distant Rhine historic quarter skyline, the Rhine embankment, and the three-arch steel Hohenzollern Bridge crossing the river vertically.
  - Supports left-drag orbit, scroll zoom, right-drag pan, smooth auto-orbit, one-click view reset, six curated camera presets (`Full panorama`, `West façade and twin spires`, `Openwork spire`, `Flying buttresses and south transept`, `East choir`, `Plaza looking up`), and click-any-part smooth focus.

## Gallery

![Cologne Cathedral panorama](./images/cover.jpg?v=2)
![West façade & twin spires](./images/detail-west.jpg?v=2)
![Spire tips & openwork lantern](./images/detail-spires.jpg?v=2)
![Flying buttresses & south transept](./images/detail-south.jpg?v=2)
![Blue-hour night](./images/detail-night.jpg?v=2)

## Running locally

Three.js and its addons are inlined into the single file, so it runs fully offline. Serve the directory with any static HTTP server:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/index.html`.

## Original prompt (Chinese)

```text
请使用 HTML、CSS、JavaScript 和 Three.js，制作一个可以在浏览器中直接运行的「科隆大教堂」3D 建筑展示页面。

目标是尽可能真实、完整、精细地复刻科隆大教堂，呈现其宏伟的哥特式建筑气势、复杂的建筑结构与精美细节，同时通过高品质的环境设计和昼夜光照，打造一件具有视觉震撼力的三维建筑艺术作品。

具体要求：

1. 建筑还原

以真实的科隆大教堂为原型，可进行自主搜索和研究建筑照片及相关资料，准确理解其整体比例、实际结构与建筑特征。

尽可能高精度地复刻整座教堂，确保正面、侧面、背面和屋顶都具有完整精细的三维结构。具体构件、装饰细节及建模方式由你根据真实资料自主判断。

2. 建筑细节

建筑应具有宏伟而准确的整体轮廓，以及值得近距离欣赏的丰富细节。重点表现真实的结构层次、精密装饰和石材质感，避免仅使用简单几何体粗略拼凑，或依靠平面贴图代替重要三维结构。

3. 场景与氛围

为教堂设计完整、精致且富有美感的周边环境。可以自由加入元素，使教堂自然融入一幅具有空间层次的三维景观。

不强制还原现实中的科隆街区，也不限定沙盘或其他展示形式。周边环境应增强整体艺术美感，但教堂始终是视觉中心。

**4. 日间、夜景与建筑照明**

提供日间与夜景切换。

日间采用自然、明亮的阳光、合理的建筑阴影和精致的材质表现。

**夜景应参考真实科隆大教堂的建筑照明，并注重建筑自身的灯光设计**
夜景以日落后不久的蓝调时刻为主要氛围。
通过合理布置形成丰富而自然的夜间视觉层次。

同时，周边环境也应具有协调的夜间照明，与教堂的灯光共同形成层次丰富、自然协调且具有空间纵深的完整夜景。整体氛围应庄严、华丽且富有艺术感染力。

夜景应呈现庄严、华丽且具有艺术感染力的建筑夜景。

**5. 镜头与交互**

默认采用能完整展示教堂轮廓与周边环境的最佳斜前方视角，确保塔尖完整入镜。

支持鼠标拖动环绕、缩放、平移与一键恢复视角。

提供平滑的自动环绕展示、重要建筑部位的预设特写和点击聚焦功能，让观众既能欣赏全貌，也能靠近观察精密结构。

提供日间／夜景切换，确保建筑灯光和环境光照随模式正确变化。

**6. 页面设计与交付**

3D 场景占据页面绝大部分区域，界面保持简洁留白、美观，仅展示必要的控制按钮。

以 Three.js 代码建模为主，允许联网查阅资料、使用必要的开发库及适当的辅助素材，不需要下载安装独立三维建模软件，也不直接加载现成的完整科隆大教堂模型代替主要建模工作。

最终交付一个完整、可运行的单文件 HTML，可通过 CDN 加载必要依赖。

完成后检查建筑完整性、场景渲染、昼夜切换、夜间建筑照明、自动环绕及镜头控制，并修复明显问题。
禁止查看本机工作区的其他项目，或本机类似项目。
**请将主要精力投入真实建筑的高精度复刻、复杂三维细节、整体场景美感，以及具有丰富层次和真实光源关系的建筑夜景。直接交付完整可运行的 HTML 文件。**
```
