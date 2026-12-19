# 一乐面馆 · Late-Night Ramen Stall (Voxel Diorama)

> Copyright © 2026 karlmoriaty · [GitHub](https://github.com/karlmoriaty) · [Portfolio repository](https://github.com/karlmoriaty/3d-map-everywhere)

A voxel diorama of a late-night ramen stall on an old wooden pushcart indoors: a delivery scooter loops in for pickup, the noodle basket rises and falls, the chef pulls dough, lanterns hang from a bamboo jib, and customers and stray cats drift past — with four lighting moods and simulated night rain. Every model, texture, and particle is generated in code; Three.js r160 is embedded, so **it runs offline**.

> Live demo: <https://karlmoriaty.github.io/3d-map-everywhere/play/narutouzumaki-house/>

![Night panorama](./night-view.png?v=4)
![Stall close-up](./stall-closeup.png?v=4)
![Simulated night rain](./rain-view.png?v=4)
![Daytime](./day-view.png?v=5)

## Original prompt (Chinese)

> WebGL（Three.js r160，开发期可用 CDN，最终内嵌为单文件、断网可运行）创作一个体素微缩深夜拉面摊沙盘场景，输出为可直接在 Chrome 打开的单个 HTML 文件，不引用任何外部资源，全部几何体、材质、贴图使用代码生成，目标稳定 60FPS，杜绝物体穿模与越界。 场景载体：整套微缩深夜拉面摊摆放在室内旧木推车台面上，推车台面边角散落竹筷筒、酱油瓶、搪瓷碗、白瓷汤勺，第三人平视人眼高度视角观察整个沙盘。 拉面摊主体布局：完整深夜拉面摊，划分汤锅与煮面区、备料切配台、食客长凳与条桌、洗碗池与潲水桶、招牌灯箱与蓝布暖帘入口、后巷杂物角、路边人行道。 动态机械与摊位运转：多台体素设备与摊主持续作业，送面外卖摩托沿固定路线循环行驶，从摊位前取餐出发、穿过后巷驶向街口、在路口掉头折返、回到摊前熄火等单、接到新单再出发，循环往复；煮面篓在汤锅上原地往复起落，抓面下锅、沉入沸水、提起沥水、抖散装碗；拉面师傅在案板前持续抻面，取面团、双手抻拉、抖开、对折再抻、下锅、捞起、装碗递出；挂灯笼的长竹竿绕摊位横杆缓慢回转吊运，起吊新灯笼、平移对位、挂上横杆、空钩荡回；食客与流浪猫自由漫游，食客从街口走入、在菜单牌前驻足、落座长凳、吸面喝汤、起身离场，流浪猫沿桌脚与后巷慢悠悠游走、停下嗅闻、跳上啤酒箱打盹；汤锅上方排风扇持续旋转，暖帘随夜风摆动。 人物与细节：大量体素食客与摊主各司其职，有的拉面师傅在案板前抻面下锅、有的帮工在备料台切叉烧切葱花、有的食客坐在长凳上吸面喝汤、有的站着等位张望、有的举着手机拍照、有的收摊洗碗擦桌、外卖骑手在摊前取餐装箱；夜宵摊设置红灯笼串、蓝布暖帘、木招牌灯箱、塑料菜单牌、折叠长凳与条桌、啤酒箱、调料罐与酱油瓶醋瓶辣油、纸巾盒、一次性筷筒、潲水桶、煤气罐与软管、街边消防栓、路灯杆与架空电线、地面水洼与墙角烟头。 环境与昼夜系统：完整日夜循环，黎明薄雾、正午强光、黄昏逆光、夜晚灯火通明四套天色，默认停在深夜状态；夜晚汤锅上方吊灯、招牌灯箱、红灯笼串、后巷路灯、外卖摩托前照灯与摊位四周串灯、后巷住户窗户、街口信号灯向外发出暖黄与暖红辉光，照亮条桌与蒸腾的汤锅；汤锅蒸汽粒子缓缓上升飘散；按下空格键触发模拟夜雨，雨丝粒子斜落、地面与长凳湿滑反光、水洼泛起涟漪、灯光在湿地面拖出长条倒影，摊位照明亮度提升。 交互系统：鼠标拖拽环视相机，闲置时自动缓慢环绕场景；鼠标滚轮缩放视角，移动端支持双指缩放；鼠标点击推车台面前方实体控制旋钮：调节摊位运转速度与甩面煮面节奏、开关昼夜循环、切换汤锅蒸汽强度；按下空格键触发模拟夜雨，雨丝粒子斜落、地面湿滑反光，摊位灯光亮度提升。 技术要求：大量物体使用 InstancedMesh 实例化批渲染提升性能；自定义 shader 实现汤锅蒸汽粒子、灯光光晕与夜雨；所有运动物体做好碰撞约束与活动范围约束，不发生穿插穿模；全部拉面摊元素限定在沙盘推车台面范围之内，不会超出场景边界；静态体素按材质合并批渲染，重复食客与颗粒物实例化；全部随机数使用固定种子，每次打开画面完全一致；模拟时间与真实帧率解耦，低帧率下动作不变形；画质随帧率自适应；色彩丰富，体素方块颗粒质感明显，细节饱满。完成后请自查：所有运动物体在全时段模拟中与静态物及其他运动物体均无相交，且无元素越出沙盘边界。

## Highlights

**Scene and layout**

- An indoor wooden pushcart: spoked wooden wheels, handles, and bamboo chopstick holders, soy-sauce bottles, enamel bowls, and white porcelain spoons scattered on the counter edges — the whole diorama stays within the cart's counter surface
- Complete stall zoning: soup pot and noodle-boiling area (gas cylinder and hose, pendant lamp, exhaust hood with a rotating fan), prep and cutting counter, customer benches and table, washing sink and swill bucket, blue-cloth noren entrance, wooden signboard lightbox, red-lantern crossbar, plastic menu board
- Street detail: back-alley clutter (beer crates, rubbish bags, cigarette butts in the corner), roadside pavement, fire hydrant, lamp post with overhead wires, junction traffic light, crosswalk, ground puddles, lit windows and rooftop water tanks of the back-alley apartment block; the apartment-door corner (threshold step, doormat, potted plants, rental notice board, wooden shoe rack, cat bowl), rooftop life (clothesline with laundry, futon over the rail, Yagi antenna, planters, stair-house lamp), the south sidewalk's west end (red post box, old bicycle, planters, low street lamp) and road markings (lane edges, stop line, 徐行 slow marking, manhole and drain grate); the east service alley behind the side building (back door and lamp, AC outdoor units, gas meter, bins, old fridge, beer crates, mop bucket, boxes and alley wall lamps); the east building's east facade (roll-up shutter, staff side door with a lamp, lit and dim upper windows with a flower box, a small hanging 杂货 lightbox outside the upper window, 夜市杂货 lightbox and 杂货铺 vertical sign, eave cable, drain pipe and eave overhang)

**Dynamic machinery**

- The delivery scooter loops a fixed route: pick up at the stall, through the back alley, U-turn at the junction, back to the stall to park and wait; the rider dismounts, collects the order at the counter, and sets off again
- The noodle basket rises and falls over the pot in sync with the chef: grab the noodles, dunk, lift to drain, shake loose, plate
- The chef keeps pulling dough: take a piece, stretch with both hands, shake out, fold and stretch again, flick into the pot; finished bowls slide along the counter to the pass
- The bamboo lantern jib rotates slowly around the mast: hoist a new lantern, translate into position, hang it on the crossbar; after five are hung, take them down one by one and replace them, the empty hook swinging back
- Customers walk in from the junction, pause at the menu board, sit down to slurp noodles and soup, then leave; helpers slice chashu and spring onion, wash dishes, wipe tables, wait for a seat, or hold up a phone to take photos
- The stray cat wanders along table legs and the back alley, stops to sniff, hops up onto a beer crate in two stages to doze, then jumps down and resumes patrol

**Day-night and weather**

- A full day-night cycle: misty dawn, harsh noon, backlit dusk, and a brightly lit night — four moods, defaulting to a frozen deep night
- The city outside the window follows the clock: blue morning sky with pale clouds and glass-windowed towers, a low sunset over lit silhouettes at dusk, and a crescent moon with neon at night — three procedural canvases blended smoothly by sun height
- At night the soup-pot pendant, signboard lightbox, red lanterns, back-alley lamp, scooter headlight, string lights around the stall, residents' windows, and the junction signal all light up together, illuminating the table and the steaming pot
- Press Space for simulated night rain: slanting raindrops, ripples in the puddles, long streaked reflections on the wet ground, and brighter stall lighting
- Custom shaders handle steam particles, light halos, rain streaks, puddle ripples, and wet-ground light bands; the noren sways in the wind via vertex-shader displacement

**Interaction and performance**

- Drag to look around, scroll to zoom (two-finger pinch on mobile); the camera drifts slowly when idle, and ⌖ in the top-right resets the view
- Click the three physical knobs on the front of the cart (or the bottom buttons): stall speed and dough-tossing rhythm, day-night cycle on/off, steam intensity
- Every moving object is a deterministic f(t) animation; simulated time is decoupled from real frame rate so motion does not distort at low FPS; fixed random seeds make every load identical
- InstancedMesh batching (static voxels merged, character parts and particles instanced) plus adaptive quality, with live FPS shown in the UI

## Stack

| Dependency | Version | Purpose |
| --- | --- | --- |
| Three.js | r160 | WebGL rendering (embedded, runs offline) |
| Custom ShaderMaterial | — | Steam particles, rain streaks, puddle ripples, wet-ground light bands, light halos, noren sway |
| Node.js | built-in modules | `build.cjs` packages the single-file HTML; `audit-ramen.cjs` runs the full-period collision audit |

## Running

- Locally: double-click `preview.html` to open it in Chrome — no network, no build step.
- Live demo: see the link at the top.

To repackage the single file from source, or re-run the collision audit:

```bash
node build.cjs
node audit-ramen.cjs
```

## Collision and bounds self-check

`audit-ramen.cjs` uses OBB + SAT separating-axis tests across 1,921 sample points over the full 480.3-second cycle, checking 240 moving meshes against 433 static obstacles:

- **0 interpenetrations, 0 moving-vs-moving collisions, 0 out-of-bounds excursions** (see `collision-report.json`; all three lists are empty).
- Tolerances match the voxel-fitting approach; curved surfaces and thin rods use default bounding boxes and are not triangle-accurate.

## Layout

```
voxel-ramen-stall/
├── preview.html            # final single file (HTML + CSS + JS, Three.js r160 embedded)
├── shell.html              # page skeleton (UI overlay template)
├── core.ts                 # renderer, day-night lighting system, voxel batching infrastructure
├── room.ts                 # indoor pushcart, counter props, physical knobs
├── street.ts               # static diorama: road, stall, back alley, junction, buildings
├── machines.ts             # dynamic entities: scooter / noodle basket / chef / jib / people / cat
├── effects.ts              # steam, night rain, puddles, wet-ground light-band shaders
├── main.ts                 # camera, interaction, UI, adaptive quality, main loop, self-check hooks
├── three-r160.min.js       # Three.js r160 (embedded UMD source)
├── build.cjs               # single-file packaging script
├── audit-ramen.cjs         # full-period OBB collision audit (1,921 samples)
├── collision-report.json   # audit report (zero collisions, zero out-of-bounds)
├── night-view.png          # night panorama
├── stall-closeup.png       # stall close-up
├── rain-view.png           # simulated night rain
└── day-view.png            # daytime
```
