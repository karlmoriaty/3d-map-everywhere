const room: any = {
    knobs: [],
    build() {
        const wood_canvas = document.createElement('canvas');
        wood_canvas.width = 1024;
        wood_canvas.height = 512;
        const paint = wood_canvas.getContext('2d');
        paint.fillStyle = '#4a352b';
        paint.fillRect(0, 0, 1024, 512);
        for (let i = 0; i < 5400; i++) {
            const grain_y = rng.next() * 512;
            const grain_x = rng.next() * 1024;
            const length = 50 + rng.next() * 850;
            paint.strokeStyle = rng.next() > 0.45 ? `rgba(18,9,6,${rng.next() * 0.22})` : `rgba(186,132,82,${rng.next() * 0.15})`;
            paint.lineWidth = 0.25 + rng.next() * 1.7;
            paint.beginPath();
            paint.moveTo(grain_x, grain_y);
            paint.bezierCurveTo(grain_x + length * 0.3, grain_y + Math.sin(grain_y * 0.04) * 5, grain_x + length * 0.65, grain_y + rng.next() * 5, grain_x + length, grain_y + 2);
            paint.stroke();
        }
        for (let i = 1; i < 6; i++) {
            paint.fillStyle = '#140d0955';
            paint.fillRect(0, i * 512 / 6, 1024, 2);
            paint.fillStyle = '#b57f572a';
            paint.fillRect(0, i * 512 / 6 + 2, 1024, 1);
        }
        const wood_texture = new THREE.CanvasTexture(wood_canvas);
        wood_texture.colorSpace = THREE.SRGBColorSpace;
        wood_texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        const wood_material = new THREE.MeshStandardMaterial({ map: wood_texture, roughness: 0.42, metalness: 0.03, color: 0xc0a488 });
        // 推车台面
        geo.mesh_box(scene, 0, -2.43, 0.5, 40, 1.12, 30, wood_material);
        geo.box(scene, 0, -2.99, 0.5, 39.4, 0.12, 29.4, 0x241a15);
        geo.box(scene, 0, -2.75, 14.72, 39.2, 0.72, 0.24, 0x5d4433);
        geo.box(scene, 0, -2.75, -13.72, 39.2, 0.72, 0.24, 0x5d4433);
        geo.box(scene, -19.72, -2.75, 0.5, 0.24, 0.72, 27.7, 0x5d4433);
        geo.box(scene, 19.72, -2.75, 0.5, 0.24, 0.72, 27.7, 0x5d4433);
        for (const side of [-1, 1]) {
            geo.box(scene, 0, -3.1, side * 14.35, 38, 0.16, 0.5, 0x3d2c22);
        }
        // 车轮与车腿
        for (const side of [-1, 1]) {
            const wheel = geo.group(scene, -14.5, -7.5, side * 11.3);
            geo.cylinder(wheel, 0, 0, 0, 3.2, 0.42, 0x4a3628, 22, { rx: Math.PI / 2 });
            geo.cylinder(wheel, 0, 0, 0, 2.72, 0.46, 0x31241c, 22, { rx: Math.PI / 2 });
            geo.cylinder(wheel, 0, 0, side * 0.12, 0.52, 0.78, 0x6b5138, 10, { rx: Math.PI / 2 });
            for (let i = 0; i < 10; i++) {
                const angle = i / 10 * Math.PI * 2;
                geo.box(wheel, Math.cos(angle) * 1.42, Math.sin(angle) * 1.42, 0, 2.85, 0.14, 0.16, 0x6b5138, { rz: angle, rx: Math.PI / 2 });
            }
            geo.cylinder(wheel, 0, 0, 0, 0.14, 1.06, 0x575f60, 8, { rx: Math.PI / 2 });
        }
        geo.beam(scene, [-14.5, -7.5, -11.3], [-14.5, -7.5, 11.3], 0.24, 0x4f4438);
        geo.box(scene, -14.5, -3.6, 0, 0.7, 1.4, 1.1, 0x3d2f26);
        for (const side of [-1, 1]) {
            geo.box(scene, 16.5, -6.85, side * 11, 1.35, 7.75, 1.35, 0x463326);
            geo.box(scene, 16.5, -10.5, side * 11, 1.5, 0.2, 1.5, 0x2c211a);
            geo.beam(scene, [17.2, -2.75, side * 7.5], [24.6, -3.6, side * 7.5], 0.28, 0x5d4433);
            geo.cylinder(scene, 24.8, -3.66, side * 7.5, 0.19, 0.7, 0x6e5844, 8, { rx: Math.PI / 2 });
        }
        // 室内地面、墙面与吊灯
        geo.mesh_box(scene, 0, -10.7, 0, 180, 0.4, 180, 0x241a17);
        geo.box(scene, 0, -10.48, 0.5, 47, 0.06, 36, 0x3a2430);
        geo.box(scene, 0, -10.44, 0.5, 44.5, 0.04, 33.5, 0x452b37);
        geo.box(scene, 0, -8.7, -30.55, 105, 0.45, 0.3, 0x1c130f);
        // 后墙与右墙改成朝内的单面平面：相机转到东/北侧（默认距离下会跑到墙外）时墙体被背面剔除，
        // 不再用一块黑墙挡住沙盘；屋里的视角与原来的厚墙一致。
        const wall_back = new THREE.Mesh(new THREE.PlaneGeometry(105, 38), new THREE.MeshStandardMaterial({ color: 0x2d201a, roughness: 0.9 }));
        wall_back.position.set(0, 8, -30.65);
        wall_back.receiveShadow = true;
        scene.add(wall_back);
        const wall_right = new THREE.Mesh(new THREE.PlaneGeometry(62, 38), new THREE.MeshStandardMaterial({ color: 0x2b1f19, roughness: 0.9 }));
        wall_right.position.set(33.65, 8, 0);
        wall_right.rotation.y = -Math.PI / 2;
        wall_right.receiveShadow = true;
        scene.add(wall_right);
        // 窗外城景：程序化画布 × 3 套天色（白昼 / 黄昏 / 深夜），同一组楼体轮廓与随机序列
        // 按太阳高度在 ShaderMaterial 里平滑混合 —— 原来只有一张夜景，白天也挂着月亮。
        const cloud_list = [[170, 150, 92, 20], [300, 176, 70, 14], [540, 110, 110, 18], [880, 200, 86, 16], [430, 240, 60, 12]];
        const paint_city = (phase) => {
            const cv = document.createElement('canvas');
            cv.width = 1024;
            cv.height = 684;
            const cp = cv.getContext('2d');
            const grad = cp.createLinearGradient(0, 0, 0, 684);
            if (phase === 'day') {
                grad.addColorStop(0, '#5f93c6');
                grad.addColorStop(0.55, '#a3c6df');
                grad.addColorStop(1, '#e8e0cc');
            } else if (phase === 'dusk') {
                grad.addColorStop(0, '#20264a');
                grad.addColorStop(0.48, '#653f63');
                grad.addColorStop(0.8, '#bf6f56');
                grad.addColorStop(1, '#f0ae6e');
            } else {
                grad.addColorStop(0, '#0a1024');
                grad.addColorStop(0.55, '#16213c');
                grad.addColorStop(1, '#27324c');
            }
            cp.fillStyle = grad;
            cp.fillRect(0, 0, 1024, 684);
            if (phase === 'night') {
                // 月亮（用两枚错位的圆做月牙，避免径向渐变）
                cp.fillStyle = '#e9e3c8';
                cp.beginPath(); cp.arc(780, 118, 34, 0, Math.PI * 2); cp.fill();
                cp.fillStyle = '#101a30';
                cp.beginPath(); cp.arc(766, 108, 31, 0, Math.PI * 2); cp.fill();
            } else if (phase === 'dusk') {
                // 落日贴楼线 + 被余晖染红的薄云
                cp.fillStyle = 'rgba(255,206,128,0.30)';
                cp.beginPath(); cp.arc(700, 492, 118, 0, Math.PI * 2); cp.fill();
                cp.fillStyle = '#ffd382';
                cp.beginPath(); cp.arc(700, 492, 46, 0, Math.PI * 2); cp.fill();
                cp.fillStyle = 'rgba(255,175,140,0.36)';
                for (const [cx, cy, rx, ry] of cloud_list) { cp.beginPath(); cp.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); cp.fill(); }
            } else {
                // 白天的太阳与薄云
                cp.fillStyle = 'rgba(255,247,224,0.32)';
                cp.beginPath(); cp.arc(804, 130, 76, 0, Math.PI * 2); cp.fill();
                cp.fillStyle = '#fff7e0';
                cp.beginPath(); cp.arc(804, 130, 34, 0, Math.PI * 2); cp.fill();
                cp.fillStyle = 'rgba(255,255,255,0.55)';
                for (const [cx, cy, rx, ry] of cloud_list) { cp.beginPath(); cp.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); cp.fill(); }
            }
            const pal = phase === 'day'
                ? { far: '#8fa8c3', near: '#627c9a', litFar: 0.02, coolFar: 0.02, litNear: 0.03, coolNear: 0.02, warmFar: '#ffe2ae', warmNear: '#ffe9be', cool: '#eef4fa', glassFar: '#9ab2cc', glassNear: '#6d88a6', neonPink: '#d59aa6', neonCyan: '#9cc3cf', glowPink: null, glowCyan: null }
                : phase === 'dusk'
                    ? { far: '#3c3a61', near: '#262244', litFar: 0.18, coolFar: 0.03, litNear: 0.24, coolNear: 0.04, warmFar: '#ffcb84', warmNear: '#ffd792', cool: '#ffdcb6', glassFar: '#302f52', glassNear: '#1d1c38', neonPink: '#ff7a96', neonCyan: '#6fd6f0', glowPink: 'rgba(255,120,150,0.24)', glowCyan: 'rgba(110,215,240,0.22)' }
                    : { far: '#141d33', near: '#0c1424', litFar: 0.26, coolFar: 0.05, litNear: 0.34, coolNear: 0.05, warmFar: '#d9a55a', warmNear: '#ffd08a', cool: '#a9c4dc', glassFar: '#141d33', glassNear: '#0c1424', neonPink: '#ff5f82', neonCyan: '#54d2f2', glowPink: 'rgba(255,95,130,0.28)', glowCyan: 'rgba(84,210,242,0.25)' };
            // 远景两层楼群（三套天色共用同一条随机序列，保证轮廓逐窗对齐）
            const cr = { seed: 77123, next() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return this.seed / 4294967296; } };
            for (let layer = 0; layer < 2; layer++) {
                let x = -24;
                while (x < 1044) {
                    const w = (layer === 0 ? 36 : 26) + cr.next() * (layer === 0 ? 60 : 54);
                    const h = (layer === 0 ? 86 : 140) + cr.next() * (layer === 0 ? 120 : 190);
                    const y0 = 684 - h;
                    cp.fillStyle = layer === 0 ? pal.far : pal.near;
                    cp.fillRect(x, y0, w, h);
                    // 楼上的小窗：夜里暖黄为主、少量冷白；白天是蓝灰玻璃，只有零星亮着
                    const lit = layer === 0 ? pal.litFar : pal.litNear;
                    const cool = lit + (layer === 0 ? pal.coolFar : pal.coolNear);
                    for (let wy = y0 + 12; wy < 672; wy += 13) {
                        for (let wx = x + 7; wx < x + w - 7; wx += 11) {
                            const q = cr.next();
                            if (q < lit) { cp.fillStyle = layer === 0 ? pal.warmFar : pal.warmNear; cp.fillRect(wx, wy, 5, 6); }
                            else if (q < cool) { cp.fillStyle = pal.cool; cp.fillRect(wx, wy, 5, 6); }
                            else if (phase === 'day') { cp.fillStyle = layer === 0 ? pal.glassFar : pal.glassNear; cp.fillRect(wx, wy, 5, 6); }
                        }
                    }
                    x += w + 3 + cr.next() * 14;
                }
            }
            // 两处霓虹招牌（横粉 / 竖青）：白天熄灭只留底板，黄昏与夜里亮起
            cp.fillStyle = pal.neonPink;
            cp.fillRect(168, 470, 74, 14);
            cp.fillStyle = pal.neonCyan;
            cp.fillRect(704, 430, 12, 78);
            if (pal.glowPink) {
                cp.fillStyle = pal.glowPink;
                cp.fillRect(160, 462, 92, 30);
                cp.fillStyle = pal.glowCyan;
                cp.fillRect(696, 422, 28, 94);
            }
            const tex = new THREE.CanvasTexture(cv);
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = 4;
            return tex;
        };
        this.window_material = new THREE.ShaderMaterial({
            uniforms: {
                t_day: { value: paint_city('day') },
                t_dusk: { value: paint_city('dusk') },
                t_night: { value: paint_city('night') },
                u_day: { value: 0 },
                u_dusk: { value: 0 },
                u_night: { value: 1 },
            },
            vertexShader: 'varying vec2 v_uv;\nvoid main() { v_uv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
            fragmentShader: [
                'uniform sampler2D t_day; uniform sampler2D t_dusk; uniform sampler2D t_night;',
                'uniform float u_day; uniform float u_dusk; uniform float u_night;',
                'varying vec2 v_uv;',
                'void main() {',
                '    vec3 c = texture2D(t_day, v_uv).rgb * u_day + texture2D(t_dusk, v_uv).rgb * u_dusk + texture2D(t_night, v_uv).rgb * u_night;',
                '    gl_FragColor = vec4(c, 1.0);',
                '    #include <tonemapping_fragment>',
                '    #include <colorspace_fragment>',
                '}',
            ].join('\n'),
        });
        // 窗景改成朝内的单面平面：北侧环视（相机在墙外）时不会从背面看到一整块夜空
        const window_plane = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), this.window_material);
        window_plane.position.set(-9, 11.5, -30.5);
        scene.add(window_plane);
        for (let i = 0; i < 6; i++) geo.box(scene, -24 + i * 6, 11.5, -30.2, 0.3, 20.6, 0.5, 0x1a1210);
        for (const height of [1.3, 11.5, 21.7]) geo.box(scene, -9, height, -30.2, 30.6, 0.3, 0.6, 0x1a1210);
        geo.box(scene, -9, 1, -29.8, 31, 0.5, 1.7, 0x3b2c22);
        this.shade_material = new THREE.MeshStandardMaterial({ color: 0x8a5a34, roughness: 0.6, emissive: 0xff9a40, emissiveIntensity: 0.25, side: THREE.DoubleSide });
        geo.beam(scene, [0, 13.4, 1], [0, 10.9, 1], 0.07, 0x241a14);
        geo.cylinder(scene, 0, 10.72, 1, 2.0, 0.8, this.shade_material, 20);
        geo.cylinder(scene, 0, 10.28, 1, 1.15, 0.22, 0xf7dfa8, 12);
        const bulb_material = new THREE.MeshBasicMaterial({ color: 0xffe2ae });
        geo.cylinder(scene, 0, 10.05, 1, 0.2, 0.34, bulb_material, 8);
        // 灯泡光晕（原来吊灯只是一段无光的橙色圆柱，像悬着的色块）
        ctx.add_lamp(0, 10.0, 1, 0xffe2b0, 1.05);
        // 极淡的锥形体积光：从灯罩口落到台面，给「房间」一点空气
        const lamp_cone = new THREE.Mesh(
            new THREE.CylinderGeometry(0.85, 5.8, 11.6, 24, 1, true),
            new THREE.MeshBasicMaterial({ color: 0xffc27a, transparent: true, opacity: 0.038, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
        );
        lamp_cone.position.set(0, 4.5, 1);
        scene.add(lamp_cone);
        // 吊链一环扣一环（原来只有一根细线）
        for (let ci = 0; ci < 6; ci++) {
            geo.box(scene, (ci % 2 ? 0.045 : 0), 11.05 + ci * 0.38, 1, 0.11, 0.24, 0.035, 0x2a2019, { rz: ci % 2 ? 0.5 : -0.5, shadow: false });
        }
        for (const shelf_y of [-0.2, 7]) {
            geo.box(scene, 24.5, shelf_y, -27, 14, 0.5, 2.8, 0x453228);
            for (let i = 0; i < 9; i++) {
                geo.box(scene, 18.5 + i * 1.4, shelf_y + 1.8, -27, 0.8, 3.1 + rng.next(), 1.7, [0x5d4a3a, 0x7d6a4c, 0x46403a, 0x6a4438][i % 4]);
            }
        }
        // 书架小壁灯：让右侧背景不再是一块黑
        geo.box(scene, 20.2, 8.6, -26.5, 0.18, 0.18, 0.2, 0x3a2c20);
        geo.box(scene, 20.2, 8.95, -26.5, 0.85, 0.36, 0.6, 0x8a5a34);
        geo.box(scene, 20.2, 8.95, -26.25, 0.7, 0.24, 0.08, 0xffe2ae, { shadow: false });
        ctx.add_lamp(20.2, 8.75, -26.1, 0xffd9a0, 0.75);
        ctx.add_point(20.2, 8.7, -25.8, 0xffc890, 20, { range: 17 });
        const scroll_canvas = document.createElement('canvas');
        scroll_canvas.width = 220;
        scroll_canvas.height = 560;
        const scroll_paint = scroll_canvas.getContext('2d');
        scroll_paint.fillStyle = '#e8dcc4';
        scroll_paint.fillRect(0, 0, 220, 560);
        scroll_paint.fillStyle = '#b03a2e';
        scroll_paint.font = '500 170px "Microsoft YaHei",sans-serif';
        scroll_paint.textAlign = 'center';
        scroll_paint.fillText('麺', 110, 260);
        scroll_paint.fillStyle = '#5d4a3a';
        scroll_paint.font = '34px "Microsoft YaHei",sans-serif';
        scroll_paint.fillText('深夜食堂', 110, 380);
        scroll_paint.fillText('一碗入魂', 110, 430);
        const scroll_texture = new THREE.CanvasTexture(scroll_canvas);
        scroll_texture.colorSpace = THREE.SRGBColorSpace;
        const scroll = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 8.6), new THREE.MeshStandardMaterial({ map: scroll_texture, roughness: 0.95 }));
        scroll.position.set(12, 8.5, -30.55);
        scene.add(scroll);
        geo.box(scene, 12, 13, -30.5, 4, 0.3, 0.2, 0x4a3628);
        geo.box(scene, 12, 4, -30.5, 4, 0.3, 0.2, 0x4a3628);
        this.build_tabletop_props();
        this.build_controls();
        this.update_window();
    },
    // 窗外城景随时段平滑过渡：白昼 / 黄昏 / 深夜三张画布按太阳高度加权
    update_window() {
        const u = this.window_material && this.window_material.uniforms;
        if (!u) return;
        const h = Math.sin((state.day - 0.25) * Math.PI * 2);
        const day = THREE.MathUtils.smoothstep(h, 0.05, 0.32);
        const night = THREE.MathUtils.smoothstep(-h, 0.05, 0.30);
        u.u_day.value = day;
        u.u_dusk.value = Math.max(0, 1 - day - night);
        u.u_night.value = night;
    },
    // 推车台面四角的小道具：竹筷筒、酱油瓶、搪瓷碗、白瓷汤勺
    build_tabletop_props() {
        const chop_holder = geo.group(scene, -18.1, -1.87, 12.7);
        chop_holder.rotation.y = 0.5;
        geo.cylinder(chop_holder, 0, 0.62, 0, 0.52, 1.24, 0xb99a68, 12);
        geo.cylinder(chop_holder, 0, 1.26, 0, 0.56, 0.08, 0x8a6f4a, 12);
        for (let i = 0; i < 7; i++) {
            const angle = -0.5 + i * 0.16;
            const lean = 0.16 + (i % 3) * 0.05;
            geo.box(chop_holder, Math.sin(angle) * 0.2, 1.55, Math.cos(angle) * 0.2 - 0.05, 0.055, 1.5, 0.055, i % 2 ? 0xd8b98a : 0xc9a878, { rx: lean, rz: Math.sin(angle) * 0.12 });
        }
        const sauce = geo.group(scene, 18.2, -1.87, 13.1);
        sauce.rotation.y = -0.4;
        geo.cylinder(sauce, 0, 0.5, 0, 0.34, 1.0, 0x3d2417, 10);
        geo.cylinder(sauce, 0, 1.14, 0, 0.15, 0.32, 0x3d2417, 8);
        geo.cylinder(sauce, 0, 1.36, 0, 0.17, 0.14, 0xb03830, 8);
        geo.cylinder(sauce, 0, 0.86, 0, 0.345, 0.24, 0xd8cbb2, 10);
        const enamel = geo.group(scene, -18.5, -1.87, -12.5);
        enamel.rotation.y = 0.9;
        geo.cylinder(enamel, 0, 0.21, 0, 0.68, 0.42, 0xe8e4da, 14);
        geo.cylinder(enamel, 0, 0.43, 0, 0.68, 0.05, 0x3d6a8a, 14);
        geo.cylinder(enamel, 0, 0.38, 0, 0.6, 0.05, 0xc8c2b4, 14);
        geo.box(enamel, 0.42, 0.22, 0.3, 0.16, 0.05, 0.1, 0x3d6a8a, { rz: 0.5 });
        const spoon = geo.group(scene, 18.4, -1.87, -12.3);
        spoon.rotation.y = -1.1;
        geo.box(spoon, -0.75, 0.045, 0, 1.15, 0.07, 0.13, 0xf2ede2);
        geo.box(spoon, 0.14, 0.07, 0, 0.5, 0.1, 0.34, 0xf2ede2);
        geo.box(spoon, 0.14, 0.12, 0, 0.42, 0.03, 0.26, 0xd8d2c4);
        geo.cylinder(scene, -16.9, -1.84, 13.6, 0.5, 0.06, 0xcbb89a, 14);
        geo.cylinder(scene, 16.7, -1.84, 11.9, 0.44, 0.06, 0xcbb89a, 14);
        /* ---- 前景生活小物（台面前沿，给画面下方一点人气） ---- */
        // 小纸灯笼（放在台面角落，带一点暖光）
        const tl = geo.group(scene, -8.6, -1.87, 12.35);
        geo.cylinder(tl, 0, 0.03, 0, 0.26, 0.06, 0x3d2a1c, 10);
        const tbl_material = new THREE.MeshBasicMaterial({ color: 0xe04a2c });
        geo.cylinder(tl, 0, 0.47, 0, 0.34, 0.6, tbl_material, 12, { shadow: false });
        geo.cylinder(tl, 0, 0.12, 0, 0.24, 0.06, 0x7d2018, 10, { shadow: false });
        geo.cylinder(tl, 0, 0.82, 0, 0.24, 0.08, 0x7d2018, 10, { shadow: false });
        ctx.add_lamp(-8.6, 0.35, 12.35, 0xffb46a, 0.9);
        ctx.add_point(-8.6, 0.3, 12.35, 0xffb46a, 15, { range: 10 });
        // 一摞碗 + 架在碗上的筷子 + 酱油碟
        const bc = geo.group(scene, 9.3, -1.87, 11.7);
        for (let bi = 0; bi < 3; bi++) {
            geo.cylinder(bc, 0, 0.09 + bi * 0.115, 0, 0.36 - bi * 0.015, 0.11, bi === 2 ? 0xe8e2d4 : 0xd8d2c2, 14);
            if (bi === 2) geo.cylinder(bc, 0, 0.145, 0, 0.37, 0.02, 0x3d6a8a, 14, { shadow: false });
        }
        geo.beam(bc, [-0.46, 0.42, 0.05], [0.5, 0.46, -0.08], 0.032, 0xd8b98a);
        geo.beam(bc, [-0.47, 0.4, -0.06], [0.49, 0.43, 0.07], 0.03, 0xc9a878);
        geo.cylinder(bc, 0.62, 0.05, 0.16, 0.16, 0.05, 0xece7da, 12);
        // 揉成一团的抹布
        geo.box(scene, 12.4, -1.8, 12.8, 0.52, 0.14, 0.4, 0x6a4a3a, { ry: 0.4 });
        geo.box(scene, 12.55, -1.74, 12.72, 0.3, 0.1, 0.26, 0x7d5c48, { ry: -0.2 });

        /* ---- 左前沿：马灯（自带暖光）+ 保温瓶 + 记账本 + 搪瓷缸 ---- */
        // 马灯：底部油壶 + 灯座 + 两侧立柱 + 顶盖 + 玻璃罩（自发光）+ 提手
        const oil = geo.group(scene, -12.8, -1.87, 13.0);
        geo.cylinder(oil, 0, 0.045, 0, 0.24, 0.09, 0x8a5a34, 12);
        geo.cylinder(oil, 0, 0.2, 0, 0.15, 0.22, 0x6a4a2e, 12);
        geo.cylinder(oil, 0, 0.33, 0, 0.175, 0.05, 0x5d4026, 12, { shadow: false });
        for (const sx of [-1, 1]) geo.box(oil, sx * 0.16, 0.5, 0, 0.03, 0.42, 0.03, 0x3d3833);
        geo.cylinder(oil, 0, 0.73, 0, 0.17, 0.05, 0x4a4038, 10);
        geo.cylinder(oil, 0, 0.8, 0, 0.07, 0.1, 0x3d3833, 8);
        const oil_flame = new THREE.MeshBasicMaterial({ color: 0xffd28a });
        geo.cylinder(oil, 0, 0.51, 0, 0.115, 0.3, oil_flame, 10, { shadow: false });
        geo.beam(oil, [-0.19, 0.76, 0], [0, 1.0, 0], 0.022, 0x3d3833);
        geo.beam(oil, [0.19, 0.76, 0], [0, 1.0, 0], 0.022, 0x3d3833);
        ctx.add_lamp(-12.8, -1.4, 13.0, 0xffc27a, 0.9);
        ctx.add_point(-12.8, -1.35, 13.0, 0xffbd72, 18, { range: 9 });
        // 老式保温瓶（奶油色瓶身 + 红盖 + 侧把）
        const th = geo.group(scene, -10.8, -1.87, 11.5);
        th.rotation.y = -0.3;
        geo.cylinder(th, 0, 0.27, 0, 0.145, 0.54, 0xd8d0bc, 14);
        geo.cylinder(th, 0, 0.62, 0, 0.152, 0.04, 0xa83a2e, 14);
        geo.cylinder(th, 0, 0.74, 0, 0.095, 0.2, 0xa83a2e, 12);
        geo.cylinder(th, 0, 0.86, 0, 0.105, 0.04, 0x7d2a24, 12);
        geo.box(th, 0.17, 0.45, 0, 0.035, 0.34, 0.07, 0xa83a2e);
        // 摊开的记账本 + 铅笔
        const bk = geo.group(scene, -15.2, -1.87, 11.55);
        bk.rotation.y = 0.42;
        geo.box(bk, 0, 0.016, 0, 0.56, 0.032, 0.4, 0x3a4a5a);
        geo.box(bk, 0, 0.038, 0, 0.5, 0.02, 0.35, 0xe8dfc8);
        geo.box(bk, -0.23, 0.04, 0, 0.02, 0.024, 0.35, 0xd8ceb6);
        geo.beam(bk, [0.1, 0.06, -0.1], [0.32, 0.06, 0.12], 0.015, 0x3d3833);
        // 搪瓷缸 + 小碟
        const cup = geo.group(scene, -13.9, -1.87, 11.15);
        geo.cylinder(cup, 0, 0.02, 0, 0.13, 0.02, 0xe8e2d4, 14);
        geo.cylinder(cup, 0, 0.085, 0, 0.095, 0.13, 0xe8e4da, 12);
        geo.cylinder(cup, 0, 0.152, 0, 0.097, 0.012, 0x3d6a8a, 12, { shadow: false });
        geo.box(cup, 0.11, 0.09, 0, 0.03, 0.09, 0.07, 0xe8e4da);
    },
    build_controls() {
        geo.box(scene, 0, -1.77, 12.9, 10.8, 0.15, 2.9, 0x2c2019);
        geo.box(scene, 0, -1.86, 14.36, 10.8, 0.04, 0.04, 0x958058);
        for (const panel_x of [-5.18, 5.18]) {
            for (const panel_z of [11.66, 14.14]) {
                geo.cylinder(scene, panel_x, -1.678, panel_z, 0.055, 0.022, 0x8d8178, 8);
            }
        }
        const chrome_material = new THREE.MeshStandardMaterial({ color: 0x8a8078, roughness: 0.32, metalness: 0.75 });
        ['运转速度', '昼夜循环', '蒸汽强度'].forEach((title, index) => {
            const knob_x = (index - 1) * 3.25;
            geo.cylinder(scene, knob_x, -1.66, 12.65, 0.65, 0.08, chrome_material, 32);
            const knob = geo.group(scene, knob_x, -1.59, 12.65);
            const body = geo.cylinder(knob, 0, 0.2, 0, 0.49, 0.4, 0x231a15, 24);
            body.userData.control = index;
            geo.mesh_box(knob, 0, 0.407, -0.24, 0.07, 0.025, 0.23, 0xf0c288);
            for (let i = 0; i < 16; i++) {
                const angle = i / 16 * Math.PI * 2;
                geo.mesh_box(knob, Math.sin(angle) * 0.484, 0.2, Math.cos(angle) * 0.484, 0.035, 0.29, 0.036, 0x4d423a, { ry: angle });
            }
            for (let i = 0; i < 9; i++) {
                const angle = (-0.75 + i / 8 * 1.5) * Math.PI;
                geo.box(scene, knob_x + Math.sin(angle) * 0.79, -1.678, 12.65 - Math.cos(angle) * 0.79, 0.03, 0.012, 0.11, i === 4 ? 0xf0b878 : 0x7d7268, { ry: -angle });
            }
            geo.label(scene, title, knob_x, -1.679, 13.82, 2.28, 0.42, { rx: -Math.PI / 2, background: '#2c2019', color: '#e5d4b8', border: '#2c2019' });
            this.knobs.push({ group: knob, hit: body, angle: 0 });
        });
        geo.label(scene, '深夜拉面摊  /  微缩食摊 002', -6.8, -0.99, 10.59, 5.7, 0.58, { background: '#33241c', color: '#e8c89a', border: '#6d5c4d' });
    },
};
