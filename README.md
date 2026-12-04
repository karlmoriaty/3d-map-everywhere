# 3D 地图作品集

三张能直接在浏览器里走进去的地图。点开链接就能逛，不用下载、不用安装。

**[🫧 亚特兰蒂斯度假村](https://karlmoriaty.github.io/3d-map-everywhere/play/atlantis-resort/)　·　[🍜 木叶村 · 深蓝夏夜祭典](https://karlmoriaty.github.io/3d-map-everywhere/play/konoha-night-festival/)　·　[🎄 圣诞快乐，冉然小姐](https://karlmoriaty.github.io/3d-map-everywhere/play/merry-christmas-miss-ranran/)**

---

## 🫧 亚特兰蒂斯度假村

**Atlantis Resort** ｜ [进入试玩](https://karlmoriaty.github.io/3d-map-everywhere/play/atlantis-resort/) ｜ [源码](maps/atlantis-resort/)

三座玻璃穹顶浮在海底的彩色小镇，穹顶之间由金色拱廊连通。钟楼、暖黄吊灯、窗台上的花盆，水母从头顶缓缓漂过，鲸鱼在远处掠过礁石。

![亚特兰蒂斯度假村全景](maps/atlantis-resort/images/panorama.png)

| 玻璃隧道 | 海面鲸影 |
| :---: | :---: |
| ![玻璃隧道](maps/atlantis-resort/images/tunnel.png) | ![海面鲸影](maps/atlantis-resort/images/whale.png) |

**可以在里面做什么**

- 第一人称或第三人称沿着石板路走，`Shift` 加速
- 五个机位切换：隧道、穹顶全景、海面鲸影
- 骑上会冒泡的摩托车，进冰淇淋店，去贝壳邮局寄一张明信片
- 画质菜单可调清晰度，`H` 隐藏界面专心看景

---

## 🍜 木叶村 · 深蓝夏夜祭典

**Konoha Night Festival** ｜ [进入试玩](https://karlmoriaty.github.io/3d-map-everywhere/play/konoha-night-festival/) ｜ [源码](maps/konoha-night-festival/)

入夜后的忍者村。火影岩在村子上空俯瞰，主街挂满红灯笼，一乐拉面的暖光从门帘里透出来，樱花树下的秋千还在轻轻晃。

![木叶村夜景全景](maps/konoha-night-festival/images/panorama.webp)

| 一乐拉面 | 樱花树下的秋千 |
| :---: | :---: |
| ![一乐拉面](maps/konoha-night-festival/images/ichiraku.webp) | ![樱花秋千](maps/konoha-night-festival/images/swing.webp) |

**可以在里面做什么**

- 从村口一路走到主街，灯笼、招牌、祭典摊位都是实体，会挡路
- 一乐拉面的门帘、灶台、座位都能走近看
- 三个机位：村口鸟瞰、拉面街、樱花秋千
- 夜幕是天空盒，星星、云、月光各算各的

---

## 🎄 圣诞快乐，冉然小姐

**Merry Christmas, Miss Ranran** ｜ [进入试玩](https://karlmoriaty.github.io/3d-map-everywhere/play/merry-christmas-miss-ranran/) ｜ [源码](maps/merry-christmas-miss-ranran/)

宇宙警备队行星观测站的圣诞夜。舷窗外是发光的蓝色地球，舱里有一棵挂满彩球的圣诞树、六个能拆的礼盒，还有一台一直放着圣诞黑胶的唱机。

![圣诞观测站舱内](maps/merry-christmas-miss-ranran/images/cockpit.jpg)

| 深空航线 | 礼盒与潮玩 |
| :---: | :---: |
| ![深空航线](maps/merry-christmas-miss-ranran/images/deep-space.jpg) | ![礼盒与潮玩](maps/merry-christmas-miss-ranran/images/gift-blast.jpg) |

**可以在里面做什么**

- 拆开六个礼盒，触发高斯泼溅粒子爆炸、爱心绽放和满地弹跳的糖果珠
- 摇圣诞树会掉铃铛，抽屉能一层层拉开，床铺掀开藏着手写明信片
- `V` 穿窗飞到舱外，360° 绕飞飞船和月球
- `G` 失重，`E` 切换工程线框视图，`H` 隐藏界面
- 内置 9:16 与 16:9 两套导演演示，一键自动运镜

> 国内网络另有一份镜像部署在腾讯云：[打开](https://merry-christmas-godfather-d5gue4af7d05465c7.webapps.tcloudbase.com/)（首次会提示测试域名，点「确定访问」即可）

---

## 技术

| | 渲染 | 特色 |
| --- | --- | --- |
| 亚特兰蒂斯度假村 | Three.js | 水面着色器、烘焙光照、可漫游第三人称角色 |
| 木叶村 · 深蓝夏夜祭典 | Three.js | Draco 压缩模型、烘焙贴图、自定义角色控制 |
| 圣诞快乐，冉然小姐 | Three.js + SparkJS | 3D 高斯泼溅、UnrealBloom 后处理、Web Audio 实时合成音效 |

三张地图都是纯静态站点：零后端、零数据库，构建产物丢到任何静态托管上就能跑。

## 本地运行

安装 Node.js 22.12 或更新版本，在仓库根目录运行：

```sh
npm ci
npm run dev
```

终端会打印本机地址。也可以只跑某一张：

```sh
npm run dev --workspace atlantis-resort
npm run dev --workspace konoha-night-festival
npm run dev --workspace merry-christmas-miss-ranran
```

## 单独部署

「圣诞快乐，冉然小姐」除 GitHub Pages 外，另有一份腾讯云 CloudBase 部署，供国内网络直接访问：

[在腾讯云 CloudBase 上试玩](https://merry-christmas-godfather-d5gue4af7d05465c7.webapps.tcloudbase.com/)

首次打开 CloudBase 默认域名会显示测试域名提示，点「确定访问」即可进入场景。

## 加一张新地图

1. 在 `maps/` 内新建英文小写目录，例如 `maps/forest-world/`。放入可构建的网页源码和当前地图依赖的运行素材。
2. 在地图目录放入 `package.json` 和 `map.json`。地图的 `npm run build` 需要输出 `dist/index.html`，并使用相对资源路径。封面和场景图放在地图目录下的 `images/`。[现有地图清单示例](maps/atlantis-resort/map.json)
3. 在根目录运行 `npm install` 更新工作区锁文件，再运行 `npm run build`。首页目录、章节和试玩路径会随构建生成。清单中的 `added` 日期决定展示顺序。

作品集的静态网页输出到 `dist/`。地图试玩使用 `play/<地图目录>/`。每张地图都可以单独访问。

## 用 GitHub Pages 发布

仓库的 **Settings → Pages** 选择 **GitHub Actions** 作为发布源。提交到 `main` 后，部署工作流会构建作品集及各地图，并给每个作品生成指向该次发布源码的入口。[GitHub Pages 自定义工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

## 许可

**版权所有 © 2026 karlmoriaty**（[@karlmoriaty](https://github.com/karlmoriaty)）

- 作品集仓库：[karlmoriaty/3d-map-everywhere](https://github.com/karlmoriaty/3d-map-everywhere)
- 网页源码采用 MIT 许可证；地图的运行资产和第三方素材依照各自条款使用。[源码许可](LICENSE) · [素材说明](ASSETS.md)

作品集的整屏叙事与章节目录参考了 Lemo-Opuscar，展页使用项目里的真实试玩画面。[视觉参考](https://lemomo-ai.github.io/lemo-opuscar/zh/#s01)
