# Vanderbilt · The Hills at Daybreak

[Watch the film](https://vanderbilt-daybreak.jiahao-zhang.chatgpt.site/) · [Browse 12 views in 4K](https://vanderbilt-daybreak.jiahao-zhang.chatgpt.site/gallery) · [Walk the campus](https://vanderbilt-daybreak.jiahao-zhang.chatgpt.site/campus?lang=en)

An independent virtual portrait of Vanderbilt University in Nashville, Tennessee. The 40-second film moves from Wyatt Center to Kirkland Hall, Sony Building, the West End Tower and the engineering campus. The interactive tour lets you fly, walk, search for buildings and switch between English and Chinese.

![Twelve frames from the campus film](film/stills.jpg)

## Run locally

The website is ready to serve. From the repository root, run

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory web
```

Open [localhost:8080](http://localhost:8080/). The home page loads a poster and starts the film on demand. Phones use 720p HLS or MP4, while the desktop player uses 1080p. The optional WebGL 2 tour transfers about 140 MB and uses considerably more memory after decompression. A desktop browser is recommended.

## Edit the tour

Use Node.js 22 or newer. The editable Three.js code, pedestrian and rider animation, maps and bilingual guides live in [src](src). The eight terrain files in [web](web) form one gzip-compressed GLB stream, read in numerical order.

```sh
npm ci
npm run build
npm test
```

The build updates the browser bundle. The tests compare it to a clean build and check page links, playback assets and the mobile playlist. To change the player or gallery, edit [the homepage](web/index.html), [gallery](web/gallery.html), [stylesheet](web/screen.css) or [gallery controls](web/screen.js) directly. Deploy the contents of web to a static host.

## Film

Blender Cycles rendered 960 independent frames at 24 fps. The first 61 were downsampled from 4K and the remaining 899 were rendered at 1080p. The [production scripts](film/feature) include the shot list, animated camera paths, vegetation, materials, walkers, cyclists, scooter riders and film finishing. The original score and titles are in [film/cinema](film/cinema). These scripts document the production and require the separate Blender scene to render again. The repository includes the finished film and the web scene. It excludes the Blender project, raw frames and local rendering environment.

## Sources

This is an unofficial 3D reconstruction. Some facades, landscaping, routes and background buildings are approximate. The people are fictional. The model is for exploration and should not be used for navigation.

- [Map data](web/GEODATA.md) © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), with terrain and tree data from USGS 3DEP.
- [Architecture, guide and material references](web/SOURCES.md). Sky and surface textures from [Poly Haven](https://polyhaven.com/).
- [Three.js license](web/THREE-LICENSE.txt) and [GitHub Octicons license](web/OCTICONS-LICENSE.txt).

## 中文

[观看影片](https://vanderbilt-daybreak.jiahao-zhang.chatgpt.site/?lang=zh) · [4K 图集](https://vanderbilt-daybreak.jiahao-zhang.chatgpt.site/gallery?lang=zh) · [校园漫游](https://vanderbilt-daybreak.jiahao-zhang.chatgpt.site/campus?lang=zh)

这是独立制作的范德堡大学三维校园和短片。手机打开首页即可看片，完整 3D 漫游建议用电脑。按 WASD 移动，拖动鼠标转向，飞行时按空格上升。建筑细节和周边街景有近似处理，人物均为模拟角色。
