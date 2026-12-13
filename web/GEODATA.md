# Vanderbilt 校园模型的地理数据

源码包已附处理后的 JSON、铺装遮罩和地面贴图。直接重建模型可跳过下文的 GIS 预处理。原始州级地图、激光雷达分块和 `points.npy` 未随包分发。

## 来源与署名

- 建筑轮廓、道路、步道、停车场、场地与校园边界来自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。本项目的 OSM 衍生地理数据库按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。原始文件为 [Geofabrik 的 Tennessee 提取包](https://download.geofabrik.de/north-america/us/tennessee.html)，PBF 头记录的快照时间为 2026-12-11 21:21:20 UTC。再发布时请保留署名和许可链接。
- 高程、楼高和树冠估计使用 [USGS 3DEP 公共点云](https://registry.opendata.aws/usgs-lidar/)，采用 2022 年 Davidson County 的 [TN_DavidsonCo_1_2022 数据集](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/TN_DavidsonCo_1_2022/ept.json)。感谢美国地质调查局提供公共领域数据。
- 建筑名称和外观可对照 [Vanderbilt 校园地图](https://www.vanderbilt.edu/map/)。立面由代码构造。树木位置来自点云推算、程序补植及手工调整，未使用校方逐株普查数据库。

## 更新地理数据

在脚本所在目录运行。下列步骤会覆盖同名文件，建议在副本中操作。本次预处理使用 Python 3.11、osmium、Shapely 2.1.2、NumPy、SciPy、Pillow 和带 lazrs 的 laspy。

| 步骤 | 输入与依赖 | 输出 |
|---|---|---|
| `python extract.py` | 将 Tennessee 的 `.osm.pbf` 保存为 `tn.pbf`。用 osmium 读取并用 Shapely 拼合多边形边界 | `geo.json` 地物、`buildings.json` 建筑轮廓、`nodes.json` 辅助点位 |
| `python lidar.py` | 可与上一步独立运行。通过 curl 取 EPT 索引和 LAZ 分块，缓存至 `lidar/`，用 laspy 和 NumPy 解码 | `points.npy`，四行依次为 X、Z、高程、分类。本次裁切后共 5,661,704 点 |
| `python layout.py` | 经 `inspectgeo.py` 读取 `geo.json` 和 `buildings.json`，另需 `points.npy`、随包的 `views.json` 和 `sight.json`。需有 `tex/` 目录 | `stock.json` 建筑参数、`alt.json` 地形、`trees.json` 树木、`sites.json` 街具、`plan.json` 导览图、`tex/terrain.jpg` 地表贴图 |
| `python sonyTerrain.py` | 在重跑 layout 后校正 Horton Ave 与 Sony Building 前庭、后院标高 | alt.json 局部标高 |
| `python curbs.py` | 读取 `geo.json`、`stock.json`、`plan.json`、`views.json`，并从 `places.js` 和 `furniture.js` 提取视点与步道参数 | `paving-data.json` 铺装几何和 `grassExcludes.js` 草地遮罩 |

最后重新构建场景。`build.js` 会更新 `views.json`，修改视点后可再跑后两步以同步植被避让和近景铺装。若替换地图快照，请核对脚本中固定的 OSM 编号、施工范围和手工路径。若点云下载有缺块，先检查日志和点数，缺口可能被后续插值掩盖。

## 坐标与精度

原点位于北纬 36.145°、西经 86.802°。X 向东、Z 向南、Y 向上，单位约为米。OSM 坐标按每度经度 90,000 米、每度纬度 111,000 米近似换算。地形覆盖 2,560 × 2,240 米，点云仅覆盖中部，外围以邻近值延拓。地面经平滑、局部整平后按 `(高程 − 165) × 0.85` 转换，最终网格间距 5 米。

楼高参考轮廓内离地高度的第 55 和第 90 百分位，重点建筑另行建模。2026 年初秋是场景设定，地图、点云和施工参考分属不同时期。路宽、树冠、街具与施工进度均有估算，模型仅供浏览，不宜用于测绘或现场导航。

本轮根据模型中的车行道边线微调了三棵树干的落点。四处近景园艺的草地边界依据地面底图、步道和建筑轮廓估算。原始取样见 `work/field-samples.py`，结果见 `work/field-samples.gz`。
