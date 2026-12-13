# Vanderbilt · The Hills at Daybreak

这是一部独立制作的虚拟校园建筑短片，基于 Nashville 的 Vanderbilt 校园三维重建。建筑外观、绿化、街景和人群均为模拟，部分结构和位置取自估算。演职人员为程序建模的虚拟角色。配乐与环境声音轨沿用本项目此前制作的版本。

## 影片

- 本地高清母版为 Vanderbilt-Pathtraced-HD.mp4，分辨率 1920 × 1080，24 fps，40 秒。播放器可选 Landmarks 英文字幕。网页采用独立压缩版本，手机优先播放 720p HLS 或 MP4。
- Blender Cycles 在 Apple Metal 上逐帧渲染 960 张图。采用固定随机种子、自适应采样、每像素最多 24 样本、OpenImageDenoise、光圈景深和 0.48 帧快门。前 61 帧从原生 4K 缩到 1080p，其余 899 帧为原生 1080p。后期对两组素材做锐度匹配，叠加片名、色彩转换、轻微降噪和片尾渐隐。无插帧或单张图像重投影运镜。
- 网页图集的 12 张独立 4K 静帧关闭运动模糊和镜头虚化，每像素上限 32 样本。3D 漫游采用浏览器实时渲染。二者的光照、角色位置和可见细节有差别。
- 影片中有 27 名步行者、6 名自行车骑手和 4 名电动滑板车骑手，分布在不同镜头中。互动版有 780 名行人、39 名自行车骑手和 31 名电动滑板车骑手。均沿预设路线运动。

## 编辑与核查

Vanderbilt-Pathtraced.blend 已打包材质，使用 Blender 4.5 LTS 打开。时间轴标记绑定了 12 台相机。工程保留原生 4K 设置，按当前影片规格重新渲染可将分辨率比例设为 50%。脚本位于 work/feature 下，独立调用前切到 work 工作目录。engine.py 用本机 bpy 4.5.17 和 Metal，run.py 管理断点，trace.py 写出 PNG 和逐帧记录，mastering.py 校验输入并调用本机 FFmpeg，review.py 检查镜头内亮度突变和运动。全新重渲请使用独立目录，以免复用旧检查点。此工程包用于编辑和查阅，未包含本机 Python 环境、原始地图数据或中间帧。现有场景可以直接从 Blender 渲染。

Vanderbilt-Pathtraced-Frames.json 记录每一帧的机位、渲染引擎、耗时和 PNG 哈希。前 61 帧另有 original_size 和 original_sha256。哈希指编码前的图像文件。

## 章节

| 开始 | 地点 |
| --- | --- |
| 00:00 | Wyatt Center |
| 00:04 | Kirkland Hall |
| 00:07 | Sony Building |
| 00:10 | West End Tower |
| 00:13 | E. Bronson Ingram College |
| 00:16 | Peabody Library |
| 00:20 | Engineering and Science Building |
| 00:24 | ISIS Building |
| 00:27 | Old Gym |
| 00:30 | Kirkland Hall · Portico |
| 00:32 | Kirkland Hall · Clock |
| 00:36 | Historic Campus |

© OpenStreetMap contributors，地理数据使用 ODbL 1.0。高程与树冠参考 USGS 3DEP，天空和部分纹理来自 Poly Haven。资料链接见 GEODATA.md、SOURCES.md。Three.js 版权说明附于网页。
