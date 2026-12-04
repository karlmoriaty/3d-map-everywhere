# 3D 地图作品集

karlmoriaty 的可试玩地图作品集。每张地图都有独立的场景展示、网页源码和试玩地址。

[浏览作品集](https://karlmoriaty.github.io/3d-map-everywhere/) · [试玩 Atlantis Resort · 亚特兰蒂斯度假村](https://karlmoriaty.github.io/3d-map-everywhere/play/atlantis-resort/) · [地图源码](maps/atlantis-resort/)

[试玩木叶村 · 深蓝夏夜祭典](https://karlmoriaty.github.io/3d-map-everywhere/play/konoha-night-festival/) · [木叶村源码](maps/konoha-night-festival/)

## 本地预览

安装 Node.js 22.12 或更新版本，在仓库根目录运行下面的命令。终端会打印本机地址。

```sh
npm ci
npm run dev
```

## 单独部署

「圣诞快乐，冉然小姐」另有一份独立部署，供国内网络直接访问：

[在腾讯云 CloudBase 上试玩](https://merry-christmas-godfather-d5gue4af7d05465c7.webapps.tcloudbase.com/)

首次打开 CloudBase 默认域名会显示测试域名提示，点「确定访问」即可进入场景。

## 加一张新地图

1. 在 `maps/` 内新建英文目录，例如 `maps/forest-world/`。放入可构建的网页源码和当前地图依赖的运行素材。
2. 在地图目录放入 `package.json` 和 `map.json`。地图的 `npm run build` 需要输出 `dist/index.html`，并使用相对资源路径。封面和场景图放在地图目录下的 `images/`。 [现有地图清单示例](maps/atlantis-resort/map.json)
3. 在根目录运行 `npm install` 更新工作区锁文件，再运行 `npm run build`。首页目录、章节和试玩路径会随构建生成。清单中的 `added` 日期决定展示顺序。

作品集的静态网页输出到 `dist/`。地图试玩使用 `play/<地图目录>/`。每张地图都可以单独访问。

## 用 GitHub Pages 发布

仓库的 **Settings → Pages** 选择 **GitHub Actions** 作为发布源。提交到 `main` 后，部署工作流会构建作品集及各地图，并给每个作品生成指向该次发布源码的入口。 [GitHub Pages 自定义工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

## 许可

网页源码采用 MIT。地图的运行资产和第三方素材依照各自条款使用。 [源码许可](LICENSE) · [素材说明](ASSETS.md)

作品集的整屏叙事与章节目录参考了 Lemo-Opuscar，展页使用项目里的真实试玩画面。 [视觉参考](https://lemomo-ai.github.io/lemo-opuscar/zh/#s01)
