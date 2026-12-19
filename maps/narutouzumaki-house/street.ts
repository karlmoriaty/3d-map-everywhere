const street: any = {
    build(ctx) {
        const { THREE, scene, geo, add_lamp, add_point } = ctx;
        const group = geo.group(scene);
        const C: any = {
            asphalt: 0x43474c, curb: 0x8b8579, paving: 0x9a938a,
            concrete: 0x8f887e, wood: 0x8a6a4a, wood_dark: 0x5d4632,
            wood_red: 0x8a3a2e, post: 0x6b4f38, tin: 0x7a4a3a, tin_dark: 0x5d3a2e,
            brick: 0x5d4a42, steel: 0x5d6a70, dark: 0x2a2622,
            cream: 0xe8dcc4, white: 0xf2ede2, red: 0xb03830, brass: 0xb08d4a,
        };
        const nc = this.nc = { no_collide: true };
        this.road_material = new THREE.MeshStandardMaterial({ color: C.asphalt, roughness: 0.95, metalness: 0.03 });
        this.pave_material = new THREE.MeshStandardMaterial({ color: C.paving, roughness: 0.93, metalness: 0.02 });
        this.alley_material = new THREE.MeshStandardMaterial({ color: 0x777068, roughness: 0.96, metalness: 0.02 });
        this.bulb_material = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });
        this.window_lit_material = new THREE.MeshBasicMaterial({ color: 0x8a5a2c });
        this.window_cool_material = new THREE.MeshBasicMaterial({ color: 0x6a7f9a });
        this.window_dark_material = new THREE.MeshStandardMaterial({ color: 0x1c2430, roughness: 0.3, metalness: 0.4 });
        this.traffic_red = new THREE.MeshBasicMaterial({ color: 0xff3b2a });
        this.traffic_green = new THREE.MeshStandardMaterial({ color: 0x143a28, roughness: 0.4 });
        this.traffic_yellow = new THREE.MeshStandardMaterial({ color: 0x3a3214, roughness: 0.4 });

        // —— 基座与地面分区 ——
        geo.box(group, 0, -1.35, 0, 30.2, 0.7, 20.9, 0x3a332c);
        geo.box(group, 0, -0.75, 0, 30, 1.0, 20.7, 0x463c33);
        geo.box(group, 0, -0.13, 0, 29.8, 0.3, 20.5, 0x57493c);
        geo.box(group, 0, 0.015, 0, 29.6, 0.06, 20.3, 0x6a5c4d);
        geo.box(group, 0, 0.03, 7.95, 29.6, 0.05, 2.4, this.road_material);
        for (let i = 0; i < 24; i++) geo.box(group, -14.4 + i * 1.25, 0.058, 7.95, 0.55, 0.008, 0.07, 0xd8c690, { shadow: false, ...nc });
        geo.cylinder(group, 2.0, 0.055, 8.5, 0.5, 0.012, 0x565a5e, 18, nc);
        geo.cylinder(group, 2.0, 0.06, 8.5, 0.34, 0.012, 0x61656a, 18, nc);
        geo.box(group, 8.3, 0.056, 6.85, 0.85, 0.014, 0.42, 0x3a3e42, nc);
        for (let i = 0; i < 5; i++) geo.box(group, 8.3, 0.063, 6.71 + i * 0.07, 0.79, 0.008, 0.03, 0x2e3236, { shadow: false, ...nc });
        for (let i = 0; i < 7; i++) geo.box(group, 11.9, 0.058, 6.98 + i * 0.33, 1.7, 0.008, 0.2, 0xcfc9ba, { shadow: false, ...nc });
        // 路面细节（第三轮）：两条车道边线 · 斑马线前停止线（北半幅）· 井盖 · 南侧排水篦 · 「徐行」字样
        for (const lz of [7.12, 8.88]) geo.box(group, -2.1, 0.057, lz, 24.6, 0.008, 0.075, 0xcfc9ba, { shadow: false, ...nc });
        geo.box(group, 10.72, 0.058, 7.5, 0.22, 0.008, 0.82, 0xcfc9ba, { shadow: false, ...nc });
        geo.cylinder(group, -8.8, 0.055, 8.3, 0.5, 0.012, 0x565a5e, 18, nc);
        geo.cylinder(group, -8.8, 0.06, 8.3, 0.34, 0.012, 0x61656a, 18, nc);
        geo.box(group, 4.6, 0.056, 8.99, 0.85, 0.014, 0.36, 0x3a3e42, nc);
        for (let i = 0; i < 5; i++) geo.box(group, 4.6, 0.063, 8.85 + i * 0.06, 0.79, 0.008, 0.03, 0x2e3236, { shadow: false, ...nc });
        geo.label(group, '徐 行', -6.4, 0.063, 8.42, 1.7, 0.6, { rx: -Math.PI / 2, background: '#43474c', color: '#d8d0bc', border: '#43474c', emissive: 0.02 });
        geo.box(group, 0, 0.075, 6.77, 29.6, 0.13, 0.16, C.curb, nc);
        geo.box(group, 0, 0.028, 6.05, 29.6, 0.05, 1.36, this.pave_material);
        for (let i = 0; i < 34; i++) geo.box(group, -14.6 + i * 0.87, 0.055, 6.05, 0.03, 0.006, 1.3, 0x7b756c, { shadow: false, ...nc });
        geo.box(group, 0, 0.028, 9.8, 29.6, 0.05, 1.3, this.pave_material);
        geo.box(group, 0, 0.075, 9.17, 29.6, 0.13, 0.16, C.curb, nc);
        for (let i = 0; i < 34; i++) geo.box(group, -14.6 + i * 0.87, 0.055, 9.8, 0.03, 0.006, 1.24, 0x7b756c, { shadow: false, ...nc });
        geo.box(group, 0, 0.025, -2.25, 29.6, 0.05, 3.0, this.alley_material);
        for (let i = 0; i < 5; i++) {
            geo.cylinder(group, -11 + i * 5.4 + rng.next() * 1.6, 0.052, -1.4 + rng.next() * 1.9, 0.4 + rng.next() * 0.5, 0.008, 0x5d564e, 14, nc);
        }
        geo.box(group, 0.5, 0.05, -0.95, 0.95, 0.014, 0.5, 0x4a463f, nc);
        for (let i = 0; i < 4; i++) geo.box(group, 0.5, 0.058, -1.13 + i * 0.12, 0.88, 0.008, 0.05, 0x3a362f, { shadow: false, ...nc });
        geo.box(group, -1.65, 0.028, 2.3, 9.7, 0.05, 6.1, 0x837a6e);
        geo.box(group, -1.65, 0.052, 0.85, 8.3, 0.012, 1.5, 0x6d6157, nc);
        geo.box(group, 5.25, 0.028, 2.3, 4.2, 0.05, 6.1, 0x867d70);
        geo.box(group, -10.85, 0.028, 2.3, 8.6, 0.05, 6.1, 0x837a6e);

        // —— 拉面摊主体 ——
        for (const [px, pz] of [[-6.15, 3.25], [2.85, 3.25], [-6.15, -0.35], [2.85, -0.35]]) {
            geo.cylinder(group, px, 2.3, pz, 0.14, 4.6, C.post, 8);
            geo.cylinder(group, px, 0.06, pz, 0.24, 0.12, C.wood_dark, 8);
            geo.beam(group, [px, 4.35, pz], [px + (px < 0 ? 0.5 : -0.5), 4.72, pz + (pz > 1.5 ? 0.4 : -0.4)], 0.05, C.post);
        }
        const roof = geo.group(group, -1.65, 4.9, 1.45);
        roof.rotation.x = 0.184;
        geo.box(roof, 0, 0, 0, 10.1, 0.16, 4.62, C.tin);
        for (let i = 0; i < 12; i++) geo.box(roof, 0, 0.1, -2.1 + i * 0.382, 10.1, 0.05, 0.3, i % 2 ? C.tin_dark : 0x6e4234);
        geo.box(roof, 0, 0.1, 2.28, 10.1, 0.09, 0.22, 0x8a5240);
        // 招牌灯箱
        geo.box(group, -1.9, 4.7, 3.45, 5.4, 0.7, 0.34, C.wood_dark);
        this.sign_back_material = new THREE.MeshStandardMaterial({ color: 0x241a14, roughness: 0.6, emissive: 0xff9a40, emissiveIntensity: 0.02 });
        geo.box(group, -1.9, 4.7, 3.3, 5.16, 0.5, 0.08, this.sign_back_material);
        this.sign_material = geo.label(group, '深 夜 拉 面', -1.9, 4.7, 3.24, 5.1, 0.62, { background: '#2a1810', color: '#ffd9a0', border: '#5d3a22', glow: '#ff9a40', emissive: 0.85 });
        geo.box(group, -1.9, 4.32, 3.45, 5.6, 0.1, 0.4, C.wood_dark);
        // 灯笼横杆与吊架
        for (const bx of [-2.1, 0.5]) geo.box(group, bx, 4.2, 3.82, 0.09, 0.36, 0.09, C.post, nc);
        geo.box(group, -0.8, 4.02, 4.2, 3.4, 0.09, 0.09, C.post, nc);
        for (let i = 0; i < 5; i++) geo.box(group, -2.0 + i * 0.6, 3.95, 4.2, 0.05, 0.12, 0.05, 0x3d332c, nc);
        // 串灯
        geo.beam(group, [-6.3, 4.42, 3.52], [-1.7, 4.27, 3.56], 0.025, 0x2e2a26, nc);
        geo.beam(group, [-1.7, 4.27, 3.56], [2.9, 4.42, 3.52], 0.025, 0x2e2a26, nc);
        for (let i = 0; i < 12; i++) {
            const t = i / 11;
            const bx = -6.3 + t * 9.2;
            const by = 4.42 - Math.sin(t * Math.PI) * 0.15;
            geo.box(group, bx, by - 0.09, 3.56, 0.1, 0.14, 0.1, this.bulb_material, { shadow: false, ...nc });
        }
        // 柜台
        geo.box(group, -1.7, 0.6, 2.14, 8.2, 1.14, 1.12, C.wood);
        geo.box(group, -1.7, 1.225, 2.16, 8.44, 0.13, 1.26, 0x9a7a56);
        geo.box(group, -4.1, 0.62, 2.66, 3.4, 1.1, 0.16, C.wood_red);
        geo.box(group, 1.4, 0.62, 2.66, 2.0, 1.1, 0.16, C.wood_red);
        geo.box(group, -1.0, 0.2, 2.7, 2.8, 0.4, 0.12, C.wood_dark);
        geo.box(group, -1.7, 1.3, 2.72, 8.44, 0.06, 0.1, 0x5d4632);
        geo.box(group, -3.2, 0.42, 2.3, 0.72, 0.62, 0.5, 0x7d6242);
        geo.box(group, -2.3, 0.38, 2.42, 0.8, 0.54, 0.44, 0x8a6f4e);
        geo.box(group, 0.2, 0.35, 2.35, 0.9, 0.5, 0.6, 0x6a5540);
        const jar_colors = [0xc0562e, 0x8a5a2e, 0x4a3628, 0x8a3a2e, 0xb08d4a];
        for (let i = 0; i < 5; i++) {
            const jx = -5.35 + i * 0.32;
            geo.cylinder(group, jx, 1.42, 2.42, 0.11, 0.32, jar_colors[i], 10);
            geo.cylinder(group, jx, 1.6, 2.42, 0.065, 0.06, C.wood_dark, 8);
        }
        geo.cylinder(group, -3.55, 1.45, 2.45, 0.14, 0.4, 0xb99a68, 10);
        for (let i = 0; i < 4; i++) geo.box(group, -3.55 + Math.sin(i * 1.7) * 0.06, 1.72, 2.45, 0.04, 0.28, 0.04, 0xd8b98a, { rz: Math.sin(i) * 0.14 });
        for (let i = 0; i < 3; i++) geo.cylinder(group, -2.9, 1.32 + i * 0.11, 2.6, 0.24, 0.1, C.white, 12);
        geo.box(group, -2.75, 1.32, 2.5, 0.4, 0.14, 0.3, C.cream);
        // 厨房后墙与置物架
        geo.box(group, -1.7, 1.8, 0.07, 8.2, 3.5, 0.15, 0x6a5138);
        for (let i = 0; i < 9; i++) geo.box(group, -5.6 + i * 0.95, 1.8, 0.075, 0.85, 3.4, 0.02, i % 2 ? 0x6f563c : 0x63492f);
        geo.box(group, -1.2, 2.2, 0.32, 3.4, 0.08, 0.5, C.wood_dark);
        for (let i = 0; i < 6; i++) geo.cylinder(group, -2.6 + i * 0.55, 2.42, 0.32, 0.13, 0.36, [0xb08d4a, 0x8a6a4a, 0x7d6242, 0xa8865a, 0x93744e, 0xb59058][i], 8);
        geo.box(group, -1.2, 2.85, 0.32, 3.4, 0.08, 0.5, C.wood_dark);
        for (let i = 0; i < 4; i++) geo.cylinder(group, -2.3 + i * 0.75, 3.05, 0.32, 0.11, 0.3, 0x8a6a4a, 8);
        geo.box(group, 1.6, 2.6, 0.3, 0.5, 0.7, 0.06, C.wood_red);
        geo.label(group, '本 日 份', 1.6, 2.85, 0.28, 0.42, 0.2, { background: '#8a3a2e', color: '#f2e2c4', border: '#8a3a2e' });

        // —— 汤锅与灶台 ——
        geo.box(group, -4.55, 0.52, 1.0, 1.9, 1.05, 1.1, 0x6e5142);
        for (let i = 0; i < 6; i++) geo.box(group, -5.4 + (i % 3) * 0.42, 0.28 + Math.floor(i / 3) * 0.42, 1.0, 0.4, 0.4, 1.14, i % 2 ? 0x7d5c4a : 0x63483a);
        geo.box(group, -4.55, 1.09, 1.0, 1.98, 0.1, 1.18, 0x4a4038);
        for (let i = 0; i < 16; i++) {
            const a = i / 16 * Math.PI * 2;
            geo.box(group, -4.55 + Math.cos(a) * 0.72, 1.56, 1.0 + Math.sin(a) * 0.72, 0.3, 0.95, 0.09, 0x4d4a45, { ry: -a });
        }
        geo.cylinder(group, -4.55, 2.05, 1.0, 0.78, 0.08, 0x5d5a54, 20, nc);
        geo.cylinder(group, -4.55, 2.09, 1.0, 0.7, 0.05, 0x6a675f, 20, nc);
        this.broth_material = new THREE.MeshStandardMaterial({ color: 0x7a4318, roughness: 0.3, emissive: 0x3a1c08, emissiveIntensity: 0.5 });
        geo.cylinder(group, -4.55, 1.78, 1.0, 0.68, 0.04, this.broth_material, 20, nc);
        for (const hx of [-5.42, -3.68]) geo.box(group, hx, 1.92, 1.0, 0.1, 0.1, 0.3, 0x3d3833);
        // 排风罩、烟囱、排风扇
        geo.box(group, -4.55, 3.82, 1.0, 2.4, 0.66, 1.5, 0x5d6468);
        geo.box(group, -4.55, 4.22, 1.0, 2.5, 0.16, 1.6, 0x4d5458);
        geo.box(group, -4.55, 4.9, 0.8, 0.72, 1.5, 0.62, 0x5d6468);
        geo.box(group, -4.55, 5.7, 0.8, 0.9, 0.14, 0.8, 0x4d5458);
        geo.box(group, -4.55, 3.42, 0.62, 0.5, 0.07, 0.5, 0x3d4448, nc);
        // 吊灯
        geo.beam(group, [-4.55, 3.48, 1.08], [-4.55, 3.1, 1.08], 0.03, 0x2e2a26, nc);
        geo.cylinder(group, -4.55, 3.04, 1.08, 0.3, 0.16, 0x3d4448, 10, nc);
        this.pot_bulb_material = new THREE.MeshBasicMaterial({ color: 0xffdca8 });
        geo.cylinder(group, -4.55, 2.9, 1.08, 0.1, 0.14, this.pot_bulb_material, 8, nc);
        add_lamp(-4.55, 2.95, 1.08, 0xffc27a, 1.0);
        add_point(-4.55, 3.0, 1.2, 0xffb46a, 55);
        add_lamp(-1.7, 4.35, 2.2, 0xffd9a0, 0.85);
        add_point(-1.7, 3.95, 2.3, 0xffc890, 48);
        add_lamp(-1.9, 4.62, 3.95, 0xffb070, 0.9);
        add_point(-1.5, 4.35, 4.0, 0xffa050, 34);
        // 备料切配台
        geo.box(group, 0.2, 0.55, 1.2, 3.0, 1.06, 1.0, 0x7d6242);
        geo.box(group, 0.2, 1.11, 1.2, 3.12, 0.08, 1.12, 0x9a7a56);
        geo.box(group, 0.25, 1.16, 1.2, 0.95, 0.06, 0.62, 0xd8cba8);
        geo.cylinder(group, -0.55, 1.28, 1.12, 0.19, 0.52, 0x9a6a42, 10, { rx: Math.PI / 2 });
        geo.cylinder(group, -0.28, 1.28, 1.12, 0.19, 0.03, 0xd8b088, 10, { rx: Math.PI / 2 });
        geo.box(group, 0.72, 1.2, 1.05, 0.3, 0.14, 0.24, 0x5d8a4a);
        geo.box(group, 0.7, 1.15, 1.32, 0.26, 0.06, 0.2, 0x6d9a52);
        geo.box(group, 1.35, 1.22, 1.35, 0.1, 0.2, 0.34, 0x3d4448);
        geo.box(group, 1.35, 1.32, 1.16, 0.05, 0.03, 0.4, 0xb8bec2, { rz: 0.15 });
        geo.box(group, -0.9, 1.24, 1.42, 0.36, 0.2, 0.28, C.cream);
        // 洗碗池（空心池体，南侧矮沿供取放，其余三沿高）
        geo.box(group, 2.25, 0.85, 0.78, 0.82, 0.3, 0.07, 0x7d857f);
        for (const [wx, wz, sx, sz] of [[2.25, 1.52, 0.82, 0.07], [1.88, 1.15, 0.07, 0.67], [2.62, 1.15, 0.07, 0.67]]) {
            geo.box(group, wx, 0.95, wz, sx, 0.42, sz, 0x7d857f);
        }
        for (const [wx, wz, sx, sz] of [[2.25, 1.52, 0.9, 0.1], [1.88, 1.15, 0.1, 0.84], [2.62, 1.15, 0.1, 0.84]]) {
            geo.box(group, wx, 1.19, wz, sx, 0.06, sz, 0x8d958f);
        }
        geo.box(group, 2.25, 0.76, 1.15, 0.72, 0.04, 0.66, 0x5d6560, nc);
        geo.beam(group, [2.62, 1.12, 0.72], [2.62, 1.62, 0.72], 0.06, C.brass);
        geo.beam(group, [2.62, 1.62, 0.72], [2.62, 1.62, 1.05], 0.05, C.brass);
        geo.cylinder(group, 2.62, 1.55, 1.05, 0.035, 0.12, C.brass, 8);
        geo.box(group, 2.25, 1.16, 0.68, 0.9, 0.06, 0.14, 0x8d958f);
        for (let i = 0; i < 3; i++) geo.cylinder(group, 1.72, 1.14 + i * 0.05, 1.35 - i * 0.02, 0.16, 0.035, C.white, 12);
        // 潲水桶
        geo.cylinder(group, 2.95, 0.4, 1.35, 0.34, 0.72, 0x5d6560, 12);
        geo.cylinder(group, 2.95, 0.78, 1.35, 0.36, 0.06, 0x4a5250, 12);
        geo.cylinder(group, 2.95, 0.86, 1.35, 0.14, 0.08, 0x3d4448, 8);
        geo.box(group, 2.95, 0.82, 1.7, 0.3, 0.05, 0.05, 0x3d4448);
        // 煤气罐与软管
        geo.cylinder(group, -5.95, 0.58, 0.6, 0.3, 1.12, 0x9a4a30, 12);
        geo.cylinder(group, -5.95, 1.2, 0.6, 0.12, 0.12, 0x3d3833, 8);
        geo.cylinder(group, -5.95, 1.3, 0.6, 0.05, 0.14, C.brass, 8);
        geo.box(group, -5.95, 0.06, 0.6, 0.56, 0.12, 0.56, 0x3d3833);
        const hose_points = [[-5.85, 1.16, 0.74], [-5.68, 0.6, 0.98], [-5.52, 0.35, 1.1], [-5.45, 0.42, 1.15]];
        for (let i = 0; i < hose_points.length - 1; i++) {
            geo.beam(group, hose_points[i], hose_points[i + 1], 0.05, 0x2e2a26, nc);
        }
        // 暖帘
        geo.beam(group, [-2.6, 1.8, 2.95], [0.6, 1.8, 2.95], 0.07, 0xb99a68, nc);
        this.noren_material = new THREE.MeshStandardMaterial({ color: 0x3d5a80, roughness: 0.9, side: THREE.DoubleSide });
        this.noren_material.userData.noren = true;
        for (let i = 0; i < 5; i++) {
            const strip = geo.mesh_box(group, -2.32 + i * 0.66, 1.28, 2.95, 0.56, 1.0, 0.03, this.noren_material, { shadow: false });
            strip.userData.noren = true;
            if (i === 2) geo.mesh_box(group, -1.0, 1.42, 2.93, 0.34, 0.34, 0.012, C.cream, { shadow: false });
        }
        // 菜单牌
        const menu = geo.group(group, 3.45, 0, 4.92);
        for (const lean of [-1, 1]) {
            const leg = geo.group(menu, 0, 0, lean * 0.22);
            leg.rotation.x = lean * 0.14;
            geo.box(leg, 0, 0.72, 0, 1.1, 1.44, 0.05, 0x2e3a44);
            geo.cylinder(leg, 0, 0.05, lean * 0.24, 0.04, 0.4, 0x2e3a44, 6, { rx: lean * 0.3 });
        }
        geo.cylinder(menu, 0, 1.47, 0, 0.035, 0.5, 0x2e3a44, 6, { rz: Math.PI / 2 });
        geo.label(menu, '拉面 850', 0, 1.08, -0.16, 0.98, 0.34, { background: '#1e2a33', color: '#ffe2b0', border: '#1e2a33', glow: '#ff9a40', emissive: 0.5 });
        geo.label(menu, '叉烧面 950', 0, 0.68, -0.16, 0.98, 0.3, { background: '#1e2a33', color: '#e8d8b8', border: '#1e2a33' });
        geo.label(menu, '啤酒 500', 0, 0.34, -0.16, 0.98, 0.3, { background: '#1e2a33', color: '#e8d8b8', border: '#1e2a33' });

        // —— 食客长凳与条桌 ——
        geo.box(group, -1.3, 1.06, 4.1, 6.6, 0.09, 1.0, 0x9a7a56);
        for (const lx of [-3.0, 0.4]) {
            geo.box(group, lx, 0.5, 4.1, 0.14, 1.0, 0.82, C.wood_dark);
            geo.box(group, lx, 0.97, 4.1, 0.3, 0.08, 0.9, 0x8a6a4a);
        }
        geo.box(group, -1.3, 0.3, 4.1, 3.9, 0.07, 0.12, C.wood_dark);
        for (const bz of [3.44, 4.76]) {
            geo.box(group, -1.3, 0.56, bz, 6.4, 0.08, 0.32, 0x8a6a4a);
            for (const lx of [-4.35, 1.85]) {
                for (const lean of [-1, 1]) {
                    geo.box(group, lx, 0.28, bz + lean * 0.13, 0.06, 0.62, 0.06, C.wood_dark, { rx: lean * 0.42 });
                }
            }
        }
        // 桌面陈设
        for (const [px, pz] of [[-3.3, 4.14], [1.5, 4.0]]) geo.cylinder(group, px, 1.13, pz, 0.09, 0.04, 0x5d3a2a, 10);
        for (const [px, pz] of [[0.95, 4.28], [1.05, 3.98]]) {
            geo.cylinder(group, px, 1.24, pz, 0.09, 0.26, 0x4a5a3a, 8);
            geo.cylinder(group, px, 1.39, pz, 0.035, 0.08, 0x8a8d7a, 8);
        }
        for (const [px, pz] of [[-4.15, 4.2], [1.62, 3.95]]) {
            geo.box(group, px, 1.2, pz, 0.34, 0.18, 0.24, C.cream);
            geo.box(group, px, 1.31, pz, 0.3, 0.05, 0.2, 0xd8cdb4);
        }
        geo.cylinder(group, -0.5, 1.16, 4.16, 0.08, 0.1, 0xb99a68, 8);

        // —— 后巷杂物角 ——
        const crate = (px, py, pz, ry) => {
            const c = geo.group(group, px, py, pz);
            c.rotation.y = ry || 0;
            geo.box(c, 0, 0.24, 0, 0.88, 0.48, 0.6, 0x7d5c38);
            for (const sx of [-0.3, 0, 0.3]) geo.box(c, sx, 0.24, 0.31, 0.24, 0.4, 0.03, 0x8a6a44);
            geo.box(c, 0, 0.4, 0, 0.9, 0.1, 0.62, 0x6a4c30);
            return c;
        };
        crate(-14.55, 0.02, -1.35, 0.12);
        crate(-14.55, 0.56, -1.35, -0.08);
        crate(-14.35, 0.02, -1.5, -0.2);
        crate(-13.4, 0.02, -2.3, 0.06);
        crate(-13.4, 0.56, -2.3, -0.05);
        for (const [bx, bz, s] of [[-12.95, -3.05, 1.0], [-12.6, -3.3, 0.7]]) {
            geo.box(group, bx, 0.3 * s, bz, 0.95 * s, 0.6 * s, 0.8 * s, 0x3a4148, { ry: rng.next() * 0.6 });
            geo.box(group, bx + 0.1 * s, 0.62 * s, bz, 0.5 * s, 0.16 * s, 0.5 * s, 0x454c54, { ry: rng.next() * 0.6 });
        }
        geo.box(group, -12.45, 0.5, -3.55, 0.06, 1.0, 0.7, 0x9a8a6a, { rz: 0.18 });
        for (let i = 0; i < 3; i++) geo.cylinder(group, -14.5 + rng.next() * 0.6, 0.09, -0.95 - rng.next() * 0.4, 0.09, 0.55, [0x4a5a3a, 0x8a5a2e, 0x5d6a70][i], 8, { rx: Math.PI / 2, rz: rng.next() });
        for (let i = 0; i < 14; i++) {
            geo.cylinder(group, -12.3 + rng.next() * 3.4, 0.062, -3.85 - rng.next() * 0.3, 0.025, 0.09, 0xd8cdb4, 6, { rx: Math.PI / 2, rz: rng.next() * 3, ...nc });
        }

        // —— 后巷居民楼 ——
        geo.box(group, 0, 3.4, -7.5, 30.2, 6.8, 5.8, C.brick);
        geo.box(group, 0, 0.35, -4.42, 30.2, 0.7, 0.34, C.brick_dark);
        geo.box(group, 0, 7.6, -7.5, 30.2, 0.2, 5.8, 0x4a4038);
        for (let i = 0; i < 10; i++) geo.box(group, -14.5 + i * 3.1, 6.2, -4.4, 0.3, 0.9, 0.12, C.brick_dark);
        const win_x = [-12.6, -9.4, -6.2, -1.4, 1.8, 5.0, 8.2, 11.4];
        for (let i = 0; i < win_x.length; i++) {
            for (const wy of [2.6, 4.9]) {
                const lit = (i * 2 + (wy > 3.7 ? 1 : 0)) % 3 !== 0;
                const win_mat = lit
                    ? ((i + Math.round(wy)) % 5 === 0 ? this.window_cool_material : this.window_lit_material)
                    : this.window_dark_material;
                geo.box(group, win_x[i], wy, -4.33, 1.7, 1.3, 0.06, win_mat, { shadow: false });
                geo.box(group, win_x[i], wy, -4.3, 1.86, 1.46, 0.05, C.brick_dark, { shadow: false });
                geo.box(group, win_x[i], wy, -4.3, 1.74, 1.34, 0.02, win_mat, { shadow: false });
                for (const bar of [-0.42, 0.42]) geo.box(group, win_x[i] + bar, wy, -4.29, 0.06, 1.36, 0.03, 0x3a322c, { shadow: false });
                if ((i + Math.round(wy)) % 3 === 0) {
                    geo.box(group, win_x[i] + 0.3, wy - 0.95, -4.22, 0.85, 0.5, 0.3, 0x8d958f);
                    geo.box(group, win_x[i] + 0.3, wy - 0.95, -4.06, 0.72, 0.4, 0.04, 0x5d6560);
                }
            }
        }
        geo.box(group, 4.5, 1.0, -4.35, 1.0, 2.0, 0.1, 0x3d3028);
        geo.box(group, 4.5, 2.1, -4.28, 1.2, 0.16, 0.3, 0x4a3c30);
        geo.box(group, 4.5, 1.2, -4.24, 0.7, 1.3, 0.04, 0x2a2018);
        geo.box(group, 4.28, 2.5, -4.24, 0.16, 0.24, 0.14, 0x3d4448);
        add_lamp(4.3, 2.42, -4.15, 0xffd9a0, 0.55);
        add_point(4.3, 2.35, -4.0, 0xffc890, 16, { range: 11 });
        geo.beam(group, [-9.5, 0.1, -4.25], [-9.5, 5.6, -4.25], 0.14, 0x6d655c);
        for (const py of [1.6, 3.4]) geo.box(group, -9.5, py, -4.18, 0.3, 0.08, 0.2, 0x6d655c);
        // 楼顶
        geo.box(group, -8, 8.6, -7.5, 2.0, 1.5, 2.0, 0x6d655c);
        geo.cylinder(group, -8, 9.6, -7.5, 0.9, 0.6, 0x5d6560, 12);
        for (const ax of [-2.5, 5.5, 10.5]) {
            geo.box(group, ax, 7.85, -6.3, 1.4, 0.6, 0.9, 0x8d958f);
            geo.box(group, ax, 7.85, -5.82, 1.2, 0.5, 0.05, 0x5d6560);
        }
        geo.box(group, 3.0, 7.75, -8.8, 0.1, 0.7, 0.1, 0x3d4448);
        geo.beam(group, [3.0, 8.1, -8.8], [3.9, 8.1, -8.8], 0.03, 0x3d4448);
        geo.beam(group, [-11.5, 7.62, -7.5], [12.5, 7.62, -7.5], 0.08, 0x6d655c);

        /* ---- 公寓楼顶生活带（第三轮）：晒衣绳 · 栏上棉被 · 八木天线 · 花盆 · 楼梯间门灯 ---- */
        {
            const roof = 7.7;
            // 楼梯间：小门 + 门头裸灯
            geo.box(group, -8, roof + 0.72, -6.46, 0.66, 1.28, 0.07, 0x4a3c30);
            geo.box(group, -8, roof + 1.38, -6.45, 0.82, 0.08, 0.1, 0x3a2f26);
            for (const dx of [-0.36, 0.36]) geo.box(group, -8 + dx, roof + 0.68, -6.43, 0.06, 1.3, 0.07, 0x3a2f26);
            geo.box(group, -7.92, roof + 0.68, -6.41, 0.05, 0.06, 0.04, 0xb99a68, { shadow: false });
            geo.box(group, -8, roof + 1.62, -6.44, 0.16, 0.2, 0.1, 0x2e2620);
            geo.box(group, -8, roof + 1.6, -6.38, 0.09, 0.12, 0.05, this.bulb_material, { shadow: false });
            add_lamp(-8, roof + 1.58, -6.32, 0xffd9a0, 0.7);
            add_point(-8, roof + 1.55, -6.1, 0xffc890, 14, { range: 9 });
            // 晒衣绳：两根铁管立杆（带斜拉线）+ 横杆 + 绳子 + 一排衣物
            for (const px of [-5.8, -1.6]) {
                geo.box(group, px, roof + 0.05, -5.35, 0.24, 0.1, 0.24, 0x55585a);
                geo.cylinder(group, px, roof + 0.8, -5.35, 0.035, 1.6, 0x5d6064, 8);
                geo.beam(group, [px, roof + 1.35, -5.35], [px, roof + 0.05, -5.86], 0.025, 0x4a4d50);
            }
            geo.beam(group, [-5.8, roof + 1.5, -5.35], [-1.6, roof + 1.5, -5.35], 0.045, 0x5d6064);
            geo.beam(group, [-5.78, roof + 1.38, -5.35], [-1.62, roof + 1.38, -5.35], 0.022, 0xd8cdb4);
            const line_y = roof + 1.36;
            const laundry = [
                [-5.22, 0.46, 0.62, 0xe8dcc4, 1],
                [-4.62, 0.52, 0.8, 0x9fb4c4, 0],
                [-4.02, 0.46, 0.6, 0x6f8aa8, 1],
                [-3.4, 0.42, 0.56, 0xb85442, 1],
                [-2.82, 0.44, 0.74, 0xe4c2c2, 0],
                [-2.26, 0.34, 0.44, 0xd8b868, 1],
            ];
            for (const [gx, gw, gh, col, shirt] of laundry) {
                geo.box(group, gx, line_y - gh / 2, -5.35, gw, gh, 0.035, col);
                geo.box(group, gx, line_y + 0.01, -5.35, 0.05, 0.08, 0.055, 0xb99a68, { shadow: false });
                if (shirt) {
                    geo.box(group, gx - gw / 2 - 0.08, line_y - 0.13, -5.35, 0.24, 0.12, 0.035, col, { rz: 0.5 });
                    geo.box(group, gx + gw / 2 + 0.08, line_y - 0.13, -5.35, 0.24, 0.12, 0.035, col, { rz: -0.5 });
                    geo.box(group, gx, line_y - 0.1, -5.33, gw * 0.34, 0.025, 0.012, 0xd8d0c0, { shadow: false });
                } else {
                    geo.box(group, gx, line_y - gh + 0.08, -5.331, gw * 0.96, 0.05, 0.012, 0xffffff, { shadow: false });
                }
            }
            // 南缘矮栏杆 + 对折搭在顶杆上的棉被
            const rail_z = -4.72;
            for (const px of [-0.4, 1.0, 2.4, 3.8]) {
                geo.box(group, px, roof + 0.03, rail_z, 0.16, 0.07, 0.16, 0x4a4d50);
                geo.cylinder(group, px, roof + 0.48, rail_z, 0.032, 0.95, 0x55585a, 8);
            }
            geo.beam(group, [-0.4, roof + 0.94, rail_z], [3.8, roof + 0.94, rail_z], 0.05, 0x5d6064);
            geo.beam(group, [-0.4, roof + 0.5, rail_z], [3.8, roof + 0.5, rail_z], 0.035, 0x55585a);
            geo.box(group, 1.7, roof + 0.62, rail_z + 0.065, 1.04, 0.86, 0.07, 0xdccfb8);
            geo.box(group, 1.7, roof + 0.66, rail_z - 0.065, 1.04, 0.78, 0.07, 0xcfc2ab);
            geo.box(group, 1.7, roof + 1.04, rail_z, 1.06, 0.07, 0.2, 0xd2c4ab);
            geo.box(group, 1.32, roof + 0.6, rail_z + 0.106, 0.07, 0.84, 0.012, 0xc98f96, { shadow: false });
            geo.box(group, 2.08, roof + 0.6, rail_z + 0.106, 0.07, 0.84, 0.012, 0x8fa6bd, { shadow: false });
            // 八木天线（斜向杆 + 横梁 + 五根振子 + 三根拉线）
            {
                const ant = geo.group(group, 7.6, roof, -5.25);
                ant.rotation.y = 0.35;
                geo.box(ant, 0, 0.05, 0, 0.26, 0.1, 0.26, 0x4a4d50);
                geo.cylinder(ant, 0, 1.0, 0, 0.032, 2.0, 0x505358, 8);
                geo.beam(ant, [-0.75, 1.72, 0], [0.85, 1.72, 0], 0.04, 0x55585c);
                for (const [ex, len] of [[-0.7, 1.0], [-0.35, 0.88], [0, 0.78], [0.35, 0.68], [0.7, 0.58]]) {
                    geo.box(ant, ex, 1.74, 0, 0.03, 0.03, len, 0x5d6064);
                }
                geo.beam(ant, [0, 1.86, 0], [-0.5, 0.05, 0.75], 0.02, 0x3d4044);
                geo.beam(ant, [0, 1.86, 0], [0.55, 0.05, 0.7], 0.02, 0x3d4044);
                geo.beam(ant, [0, 1.86, 0], [0.05, 0.05, -0.85], 0.02, 0x3d4044);
            }
            // 屋顶花盆 + 小木箱
            const roof_leaf = new THREE.IcosahedronGeometry(1, 1);
            const roof_pot = (px, pz, s) => {
                geo.cylinder(group, px, roof + 0.16, pz, 0.17, 0.32, 0x8a5236, 10);
                geo.cylinder(group, px, roof + 0.33, pz, 0.19, 0.06, 0x9a6040, 10);
                const m = new THREE.Mesh(roof_leaf, geo.get_material(0x41603b));
                m.position.set(px, roof + 0.58, pz);
                m.scale.set(0.26 * s, 0.24 * s, 0.26 * s);
                m.castShadow = true;
                m.receiveShadow = true;
                group.add(m);
            };
            roof_pot(4.3, -5.1, 1.0);
            roof_pot(5.55, -5.0, 0.8);
            roof_pot(-6.4, -5.55, 1.25);
            roof_pot(-7.05, -5.3, 0.8);
            geo.box(group, 4.85, roof + 0.12, -5.55, 0.56, 0.24, 0.36, 0x7d5c38);
            geo.box(group, 4.85, roof + 0.255, -5.55, 0.6, 0.04, 0.4, 0x6a4c30);
        }

        /* ---- 公寓立面做满（第二轮）：窗帘剪影 · 阳台 · 晾衣 · 腰线 · 雨水管 · 壁灯 · 招牌 ---- */
        this.curtain_material = new THREE.MeshBasicMaterial({ color: 0x5f3e20 });
        const curtain_side = [0x8a6a44, 0x7d6148, 0x94604c];
        // 窗帘剪影：亮窗里叠一条侧帘或整帘（Z 在玻璃与小竖棂之间）
        for (let i = 0; i < win_x.length; i++) {
            for (const wy of [2.6, 4.9]) {
                const lit = (i * 2 + (wy > 3.7 ? 1 : 0)) % 3 !== 0;
                if (!lit) continue;
                const full = (i * 3 + Math.round(wy)) % 5 === 0;
                const side = (i + Math.round(wy)) % 2 ? -1 : 1;
                if (full) {
                    geo.box(group, win_x[i] - 0.16, wy, -4.284, 0.92, 1.16, 0.008, curtain_side[i % 3], { shadow: false });
                } else {
                    geo.box(group, win_x[i] + side * 0.56, wy, -4.284, 0.5, 1.16, 0.008, curtain_side[i % 3], { shadow: false });
                    if (i % 3 === 0) geo.box(group, win_x[i] - side * 0.62, wy, -4.284, 0.32, 1.16, 0.008, curtain_side[(i + 1) % 3], { shadow: false });
                }
            }
        }
        // 腰线（两道横缝，让立面不是一块平板）
        for (const ly of [1.55, 3.75, 5.92]) geo.box(group, 0, ly, -4.5, 30.2, 0.1, 0.2, C.brick_dark, { shadow: false });
        // 雨水管 ×4
        for (const px of [-15.0, -4.7, 2.7, 13.9]) {
            geo.cylinder(group, px, 3.8, -4.45, 0.06, 6.6, 0x4a4038, 8);
            for (const py of [1.2, 3.1, 5.0, 6.8]) geo.cylinder(group, px, py, -4.47, 0.09, 0.08, 0x3a322a, 8, { shadow: false });
        }
        // 阳台：楼板 + 栏杆 + 晾衣（只放在没有空调外机的窗位）
        const cloth_cols = [0xd8d2c4, 0xc4553f, 0x4a6f9c, 0xd8b04a, 0x6a8a6a];
        for (let i = 0; i < win_x.length; i++) {
            for (const wy of [2.6, 4.9]) {
                if ((i * 2 + (wy > 3.7 ? 1 : 0)) % 4 !== 1) continue;
                if ((i + Math.round(wy)) % 3 === 0) continue;
                const bx = win_x[i];
                geo.box(group, bx, wy - 0.78, -4.05, 2.2, 0.1, 0.46, 0x7a6a58);
                geo.box(group, bx, wy + 0.27, -3.84, 2.24, 0.06, 0.06, 0x4a4038);
                for (let k = 0; k < 5; k++) geo.box(group, bx - 0.96 + k * 0.48, wy - 0.245, -3.84, 0.045, 0.93, 0.045, 0x4a4038);
                // 晾衣两件
                for (let k = 0; k < 2; k++) {
                    const ch = 0.34 + ((i + k + Math.round(wy)) % 3) * 0.1;
                    geo.box(group, bx - 0.45 + k * 0.78, wy + 0.24 - ch / 2 - 0.06, -3.88, 0.34 + (k % 2) * 0.12, ch, 0.03, cloth_cols[(i + k + Math.round(wy)) % cloth_cols.length]);
                }
                // 一盆绿植
                if (i % 2 === 0) {
                    geo.box(group, bx + 0.82, wy - 0.66, -4.03, 0.16, 0.14, 0.14, 0x6a4a3a);
                    geo.box(group, bx + 0.82, wy - 0.52, -4.03, 0.2, 0.16, 0.18, 0x4e6e42);
                }
            }
        }
        // 一层墙面小壁灯 ×3（暖光，照亮楼下与巷子）
        for (const lx of [-10.6, -2.6, 8.6]) {
            geo.box(group, lx, 1.72, -4.44, 0.18, 0.26, 0.12, 0x2e2620);
            geo.box(group, lx, 1.7, -4.36, 0.1, 0.16, 0.06, this.bulb_material, { shadow: false });
            add_lamp(lx, 1.68, -4.32, 0xffd9a0, 0.55);
            add_point(lx, 1.7, -4.15, 0xffc890, 12, { range: 9 });
        }
        // 大招牌「一乐公寓」+ 竖招牌「一乐楼」
        geo.box(group, 4.5, 3.78, -4.3, 3.8, 0.78, 0.08, 0x3a2418);
        geo.label(group, '一 乐 公 寓', 4.5, 3.78, -4.25, 3.56, 0.66, { background: '#3a2418', color: '#ffd9a0', border: '#5d3a22', glow: '#ff9a40', emissive: 0.6 });
        add_lamp(4.5, 3.78, -4.18, 0xffb060, 0.55);
        geo.box(group, -13.3, 5.5, -4.2, 0.72, 2.7, 0.16, 0x6a2a22);
        ['一', '乐', '楼'].forEach((ch, ci) => {
            geo.label(group, ch, -13.3, 6.45 - ci * 0.95, -4.1, 0.5, 0.58, { background: '#6a2a22', color: '#ffe2b0', border: '#6a2a22', glow: '#ff9a40', emissive: 0.5 });
        });
        add_lamp(-13.3, 5.5, -4.0, 0xff9a50, 0.5);

        /* ---- 公寓门口生活角（第三轮）：门槛石 · 脚垫 · 盆栽 · 招租告示板 · 木鞋架 · 猫碗 ---- */
        {
            const y0 = 0.045;
            // 门槛石（贴基座勒脚，不与墙体重叠）+ 门垫
            geo.box(group, 4.5, y0 + 0.055, -4.02, 1.5, 0.11, 0.42, 0x8a7d70);
            geo.box(group, 4.5, y0 + 0.114, -4.02, 1.54, 0.016, 0.46, 0x9a8d80, { shadow: false });
            geo.box(group, 4.5, y0 + 0.008, -3.56, 0.96, 0.028, 0.5, 0x5d4632);
            geo.box(group, 4.5, y0 + 0.024, -3.56, 0.86, 0.012, 0.4, 0x7d5c3f, { shadow: false });
            // 两盆高低错落的盆栽（低多边形叶团 + 零星小花）
            const leaf_geo = new THREE.IcosahedronGeometry(1, 1);
            const shrub = (px, pz, tall) => {
                geo.cylinder(group, px, y0 + 0.18, pz, 0.21, 0.36, 0x9a5a3a, 10);
                geo.cylinder(group, px, y0 + 0.385, pz, 0.23, 0.07, 0xa86a46, 10);
                geo.cylinder(group, px, y0 + 0.425, pz, 0.18, 0.02, 0x352a20, 10, { shadow: false });
                const blobs = tall
                    ? [[0, 0.88, 0, 0.22, 0.48, 0.22, 0x3f5f3a], [0.11, 0.62, 0.04, 0.19, 0.32, 0.19, 0x4c7040], [-0.1, 0.56, -0.05, 0.16, 0.27, 0.16, 0x35522f]]
                    : [[0, 0.68, 0, 0.29, 0.26, 0.29, 0x3f5f3a], [0.16, 0.6, 0.08, 0.2, 0.17, 0.2, 0x4c7040], [-0.14, 0.62, -0.08, 0.18, 0.16, 0.18, 0x486a3f]];
                for (const [bx, by, bz, sx, sy, sz, col] of blobs) {
                    const m = new THREE.Mesh(leaf_geo, geo.get_material(col));
                    m.position.set(px + bx, y0 + by, pz + bz);
                    m.scale.set(sx, sy, sz);
                    m.castShadow = true;
                    m.receiveShadow = true;
                    group.add(m);
                }
                const blooms = tall
                    ? [[0.05, 1.25, 0.03, 0.05, 0xf0d9a0], [-0.08, 1.08, 0.09, 0.045, 0xf0d9a0], [0.12, 0.98, -0.07, 0.05, 0xe8a0a0]]
                    : [[0.1, 0.85, 0.1, 0.05, 0xd05a44], [-0.14, 0.8, 0.02, 0.045, 0xd05a44], [0.02, 0.78, -0.16, 0.045, 0xe8a0a0]];
                for (const [bx, by, bz, s, col] of blooms) {
                    const m = new THREE.Mesh(leaf_geo, geo.get_material(col));
                    m.position.set(px + bx, y0 + by, pz + bz);
                    m.scale.setScalar(s);
                    m.castShadow = false;
                    group.add(m);
                }
            };
            shrub(3.55, -3.92, false);
            shrub(5.48, -3.92, true);
            // 招租告示板（挂门右侧墙面，避开 5.0 处二层窗框下沿）
            geo.box(group, 5.85, 1.34, -4.315, 0.78, 0.92, 0.06, 0x5d4632);
            geo.box(group, 5.85, 1.82, -4.3, 0.88, 0.05, 0.11, 0x3f3024);
            geo.box(group, 5.85, 0.86, -4.3, 0.88, 0.05, 0.11, 0x3f3024);
            geo.box(group, 5.97, 1.4, -4.276, 0.24, 0.26, 0.012, 0xe9dfc8, { rz: -0.04 });
            geo.box(group, 5.66, 1.44, -4.276, 0.2, 0.2, 0.012, 0xd9cdb2, { rz: 0.06 });
            geo.box(group, 5.92, 1.08, -4.276, 0.26, 0.2, 0.012, 0xe3d5b6, { rz: 0.02 });
            geo.box(group, 5.62, 1.08, -4.276, 0.16, 0.18, 0.012, 0xb84a36, { rz: -0.07 });
            geo.label(group, '公 寓 招 租', 5.85, 1.66, -4.272, 0.6, 0.16, { background: '#b03a2a', color: '#ffe8c8', border: '#7d2018', glow: '#ff9a40', emissive: 0.35 });
            // 木鞋架（两层放鞋 + 顶面鞋与藤篮）
            for (const sx of [-0.42, 0.42]) geo.box(group, 6.45 + sx, y0 + 0.31, -4.06, 0.05, 0.62, 0.34, 0x6b4f38);
            for (const sy of [0.21, 0.5, 0.63]) geo.box(group, 6.45, y0 + sy, -4.06, 0.94, 0.04, sy > 0.6 ? 0.36 : 0.34, sy > 0.6 ? 0x8a6a44 : 0x7d5c3a);
            for (const s of [-1, 1]) geo.box(group, 6.18 + s * 0.065, y0 + 0.70, -4.06, 0.1, 0.09, 0.27, 0x2e2a26, { ry: 0.05 * s });
            for (const s of [-1, 1]) geo.box(group, 6.17 + s * 0.06, y0 + 0.545, -4.05, 0.1, 0.045, 0.24, 0xd8cdb4, { ry: -0.04 * s });
            for (const s of [-1, 1]) geo.box(group, 6.55 + s * 0.06, y0 + 0.545, -4.05, 0.1, 0.045, 0.24, 0x9a4a3a, { ry: 0.05 * s });
            for (const [bx, col] of [[6.15, 0x3a3530], [6.33, 0x3a3530], [6.68, 0x4a3c30]]) geo.box(group, bx, y0 + 0.355, -4.06, 0.12, 0.25, 0.26, col);
            geo.box(group, 6.62, y0 + 0.745, -4.08, 0.28, 0.17, 0.24, 0xb99a68);
            geo.box(group, 6.62, y0 + 0.835, -4.08, 0.3, 0.025, 0.26, 0x9a7a52, { shadow: false });
            // 门口猫碗（和流浪猫对得上的一口饭）
            geo.cylinder(group, 3.32, y0 + 0.022, -3.48, 0.11, 0.045, 0x9a9d9a, 12);
            geo.cylinder(group, 3.32, y0 + 0.038, -3.48, 0.085, 0.02, 0x7a4a2a, 12, { shadow: false });
        }

        // —— 东侧楼与转角小店 ——（进深收至人行道以北，南脸朝向近人行道）
        geo.box(group, 11.2, 2.35, 2.8, 7.8, 4.5, 5.0, 0x6a5648);
        geo.box(group, 11.2, 4.7, 2.8, 7.9, 0.2, 5.1, 0x4a4038);
        geo.box(group, 7.28, 2.2, 2.8, 0.16, 4.2, 4.6, 0x5d4a3e);
        for (const wz of [1.2, 2.6, 4.0]) {
            geo.box(group, 7.26, 2.6, wz, 0.06, 1.1, 0.9, (wz * 7) % 3 < 2 ? this.window_lit_material : this.window_dark_material, { shadow: false });
            geo.box(group, 7.22, 2.6, wz, 0.04, 1.2, 1.0, 0x4a3c30, { shadow: false });
        }
        geo.box(group, 8.8, 1.5, 5.33, 2.2, 1.6, 0.1, this.window_lit_material, { shadow: false });
        geo.box(group, 8.8, 1.5, 5.35, 2.4, 1.8, 0.06, 0x4a3c30, { shadow: false });
        geo.box(group, 8.8, 2.5, 5.36, 2.6, 0.14, 0.6, 0x8a3a2e);
        geo.box(group, 12.2, 0.95, 5.28, 1.0, 1.9, 0.08, 0x2a2018);
        geo.box(group, 12.2, 2.0, 5.22, 1.3, 0.18, 0.4, 0x4a3c30);
        geo.label(group, '夜 市 杂 货', 8.8, 2.72, 5.38, 2.3, 0.26, { background: '#8a3a2e', color: '#ffe2b0', border: '#5d2a20' });
        for (const ax of [9.5, 12.5]) geo.box(group, ax, 5.0, 1.6, 1.3, 0.55, 0.9, 0x8d958f);
        geo.cylinder(group, 10.8, 5.3, 3.5, 0.8, 1.0, 0x6d655c, 12);
        geo.box(group, 14.0, 5.3, 1.0, 0.1, 0.9, 0.1, 0x3d4448);
        geo.beam(group, [14.0, 5.75, 1.0], [14.0, 5.75, 2.2], 0.03, 0x3d4448);
        // 自动贩卖机（近人行道东段，靠楼南墙）
        const vend = geo.group(group, 14.0, 0, 5.72);
        vend.rotation.y = 0;
        geo.box(vend, 0, 1.05, 0, 1.1, 2.1, 0.75, 0x8d3226);
        geo.box(vend, 0, 1.3, 0.39, 0.9, 1.3, 0.05, 0x1c2a38);
        for (let i = 0; i < 8; i++) geo.box(vend, -0.3 + (i % 4) * 0.2, 0.95 + Math.floor(i / 4) * 0.4, 0.42, 0.14, 0.26, 0.02, [0xc0562e, 0x4a7a5d, 0xd8c690, 0x8a5a2e][i % 4], { shadow: false });
        geo.box(vend, 0, 0.4, 0.4, 0.9, 0.3, 0.06, 0x2a3440);
        this.vend_material = new THREE.MeshBasicMaterial({ color: 0x9adfe8 });
        geo.box(vend, 0.35, 1.95, 0.41, 0.3, 0.12, 0.03, this.vend_material, { shadow: false });
        add_lamp(14.0, 1.7, 5.5, 0x9adfe8, 0.5);

        /* ---- 东侧小楼做满：二层亮窗 + 檐下小红灯笼串 + 外墙海报 + 空调 ---- */
        {
            const east_win = [[9.3, true, 0], [11.9, false, 0], [14.2, true, 1]];
            for (const [wx, lit, tone] of east_win) {
                const mat = lit ? (tone ? this.window_cool_material : this.window_lit_material) : this.window_dark_material;
                // 窗框在后（z=5.32），玻璃在前（5.35）—— 反过来会被实心窗框整块盖住
                geo.box(group, wx, 3.5, 5.32, 1.34, 1.06, 0.05, 0x3d2c22, { shadow: false });
                geo.box(group, wx, 3.5, 5.35, 1.22, 0.94, 0.04, mat, { shadow: false });
                if (lit) geo.box(group, wx - 0.3, 3.5, 5.372, 0.44, 0.93, 0.015, 0x8a6a44, { shadow: false });
            }
            // 小檐口 + 一排小红灯笼
            geo.box(group, 11.2, 3.02, 5.56, 7.8, 0.08, 0.52, 0x33261e, { shadow: false });
            this.east_lantern_material = new THREE.MeshBasicMaterial({ color: 0xe04a2c });
            for (const lx of [8.1, 8.75, 9.4, 12.9, 13.55, 14.2]) {
                geo.cylinder(group, lx, 2.86, 5.58, 0.012, 0.14, 0x2e2a26, 6, { shadow: false });
                geo.cylinder(group, lx, 2.7, 5.58, 0.145, 0.28, this.east_lantern_material, 10, { shadow: false });
                geo.cylinder(group, lx, 2.83, 5.58, 0.07, 0.05, 0x7d2018, 8, { shadow: false });
            }
            add_lamp(8.75, 2.7, 5.62, 0xff9a50, 0.5);
            add_lamp(13.55, 2.7, 5.62, 0xff9a50, 0.5);
            add_point(9.2, 2.65, 5.8, 0xffb060, 15, { range: 9 });
            add_point(13.4, 2.65, 5.8, 0xffb060, 15, { range: 9 });
            // 外墙海报/贴纸 + 空调外机
            const poster_cols = [0xd8c9a0, 0xbf9a6a, 0x9aa8b4];
            for (let pi = 0; pi < 5; pi++) {
                const px = 10.2 + (pi % 3) * 1.15 + (pi > 2 ? 1.4 : 0);
                geo.box(group, px, 1.55 + (pi % 2) * 0.35, 5.315, 0.52, 0.68, 0.02, poster_cols[pi % 3], { shadow: false });
            }
            geo.box(group, 13.1, 3.5, 5.18, 0.82, 0.46, 0.3, 0x8d958f);
            geo.box(group, 13.1, 3.28, 5.1, 0.5, 0.1, 0.12, 0x4a5250);
        }

        // —— 街口：信号灯、消防栓、电线杆与架空线 ——
        geo.cylinder(group, 11.9, 2.2, 9.7, 0.09, 4.4, 0x4a5250, 8);
        geo.cylinder(group, 11.9, 0.14, 9.7, 0.26, 0.28, 0x3d4448, 10);
        geo.box(group, 11.9, 4.25, 9.1, 0.1, 0.1, 1.3, 0x4a5250);
        geo.box(group, 11.9, 3.75, 8.55, 0.34, 1.0, 0.3, 0x2e3438);
        for (let i = 0; i < 3; i++) {
            geo.cylinder(group, 11.9, 4.05 - i * 0.3, 8.39, 0.1, 0.06, i === 0 ? this.traffic_red : i === 1 ? this.traffic_yellow : this.traffic_green, 10);
        }
        geo.box(group, 11.9, 3.2, 8.55, 0.26, 0.36, 0.2, 0x3d4448);
        geo.cylinder(group, 11.9, 2.9, 8.55, 0.12, 0.5, 0x2e3438, 8);
        add_lamp(11.9, 4.05, 8.35, 0xff5040, 0.85);
        add_point(11.9, 4.0, 8.5, 0xff4a38, 7);
        geo.cylinder(group, 10.9, 0.4, 9.62, 0.22, 0.8, C.red, 10);
        geo.cylinder(group, 10.9, 0.86, 9.62, 0.26, 0.12, 0x8a2a24, 10);
        geo.cylinder(group, 10.9, 0.5, 9.62, 0.3, 0.1, 0x8a2a24, 10);
        for (const s of [-1, 1]) geo.cylinder(group, 10.9 + s * 0.24, 0.68, 9.62, 0.07, 0.1, C.brass, 8, { rz: s * 1.2 });
        geo.beam(group, [10.9, 0.6, 9.62], [10.9, 0.6, 9.32], 0.03, 0x8a6a4a);
        for (const [px, pz, ph] of [[14.1, -2.3, 6.9], [8.6, 9.55, 6.6]]) {
            geo.cylinder(group, px, ph / 2, pz, 0.13, ph, 0x5d5348, 8);
            geo.cylinder(group, px, 0.1, pz, 0.3, 0.2, 0x3d3833, 8);
            geo.cylinder(group, px, ph - 0.35, pz, 0.1, 0.3, 0x4a443c, 8);
        }
        geo.box(group, 14.1, 6.3, -2.3, 0.09, 0.09, 1.6, 0x4a443c);
        geo.box(group, 14.1, 5.95, -2.9, 0.3, 0.4, 0.4, 0x3d4448);
        geo.cylinder(group, 14.1, 6.15, -2.3, 0.22, 0.5, 0x6d7570, 10);
        geo.beam(group, [14.1, 6.15, -2.75], [12.9, 6.05, -2.75], 0.07, 0x4a443c);
        geo.box(group, 12.72, 5.98, -2.75, 0.5, 0.18, 0.3, 0x3d4448);
        geo.box(group, 12.72, 5.86, -2.75, 0.4, 0.06, 0.22, this.bulb_material, { shadow: false });
        add_lamp(12.7, 5.8, -2.75, 0xffd9a0, 0.9);
        add_point(12.7, 5.8, -2.75, 0xffd9a0, 22);
        geo.box(group, 8.6, 6.1, 9.55, 0.09, 0.09, 1.2, 0x4a443c);
        geo.box(group, 8.6, 5.85, 9.0, 0.36, 0.2, 0.5, 0x3d4448);
        geo.box(group, 8.6, 5.73, 9.0, 0.28, 0.06, 0.4, this.bulb_material, { shadow: false });
        add_lamp(8.6, 5.65, 9.0, 0xffd9a0, 0.9);
        add_point(8.6, 5.65, 9.0, 0xffd9a0, 20);
        const wire = (a, b, sag) => {
            const mid = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - sag, (a[2] + b[2]) / 2];
            geo.beam(group, a, mid, 0.028, 0x1e1c1a);
            geo.beam(group, mid, b, 0.028, 0x1e1c1a);
        };
        for (const off of [-0.08, 0.08]) wire([14.1, 6.28, -2.3 + off], [8.6, 6.18, 9.55 + off], 0.45);
        wire([14.1, 6.28, -2.3], [2.0, 5.95, -4.34], 0.5);
        geo.box(group, 2.0, 5.95, -4.32, 0.16, 0.22, 0.12, 0x3d4448, { shadow: false });
        wire([8.6, 6.18, 9.55], [11.2, 4.86, 5.34], 0.2);
        geo.box(group, 11.2, 4.8, 5.32, 0.3, 0.14, 0.12, 0x3d4448, { shadow: false });

        // —— 西侧空坪杂物 ——
        crate(-12.85, 0.02, 5.85, 0.3);
        crate(-12.0, 0.02, 5.55, -0.15);
        geo.box(group, -12.4, 0.3, 6.3, 0.9, 0.6, 0.75, 0x3a4148, { ry: 0.4 });
        geo.cylinder(group, -9.2, 0.32, 4.6, 0.32, 0.6, 0x5d6560, 10);
        geo.box(group, -9.2, 0.66, 4.6, 0.5, 0.08, 0.36, 0x4a5250);
        /* ---- 西侧空地：内用灯牌 + 备货角 + 送面自行车（夜里补第二、第三光点） ---- */
        // 立式灯笼牌（木柱 + 横臂 + 红灯笼 + 布招牌）
        geo.cylinder(group, -11.55, 1.37, 3.15, 0.07, 2.74, C.post, 8);
        geo.cylinder(group, -11.55, 0.1, 3.15, 0.22, 0.16, C.wood_dark, 8);
        geo.beam(group, [-11.55, 2.66, 3.15], [-10.96, 2.66, 3.15], 0.06, C.post);
        geo.beam(group, [-11.55, 2.28, 3.15], [-10.96, 2.62, 3.15], 0.035, C.post);
        geo.cylinder(group, -10.96, 2.46, 3.15, 0.025, 0.3, 0x2e2a26, 6, { shadow: false });
        this.west_lantern_material = new THREE.MeshBasicMaterial({ color: 0xe04a2c });
        geo.cylinder(group, -10.96, 1.98, 3.15, 0.27, 0.5, this.west_lantern_material, 12, { shadow: false });
        geo.cylinder(group, -10.96, 2.245, 3.15, 0.1, 0.09, 0x7d2018, 8, { shadow: false });
        geo.cylinder(group, -10.96, 1.72, 3.15, 0.1, 0.08, 0x7d2018, 8, { shadow: false });
        add_lamp(-10.96, 2.0, 3.15, 0xffb46a, 0.95);
        add_point(-10.96, 2.1, 3.2, 0xffb46a, 26);
        geo.box(group, -11.55, 1.72, 3.22, 1.0, 0.52, 0.05, 0x3d2c20, nc);
        geo.label(group, '夜 食 堂', -11.55, 1.72, 3.25, 0.92, 0.44, { background: '#2a1810', color: '#ffd9a0', border: '#5d3a22', glow: '#ff9a40', emissive: 0.55 });
        // 备货角：啤酒箱堆 + 酒桶 + 扫帚
        crate(-12.85, 0.02, 1.95, 0.12);
        crate(-12.85, 0.56, 1.95, -0.06);
        crate(-12.05, 0.02, 2.2, -0.1);
        for (const [bx, bz, br, bh] of [[-13.65, 2.75, 0.42, 1.0], [-14.35, 2.15, 0.34, 0.82]]) {
            geo.cylinder(group, bx, 0.04 + bh / 2, bz, br, bh, 0x7a5836, 12);
            geo.cylinder(group, bx, 0.04 + bh * 0.22, bz, br * 1.04, 0.06, 0x5d4026, 12, { shadow: false });
            geo.cylinder(group, bx, 0.04 + bh * 0.78, bz, br * 1.04, 0.06, 0x5d4026, 12, { shadow: false });
            geo.cylinder(group, bx, 0.05 + bh + 0.015, bz, br * 0.9, 0.04, 0x8a6a44, 12, { shadow: false });
        }
        geo.beam(group, [-12.1, 0.06, 1.55], [-12.46, 1.28, 1.62], 0.035, 0x8a6a44);
        geo.box(group, -12.5, 1.34, 1.63, 0.34, 0.3, 0.1, 0xb99a68, { rz: 0.1 });
        // 送面自行车（后架带木箱，侧靠在备货堆旁）
        const bike = geo.group(group, -10.25, 0, 1.15);
        bike.rotation.y = -0.55;
        for (const wz of [-0.62, 0.62]) {
            geo.cylinder(bike, 0, 0.36, wz, 0.36, 0.05, 0x26221e, 16, { rz: Math.PI / 2 });
            geo.cylinder(bike, 0, 0.36, wz, 0.09, 0.07, 0x8a8f92, 8, { rz: Math.PI / 2, shadow: false });
        }
        geo.beam(bike, [0, 0.36, -0.62], [0, 0.79, -0.3], 0.045, 0x3f5566);
        geo.beam(bike, [0, 0.36, 0.62], [0, 0.88, 0.22], 0.045, 0x3f5566);
        geo.beam(bike, [0, 0.8, -0.3], [0, 0.88, 0.22], 0.045, 0x3f5566);
        geo.beam(bike, [0, 0.79, -0.3], [0, 0.3, 0.02], 0.045, 0x3f5566);
        geo.beam(bike, [0, 0.3, 0.02], [0, 0.88, 0.22], 0.045, 0x3f5566);
        geo.box(bike, 0, 0.94, -0.34, 0.16, 0.06, 0.3, 0x2e2620);
        geo.beam(bike, [-0.24, 0.95, 0.24], [0.24, 0.95, 0.24], 0.045, 0x3d3833);
        geo.box(bike, 0, 0.98, -0.72, 0.44, 0.34, 0.36, 0x8a6a44);
        geo.box(bike, 0, 1.16, -0.72, 0.46, 0.04, 0.38, 0x6a4c30);
        geo.beam(bike, [0.03, 0.3, -0.05], [0.24, 0.03, -0.12], 0.03, 0x3d3833);
        // 竹竿吊灯笼架的底座配重（吊臂本体由 machines 构建）
        geo.box(group, -7.05, 0.16, 2.55, 0.5, 0.32, 0.5, 0x3d3833);
        geo.box(group, -7.05, 0.36, 2.55, 0.36, 0.1, 0.36, 0x4a443c);
        // 灯笼待挂箱
        geo.box(group, -7.5, 0.28, 4.9, 1.1, 0.55, 0.85, 0x7d5c38);
        geo.box(group, -7.5, 0.58, 4.9, 1.14, 0.08, 0.89, 0x6a4c30);
        for (let i = 0; i < 4; i++) geo.box(group, -7.8 + (i % 2) * 0.6, 0.72 + Math.floor(i / 2) * 0.22, 4.8 + Math.floor(i / 2) * 0.2, 0.44, 0.2, 0.44, C.red);

        /* ---- 摊前人行道生活杂物：红塑料凳 + 啤酒箱/酒瓶 + 檐下短册菜单 ---- */
        // 位置避开流浪猫的桌脚→人行道嗅闻动线（x -6.6..-3.7, z 3.7..5.45）
        // 以及 walkerA/B 沿人行道 z≈5.3–6.58 的入座/离店动线（x ≥ -1.3）：统一摆在西侧靠路缘
        for (const [sx, sz, ry] of [[-4.55, 6.28, 0.3], [-3.95, 6.45, -0.4]]) {
            const st = geo.group(group, sx, 0.05, sz);
            st.rotation.y = ry;
            geo.cylinder(st, 0, 0.4, 0, 0.19, 0.05, 0xc23a2c, 12);
            geo.cylinder(st, 0, 0.36, 0, 0.16, 0.03, 0xa82e24, 12, { shadow: false });
            for (let k = 0; k < 3; k++) {
                const a = k / 3 * Math.PI * 2 + 0.4;
                geo.beam(st, [Math.cos(a) * 0.13, 0.37, Math.sin(a) * 0.13], [Math.cos(a) * 0.19, 0.02, Math.sin(a) * 0.19], 0.026, 0xb0352a);
            }
        }
        crate(-6.25, 0.055, 6.15, 0.22);
        for (const [bx, bz, bh] of [[-6.434, 6.058, 0.25], [-6.092, 6.267, 0.25], [-6.22, 6.013, 0.21]]) {
            geo.cylinder(group, bx, 0.52 + bh / 2, bz, 0.045, bh, 0x3b5a2e, 8);
            geo.cylinder(group, bx, 0.52 + bh + 0.03, bz, 0.02, 0.08, 0x2c4522, 6, { shadow: false });
        }
        // 檐下短册菜单（5 张米色短条 + 红尾，从棚前梁垂下来）
        for (let k = 0; k < 5; k++) {
            const tx = 0.85 + k * 0.33;
            geo.cylinder(group, tx, 4.18, 3.58, 0.008, 0.56, 0x2e2a26, 5, { shadow: false });
            geo.box(group, tx, 3.66, 3.58, 0.1, 0.46, 0.015, k % 2 ? 0xe3d5b6 : 0xd9c8a4);
            geo.box(group, tx, 3.45, 3.585, 0.1, 0.06, 0.02, 0x8a3a2e, { shadow: false });
        }

        /* ---- 南侧人行道西段（第三轮）：红邮筒 · 旧自行车 · 花坛 · 矮路灯 ---- */
        {
            const y0 = 0.053;
            // 红色圆筒邮筒（白箍 + 投递口 + 取件门 + 邮便牌）
            {
                const pb = geo.group(group, -4.3, y0, 9.78);
                geo.cylinder(pb, 0, 0.04, 0, 0.25, 0.08, 0x3d3833, 12);
                geo.cylinder(pb, 0, 0.56, 0, 0.21, 0.96, 0xb83a2e, 14);
                geo.cylinder(pb, 0, 0.78, 0, 0.218, 0.07, 0xe8dfd0, 14, { shadow: false });
                geo.cylinder(pb, 0, 1.08, 0, 0.25, 0.08, 0xa83226, 14);
                geo.cylinder(pb, 0, 1.17, 0, 0.21, 0.1, 0xa83226, 14);
                geo.cylinder(pb, 0, 1.25, 0, 0.13, 0.08, 0x9a2c22, 14);
                geo.box(pb, 0, 0.95, 0.2, 0.28, 0.06, 0.05, 0x2a2420);
                geo.box(pb, 0, 0.98, 0.225, 0.24, 0.025, 0.03, 0x15120f, { shadow: false });
                geo.box(pb, 0, 0.35, 0.19, 0.24, 0.3, 0.035, 0x9a2c22);
                geo.box(pb, 0.02, 0.36, 0.212, 0.05, 0.07, 0.02, 0xc8b070, { shadow: false });
                geo.label(pb, '邮 便', 0, 0.62, 0.208, 0.27, 0.14, { background: '#b83a2e', color: '#f5ead2', border: '#b83a2e', emissive: 0.2 });
            }
            // 旧自行车（沿人行道停放，车头朝西，带前筐与撑脚）
            {
                const bike = geo.group(group, -6.75, y0, 9.82);
                bike.rotation.y = -Math.PI / 2 - 0.05;
                for (const wz of [-0.62, 0.62]) {
                    geo.cylinder(bike, 0, 0.36, wz, 0.36, 0.05, 0x26221e, 16, { rz: Math.PI / 2 });
                    geo.cylinder(bike, 0, 0.36, wz, 0.09, 0.07, 0x8a8f92, 8, { rz: Math.PI / 2, shadow: false });
                }
                geo.beam(bike, [0, 0.36, -0.62], [0, 0.79, -0.3], 0.045, 0x526e80);
                geo.beam(bike, [0, 0.36, 0.62], [0, 0.88, 0.22], 0.045, 0x526e80);
                geo.beam(bike, [0, 0.8, -0.3], [0, 0.88, 0.22], 0.045, 0x526e80);
                geo.beam(bike, [0, 0.79, -0.3], [0, 0.3, 0.02], 0.045, 0x526e80);
                geo.beam(bike, [0, 0.3, 0.02], [0, 0.88, 0.22], 0.045, 0x526e80);
                geo.box(bike, 0, 0.94, -0.34, 0.16, 0.06, 0.3, 0x2e2620);
                geo.beam(bike, [-0.24, 0.95, 0.24], [0.24, 0.95, 0.24], 0.045, 0x3d3833);
                geo.box(bike, 0, 0.9, 0.6, 0.34, 0.22, 0.26, 0x8a6a44);
                geo.box(bike, 0, 0.9, 0.6, 0.38, 0.04, 0.3, 0x6a4c30);
                geo.beam(bike, [0.03, 0.3, -0.05], [0.24, 0.03, -0.12], 0.03, 0x3d3833);
            }
            // 两条长花坛（混凝土槽 + 土 + 低多边形灌木与小花）
            {
                const leaf2 = new THREE.IcosahedronGeometry(1, 1);
                const planter = (fx, seed) => {
                    geo.box(group, fx, y0 + 0.16, 9.77, 1.7, 0.32, 0.5, 0x8a7d70);
                    for (const dz of [-0.25, 0.25]) geo.box(group, fx, y0 + 0.36, 9.77 + dz, 1.78, 0.07, 0.07, 0x9a8d80, { shadow: false });
                    for (const dx of [-0.855, 0.855]) geo.box(group, fx + dx, y0 + 0.36, 9.77, 0.07, 0.07, 0.5, 0x9a8d80, { shadow: false });
                    geo.box(group, fx, y0 + 0.325, 9.77, 1.64, 0.03, 0.42, 0x352a20, { shadow: false });
                    const blobs = [
                        [-0.55, 0.53, 0.0, 0.23, 0.21, 0.23, 0x3f5f3a],
                        [-0.05, 0.6, 0.04, 0.27, 0.25, 0.25, 0x4c7040],
                        [0.48, 0.52, -0.02, 0.22, 0.19, 0.22, seed ? 0x35522f : 0x486a3f],
                    ];
                    for (const [bx, by, bz, sx, sy, sz, col] of blobs) {
                        const m = new THREE.Mesh(leaf2, geo.get_material(col));
                        m.position.set(fx + bx, y0 + by, 9.77 + bz);
                        m.scale.set(sx, sy, sz);
                        m.castShadow = true;
                        m.receiveShadow = true;
                        group.add(m);
                    }
                    const blossoms = seed
                        ? [[-0.58, 0.71, 0.1, 0.05, 0xe8a0a0], [0.02, 0.83, -0.08, 0.05, 0xd05a44], [0.5, 0.69, 0.06, 0.045, 0xf0d9a0]]
                        : [[-0.5, 0.68, -0.08, 0.045, 0xf0d9a0], [0.45, 0.68, 0.08, 0.05, 0xd05a44]];
                    for (const [bx, by, bz, s, col] of blossoms) {
                        const m = new THREE.Mesh(leaf2, geo.get_material(col));
                        m.position.set(fx + bx, y0 + by, 9.77 + bz);
                        m.scale.setScalar(s);
                        m.castShadow = false;
                        group.add(m);
                    }
                };
                planter(-9.7, 0);
                planter(-12.9, 1);
            }
            // 矮杆路灯（弯臂朝路内伸出，暖光覆住邮筒/自行车/西段人行道）
            {
                geo.cylinder(group, 0.9, y0 + 0.1, 9.42, 0.14, 0.2, 0x3d4043, 10);
                geo.cylinder(group, 0.9, y0 + 1.75, 9.42, 0.05, 3.3, 0x4a4e52, 8);
                geo.beam(group, [0.9, y0 + 3.4, 9.42], [0.9, y0 + 3.55, 9.08], 0.05, 0x4a4e52);
                geo.beam(group, [0.9, y0 + 3.55, 9.08], [0.9, y0 + 3.52, 8.72], 0.045, 0x4a4e52);
                geo.box(group, 0.9, y0 + 3.46, 8.72, 0.26, 0.1, 0.4, 0x3d4043);
                geo.box(group, 0.9, y0 + 3.4, 8.72, 0.2, 0.04, 0.32, this.bulb_material, { shadow: false });
                add_lamp(0.9, y0 + 3.36, 8.72, 0xffd9a0, 0.95);
                add_point(0.9, y0 + 3.3, 8.75, 0xffc27a, 26, { range: 12 });
            }
        }

        /* ---- 东侧楼东立面（第三轮）：卷帘门 · 侧门 · 二层窗 · 管线 · 招牌 · 挑檐 ---- */
        {
            const X = 15.1;
            // 挑檐 + 斜撑
            geo.box(group, X + 0.17, 4.65, 2.8, 0.44, 0.1, 5.06, 0x4a4038);
            for (const bz of [0.8, 2.8, 4.8]) geo.beam(group, [X, 4.3, bz], [X + 0.35, 4.6, bz], 0.055, 0x3d342c);
            // 二层窗 ×2（北侧暖窗带窗帘 + 窗台花箱；南侧暗窗）
            geo.box(group, X + 0.02, 3.55, 1.45, 0.06, 1.06, 1.34, 0x3d2c22, { shadow: false });
            geo.box(group, X + 0.05, 3.55, 1.45, 0.04, 0.94, 1.22, this.window_lit_material, { shadow: false });
            geo.box(group, X + 0.07, 3.55, 1.08, 0.012, 0.93, 0.42, 0x8a6a44, { shadow: false });
            geo.box(group, X + 0.04, 2.98, 1.45, 0.16, 0.06, 1.36, 0x4a3c30, { shadow: false });
            geo.box(group, X + 0.12, 2.86, 1.45, 0.16, 0.14, 0.72, 0x6a4a34);
            const e_leaf = new THREE.IcosahedronGeometry(1, 1);
            for (const [pz, ps, pcol] of [[1.22, 0.11, 0x41603b], [1.45, 0.13, 0x4c7040], [1.68, 0.1, 0x35522f]]) {
                const m = new THREE.Mesh(e_leaf, geo.get_material(pcol));
                m.position.set(X + 0.13, 3.01, pz);
                m.scale.setScalar(ps);
                m.castShadow = true;
                m.receiveShadow = true;
                group.add(m);
            }
            geo.box(group, X + 0.12, 3.13, 1.36, 0.045, 0.045, 0.045, 0xd05a44, { shadow: false });
            geo.box(group, X + 0.02, 3.55, 3.3, 0.06, 1.06, 1.34, 0x3d2c22, { shadow: false });
            geo.box(group, X + 0.05, 3.55, 3.3, 0.04, 0.94, 1.22, this.window_dark_material, { shadow: false });
            geo.box(group, X + 0.04, 2.98, 3.3, 0.16, 0.06, 1.36, 0x4a3c30, { shadow: false });
            // 卷帘门（闭合）+ 卷轴箱 + 两侧导轨 + 横向帘片
            geo.box(group, X + 0.02, 1.25, 2.85, 0.05, 1.9, 2.3, 0x7d857f);
            for (let i = 0; i < 9; i++) geo.box(group, X + 0.05, 0.42 + i * 0.19, 2.85, 0.025, 0.035, 2.26, i % 2 ? 0x8d958f : 0x6d7570, { shadow: false });
            geo.box(group, X + 0.06, 2.27, 2.85, 0.12, 0.18, 2.4, 0x5d6560);
            for (const rz of [1.68, 4.02]) geo.box(group, X + 0.04, 1.25, rz, 0.08, 2.04, 0.08, 0x4a5250, { shadow: false });
            // 员工侧门 + 门头灯
            geo.box(group, X + 0.03, 1.2, 0.92, 0.06, 1.9, 0.86, 0x3d2c22);
            geo.box(group, X + 0.065, 1.15, 0.92, 0.05, 1.72, 0.7, 0x4a5a66);
            geo.box(group, X + 0.095, 1.33, 0.92, 0.02, 0.58, 0.46, 0x3a4852, { shadow: false });
            geo.box(group, X + 0.11, 1.05, 0.66, 0.06, 0.04, 0.12, 0xb99a68, { shadow: false });
            geo.box(group, X + 0.02, 2.2, 0.92, 0.14, 0.1, 1.0, 0x4a3c30, { shadow: false });
            geo.box(group, X + 0.06, 2.55, 0.92, 0.14, 0.2, 0.14, 0x2e2620);
            geo.box(group, X + 0.14, 2.52, 0.92, 0.06, 0.12, 0.1, this.bulb_material, { shadow: false });
            add_lamp(X + 0.2, 2.48, 0.92, 0xffd9a0, 0.7);
            add_point(X + 0.22, 2.4, 0.92, 0xffc890, 18, { range: 10 });
            // 横向店招灯箱「夜市杂货」
            geo.box(group, X + 0.06, 2.62, 2.85, 0.1, 0.5, 2.0, 0x3a2418);
            geo.label(group, '夜 市 杂 货', X + 0.12, 2.62, 2.85, 1.84, 0.4, { ry: Math.PI / 2, background: '#3a2418', color: '#ffd9a0', border: '#5d3a22', glow: '#ff9a40', emissive: 0.6 });
            add_lamp(X + 0.05, 2.62, 2.85, 0xffb060, 0.35);
            // 竖向招牌「杂货铺」（贴墙灯箱，三字竖排）
            geo.box(group, X + 0.07, 2.9, 4.62, 0.12, 1.86, 0.56, 0x6a2a22);
            ['杂', '货', '铺'].forEach((ch, ci) => {
                geo.label(group, ch, X + 0.14, 3.38 - ci * 0.48, 4.62, 0.46, 0.46, { ry: Math.PI / 2, background: '#6a2a22', color: '#ffe2b0', border: '#6a2a22', glow: '#ff9a40', emissive: 0.5 });
            });
            // 二层暗窗外侧：吊在挑檐下的小杂货灯箱（暖白灯面 + 红字，两根吊杆）
            for (const hz of [3.1, 3.5]) geo.cylinder(group, X + 0.22, 4.435, hz, 0.016, 0.33, 0x3a3c40, 6, { shadow: false });
            geo.box(group, X + 0.22, 4.06, 3.3, 0.16, 0.42, 0.66, 0x8a3a2e);
            geo.box(group, X + 0.22, 4.27, 3.3, 0.18, 0.04, 0.68, 0x6a2a22, { shadow: false });
            geo.box(group, X + 0.22, 3.85, 3.3, 0.18, 0.04, 0.68, 0x6a2a22, { shadow: false });
            geo.label(group, '杂 货', X + 0.31, 4.06, 3.3, 0.6, 0.34, { ry: Math.PI / 2, background: '#efd39a', color: '#7a1e14', border: '#b0563a', glow: '#ffcf8a', emissive: 0.45 });
            add_lamp(X + 0.72, 4.0, 3.3, 0xffcf8a, 0.38);
            add_point(X + 0.95, 3.9, 3.3, 0xffc27a, 4, { range: 6 });
            // 落水管 + 支架 + 沿檐电缆 + 接线盒 + 墙脚海报
            geo.cylinder(group, X + 0.07, 2.25, 5.08, 0.055, 4.3, 0x6d655c, 8);
            for (const py of [1.4, 3.2]) geo.box(group, X + 0.03, py, 5.08, 0.1, 0.06, 0.2, 0x5d6560, { shadow: false });
            geo.box(group, X + 0.035, 4.18, 2.8, 0.04, 0.05, 4.7, 0x3a3c40, { shadow: false });
            geo.box(group, X + 0.035, 3.3, 0.4, 0.04, 1.86, 0.05, 0x3a3c40, { shadow: false });
            geo.box(group, X + 0.07, 2.28, 0.38, 0.1, 0.3, 0.16, 0x8d958f);
            geo.box(group, X + 0.125, 2.28, 0.38, 0.012, 0.16, 0.1, 0x2e3438, { shadow: false });
            geo.box(group, X + 0.025, 1.35, 4.5, 0.012, 0.44, 0.34, 0xd9cdb2, { shadow: false });
            geo.box(group, X + 0.025, 1.28, 4.82, 0.012, 0.34, 0.26, 0xb84a36, { shadow: false });
        }

        /* ---- 东侧楼后巷（第三轮）：后门/空调外机/燃气表 · 垃圾桶/旧冰箱/啤酒箱/拖把桶/纸箱 · 后巷壁灯 ---- */
        {
            const y0 = 0.045;
            // —— 公寓南墙（后巷北侧）——
            // 后门 + 台阶 + 门头灯（9.85 处，避开两侧二层窗）
            geo.box(group, 9.85, 1.0, -4.35, 0.92, 2.0, 0.1, 0x3d3028);
            geo.box(group, 9.85, 2.1, -4.28, 1.12, 0.16, 0.3, 0x4a3c30);
            geo.box(group, 9.85, 1.18, -4.25, 0.68, 1.32, 0.04, 0x2a2018);
            geo.box(group, 9.6, 1.02, -4.22, 0.05, 0.16, 0.05, 0xb99a68, { shadow: false });
            geo.box(group, 9.85, y0 + 0.055, -4.05, 1.24, 0.11, 0.38, 0x8a7d70);
            geo.box(group, 9.5, 2.56, -4.3, 0.16, 0.2, 0.12, 0x2e2620);
            geo.box(group, 9.5, 2.46, -4.22, 0.1, 0.12, 0.06, this.bulb_material, { shadow: false });
            add_lamp(9.5, 2.44, -4.16, 0xffd9a0, 0.6);
            add_point(9.5, 2.4, -4.0, 0xffc890, 14, { range: 10 });
            // 空调外机 ×2（落地水泥垫 + 机箱 + 风扇罩 + 冷媒管）
            for (const [ax, az] of [[8.1, -4.02], [11.4, -4.02]]) {
                geo.box(group, ax, y0 + 0.05, az, 0.98, 0.1, 0.46, 0x8a8d88);
                geo.box(group, ax, y0 + 0.43, az, 0.86, 0.64, 0.34, 0xd0cdc2);
                geo.box(group, ax, y0 + 0.43, az, 0.88, 0.05, 0.36, 0x8d958f, { shadow: false });
                geo.cylinder(group, ax - 0.12, y0 + 0.44, az + 0.18, 0.22, 0.03, 0x7d857f, 14, { rx: Math.PI / 2 });
                geo.cylinder(group, ax - 0.12, y0 + 0.44, az + 0.2, 0.07, 0.02, 0x3d4448, 10, { rx: Math.PI / 2, shadow: false });
                for (const s of [-0.12, 0.12]) geo.box(group, ax + s, y0 + 0.44, az + 0.2, 0.03, 0.3, 0.012, 0x5d6560, { shadow: false });
                geo.beam(group, [ax + 0.3, y0 + 0.7, az - 0.1], [ax + 0.3, y0 + 1.2, -4.45], 0.035, 0x9a9d9a);
                geo.beam(group, [ax + 0.36, y0 + 0.7, az - 0.1], [ax + 0.36, y0 + 1.16, -4.45], 0.03, 0x6d655c);
            }
            // 燃气表箱 + 落水管
            geo.box(group, 13.4, 1.32, -4.31, 0.42, 0.5, 0.12, 0x9a9d9a);
            geo.box(group, 13.4, 1.34, -4.24, 0.3, 0.24, 0.02, 0x3d4448, { shadow: false });
            for (const gx of [13.32, 13.48]) geo.box(group, gx, 0.95, -4.31, 0.035, 0.3, 0.035, 0x8d958f, { shadow: false });
            geo.cylinder(group, 14.8, 2.25, -4.34, 0.055, 4.4, 0x6d655c, 8);
            for (const py of [1.3, 3.4]) geo.box(group, 14.8, py, -4.3, 0.18, 0.06, 0.12, 0x5d6560, { shadow: false });
            // 墙角塑料周转箱（三个叠放）
            geo.box(group, 14.05, y0 + 0.17, -3.98, 0.52, 0.34, 0.38, 0x3f6a8a);
            geo.box(group, 14.05, y0 + 0.53, -3.98, 0.52, 0.34, 0.38, 0x3f6a8a, { ry: 0.08 });
            geo.box(group, 14.18, y0 + 0.88, -3.95, 0.44, 0.3, 0.34, 0xb99a68, { ry: -0.1 });
            geo.box(group, 14.05, y0 + 0.2, -3.788, 0.26, 0.06, 0.02, 0x2e4a62, { shadow: false });
            geo.box(group, 14.05, y0 + 0.56, -3.785, 0.26, 0.06, 0.02, 0x2e4a62, { shadow: false });

            // —— 东侧楼北墙（后巷南侧）——
            // 垃圾桶 ×2（带盖，一只探出垃圾袋）
            for (const [bx, byaw, col] of [[7.95, 0.1, 0x4a5a52], [8.62, -0.25, 0x5d6a70]]) {
                const bin = geo.group(group, bx, y0, -0.06);
                bin.rotation.y = byaw;
                geo.cylinder(bin, 0, 0.39, 0, 0.26, 0.78, col, 12);
                geo.cylinder(bin, 0, 0.8, 0, 0.275, 0.07, 0x3d4448, 12);
            }
            geo.box(group, 7.95, y0 + 0.9, -0.06, 0.3, 0.14, 0.28, 0x2e3236, { ry: 0.4 });
            // 旧冰箱（门朝后巷，贴两张便签，顶上搭纸箱）
            {
                const fr = geo.group(group, 9.9, y0, -0.03);
                geo.box(fr, 0, 0.625, 0, 0.72, 1.25, 0.66, 0xd4cfc2);
                geo.box(fr, 0, 0.625, 0, 0.74, 0.06, 0.68, 0x9a9488, { shadow: false });
                geo.box(fr, 0.2, 0.66, -0.34, 0.03, 1.08, 0.02, 0x8d877c, { shadow: false });
                geo.box(fr, -0.1, 0.86, -0.365, 0.04, 0.3, 0.05, 0x5d6560);
                geo.box(fr, -0.05, 0.98, -0.338, 0.12, 0.13, 0.012, 0xe8dfc8, { rz: 0.05, shadow: false });
                geo.box(fr, 0.12, 0.92, -0.338, 0.1, 0.1, 0.012, 0xc0562e, { rz: -0.06, shadow: false });
                geo.box(fr, 0.02, 1.32, 0.02, 0.52, 0.14, 0.42, 0x8a6a44);
            }
            // 啤酒箱堆（两叠）+ 绿酒瓶
            crate(11.05, y0 + 0.005, -0.02, 0.08);
            crate(11.05, y0 + 0.545, -0.02, -0.06);
            crate(11.82, y0 + 0.005, 0.0, -0.12);
            for (const [vx, vz, vh] of [[10.85, 0.0, 0.25], [11.12, 0.1, 0.25], [11.25, -0.1, 0.21]]) {
                geo.cylinder(group, vx, y0 + 1.025 + vh / 2, vz, 0.045, vh, 0x3b5a2e, 8);
                geo.cylinder(group, vx, y0 + 1.025 + vh + 0.03, vz, 0.02, 0.08, 0x2c4522, 6, { shadow: false });
            }
            // 拖把桶 + 拖把
            geo.cylinder(group, 12.72, y0 + 0.17, -0.04, 0.22, 0.34, 0x5d7a88, 12);
            geo.cylinder(group, 12.72, y0 + 0.34, -0.04, 0.24, 0.05, 0x4a6472, 12, { shadow: false });
            geo.beam(group, [12.72, y0 + 0.38, -0.04], [12.9, y0 + 1.42, 0.22], 0.035, 0xb99a68);
            geo.box(group, 12.72, y0 + 0.38, -0.05, 0.22, 0.12, 0.18, 0xa8a094, { ry: 0.3 });
            for (let i = 0; i < 3; i++) geo.box(group, 12.66 + i * 0.06, y0 + 0.3, -0.08 + (i % 2) * 0.03, 0.05, 0.1, 0.14, 0xb8b0a4, { ry: 0.2, shadow: false });
            // 纸箱堆 + 电表箱 + 通风百叶 + 落水管
            geo.box(group, 13.42, y0 + 0.22, -0.05, 0.64, 0.44, 0.5, 0xb08a5c);
            geo.box(group, 13.38, y0 + 0.61, -0.04, 0.5, 0.34, 0.4, 0xc09a68, { ry: 0.12 });
            geo.box(group, 13.98, y0 + 0.17, 0.0, 0.4, 0.34, 0.36, 0x9a7a50, { ry: -0.1 });
            geo.box(group, 12.25, 1.55, 0.26, 0.42, 0.52, 0.12, 0x8d958f);
            geo.box(group, 12.25, 1.58, 0.195, 0.28, 0.24, 0.02, 0x2e3438, { shadow: false });
            geo.box(group, 9.05, 2.6, 0.26, 0.74, 0.48, 0.06, 0x5d6560);
            for (let i = 0; i < 4; i++) geo.box(group, 9.05, 2.44 + i * 0.1, 0.225, 0.64, 0.035, 0.03, 0x2e3438, { shadow: false });
            geo.cylinder(group, 14.66, 2.25, 0.25, 0.055, 4.4, 0x6d655c, 8);
            for (const py of [1.2, 3.3]) geo.box(group, 14.66, py, 0.21, 0.18, 0.06, 0.12, 0x5d6560, { shadow: false });
            // 后巷壁灯（东楼北墙，暖光照亮后巷杂物）
            geo.box(group, 10.55, 2.82, 0.26, 0.18, 0.24, 0.12, 0x2e2620);
            geo.box(group, 10.55, 2.74, 0.18, 0.1, 0.14, 0.06, this.bulb_material, { shadow: false });
            add_lamp(10.55, 2.72, 0.12, 0xffd9a0, 0.75);
            add_point(10.55, 2.66, 0.0, 0xffc890, 20, { range: 11 });
            // —— 巷中（避开摩托回转线，只放低矮垃圾袋 / 小桶）——
            for (const [gx, gz, s, ry] of [[9.15, -2.32, 0.42, 0.3], [9.56, -2.25, 0.34, -0.4]]) {
                geo.box(group, gx, y0 + s * 0.48, gz, s, s * 0.9, s, 0x353c44, { ry });
                geo.box(group, gx, y0 + s * 0.95, gz, s * 0.34, s * 0.24, s * 0.34, 0x353c44, { ry: ry + 0.5 });
            }
            geo.cylinder(group, 10.05, y0 + 0.15, -2.3, 0.14, 0.3, 0xb04a3a, 10);
            geo.cylinder(group, 10.05, y0 + 0.31, -2.3, 0.15, 0.03, 0x8a3a2e, 10, { shadow: false });
        }

        return group;
    },
};
