# 奇迹再现 · Sagrada Família Construction Timeline

> Copyright © 2026 karlmoriaty · [GitHub](https://github.com/karlmoriaty) · [Portfolio repository](https://github.com/karlmoriaty/3d-map-everywhere)

A procedural 3D architectural showcase based on the Sagrada Família in Barcelona. It opens in blue-hour night; you can follow the main elements growing along an 1882–2026 timeline, or inspect the full plan including all 18 towers.

[Live demo](https://karlmoriaty.github.io/3d-map-everywhere/play/great-miracle/) · [Single-file source](./index.html)

## Features and interaction

- 3D geometry for the Nativity, Passion, and planned Glory façades, the nave, apse, ambulatory, central tower group, and apostle towers.
- Perforated stone ribs, angled louvers, tracery, stained glass, summarised sculpture groups, coloured tower crowns, and fruit finials.
- A year-by-year slider from 1882 to 2026, key milestone nodes, construction-history playback, and unbuilt outlines.
- Daylight and blue-hour night, with architectural uplighting, glowing stained glass, soft tower-crown light, and park lighting changing together.
- Drag to orbit, scroll to zoom, right-drag to pan, click a building to focus, preset close-ups, and one-click reset to panorama.
- Touch: one-finger rotate, two-finger zoom and pan; manual control stops the auto-orbit.
- On-demand rendering while static, cached static shadows, and merged or instanced repeated parts.
- 1024px ashlar stone & bump with baked vertex weathering (ground grime, soffit occlusion, rain streaks); the surroundings add pastel Eixample perimeter blocks, far city belts, Collserola hills, boulevard plane trees and lamps, twin forecourt medallions, a fountain pool with lily pads, info boards and varied visitors.

Shortcuts: `D` daylight, `N` blue hour, `O` auto-orbit, `R` reset panorama, Space to play or pause the construction history. With the timeline focused, the arrow keys step year by year.

## Gallery

![Blue-hour panorama](./images/cover.jpg?v=2)
![Daytime panorama](./images/detail-day.jpg?v=2)
![Nativity façade](./images/detail-nativity.jpg?v=2)
![Central towers](./images/detail-central.jpg?v=2)
![Blue-hour façade](./images/detail-night.jpg?v=2)

## Running and stack

`index.html` contains the complete HTML, CSS, JavaScript, modelling, and interaction code. Nothing to build, and it does not load a ready-made Sagrada Família model. Three.js and its addons (OrbitControls, BufferGeometryUtils) are inlined, and fonts use a system stack, so the page runs fully offline.

With a network connection, open `index.html` directly in a modern Chrome or Edge that supports WebGL 2, or run from the repository root:

```sh
python -m http.server 8000
```

Then visit <http://localhost:8000/sagrada-familia/>.

## History, verification, and limits

"2026" refers to the external completion of the Jesus Tower; construction on the whole basilica continues. The "full plan" view shows the design vision, including the Glory façade and its towers — it does not mean everything was finished in 2026, nor does it promise a final completion date for the whole church.

The timeline follows published milestones; growth between stages uses indicative interpolation. Proportions and main structure follow public sources; individual statues, ornament, and some roof elements are summarised procedural reconstructions, not survey models. The surrounding blocks, park, and pool are an artistic environment design.

Checked in Chromium: opening the file locally, default blue-hour and loading states, day/night switching, timeline and full plan, auto-orbit and manual takeover, preset close-ups, click focus, zoom and pan, window resizing, and mobile layout. The central-tower preset keeps headroom for the cross. Static states were verified not to redraw continuously; this is not a performance guarantee for all devices.

Sources:

- [Official construction history](https://sagradafamilia.org/en/history-of-the-temple)
- [Official note on the Evangelist towers](https://sagradafamilia.org/en/-/la-sagrada-familia-culminara-a-finals-d-any-les-torres-dels-evangelistes-marc-i-lluc)
- [Official Jesus Tower and cross construction log](https://blog.sagradafamilia.org/en/phases-construction-jesus-tower/)

## Original prompt (Chinese)

```text
请使用 HTML、CSS、JavaScript 和 Three.js，制作一个可以在浏览器中直接运行的「巴塞罗那圣家堂」3D 建筑展示页面，并支持通过时间线选择建造年份、动态展示对应建设阶段的项目。

目标是尽可能真实、完整、精细地复刻圣家堂，呈现其宏伟的哥特式/自然主义建筑气势、复杂的建筑结构与精美细节，同时通过高品质的环境设计和昼夜光照，打造一件具有视觉震撼力的三维建筑艺术作品。

建筑还原

以真实的巴塞罗那圣家堂为原型，可进行自主搜索和研究建筑照片及相关资料，准确理解其整体比例、实际结构与建筑特征（包括诞生立面、受难立面、荣耀立面、中央耶稣塔、各侧塔、后殿、中殿、飞扶壁、尖顶装饰等）。
尽可能高精度地复刻整座教堂，确保正面、侧面、背面和屋顶都具有完整精细的三维结构。具体构件、装饰细节及建模方式由你根据真实资料自主判断。

建筑细节

建筑应具有宏伟而准确的整体轮廓，以及值得近距离欣赏的丰富细节。重点表现真实的结构层次、精密装饰和石材质感，避免仅使用简单几何体粗略拼凑，或依靠平面贴图代替重要三维结构。

时间线建造展示（核心新增）

为建筑建立“建造年份”时间线，时间范围覆盖圣家堂真实建造历程（1882 年始建至今，并可延伸至预计完工年份 2026 年）。

每个建筑部件（如诞生立面塔楼、中央塔、后殿、中殿、荣耀立面、飞扶壁、尖顶等）都应关联一个“建造完成/出现年份”。

页面底部提供时间线滑块，用户拖动或点击年份节点时，场景中只显示截至该年份已经建成的建筑部分，未建成的部件隐藏或以半透明轮廓示意。

时间线应至少包含几个关键节点（如 1882 始建、1926 高迪逝世、1950 复工、1976 塔尖、2000 中央塔、2010 中殿、2026 完工），并允许用户自由选择任意年份。

切换年份时，建筑外观应平滑过渡或即时更新，清晰展示“从无到有、逐步生长”的建造过程。

场景与氛围

为教堂设计完整、精致且富有美感的周边环境。可以自由加入元素，使教堂自然融入一幅具有空间层次的三维景观。
不强制还原现实中的巴塞罗那街区，也不限定沙盘或其他展示形式。周边环境应增强整体艺术美感，但教堂始终是视觉中心。

日间、夜景与建筑照明

提供日间与夜景切换。
日间采用自然、明亮的阳光、合理的建筑阴影和精致的材质表现。
夜景应参考真实圣家堂的建筑照明，并注重建筑自身的灯光设计。
夜景以日落后不久的蓝调时刻为主要氛围。
通过合理布置形成丰富而自然的夜间视觉层次。
同时，周边环境也应具有协调的夜间照明，与教堂的灯光共同形成层次丰富、自然协调且具有空间纵深的完整夜景。整体氛围应庄严、华丽且富有艺术感染力。

镜头与交互

默认采用能完整展示教堂轮廓与周边环境的最佳斜前方视角，确保塔尖完整入镜。
支持鼠标拖动环绕、缩放、平移与一键恢复视角。
提供平滑的自动环绕展示、重要建筑部位的预设特写和点击聚焦功能，让观众既能欣赏全貌，也能靠近观察精密结构。
提供日间／夜景切换，确保建筑灯光和环境光照随模式正确变化。
时间线切换时，镜头可保持稳定，也可提供“按年份自动调整视角”的选项，但不得干扰用户手动控制。

页面设计与交付

3D 场景占据页面绝大部分区域，界面保持简洁留白、美观，仅展示必要的控制按钮（日/夜切换、视角恢复、自动环绕开关）以及时间线滑块和年份显示。
以 Three.js 代码建模为主，允许联网查阅资料、使用必要的开发库及适当的辅助素材，不需要下载安装独立三维建模软件，也不直接加载现成的完整圣家堂模型代替主要建模工作。
最终交付一个完整、可运行的单文件 HTML，可通过 CDN 加载必要依赖。

完成后检查建筑完整性、场景渲染、昼夜切换、夜间建筑照明、自动环绕及镜头控制、时间线切换逻辑与建造阶段展示的正确性，并修复明显问题。
禁止查看本机工作区的其他项目，或本机类似项目。
请将主要精力投入真实建筑的高精度复刻、复杂三维细节、整体场景美感、具有丰富层次和真实光源关系的建筑夜景，以及时间线驱动的建造过程展示。直接交付完整可运行的 HTML 文件。
```

## Follow-up request (Chinese)

```text
默认为蓝调，整体再对一下
```
