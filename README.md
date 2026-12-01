# BNBUgo 校园步行导航 / Campus Walking Route Planner

BNBUgo 是一个可离线使用的校园步行寻路网页。选择起点和终点后，可以查看最短距离路线和最低加权代价路线。程序使用 A* 在一层与二层的道路栅格上搜索，并通过标注的楼梯和坡道连接楼层。

BNBUgo is an offline campus walking route planner. Choose a start and destination to compare the shortest-distance route with the lowest weighted-cost route. A* searches the road grids for Floors 1 and 2, with marked stairs and ramps connecting the floors.

## 使用方法 / How to use

1. 下载并解压仓库，使用浏览器打开 [index.html](index.html)。<br>Download and extract the repository, then open [index.html](index.html) in a browser.
2. 在地图上依次选择起点和终点，或点击“示例路线 / Example route”。使用页面顶部的“中文 / English”按钮随时切换界面语言，切换时会保留当前路线和地图视图。选择路线方案可切换路线，点击“保存路线图 / Save route image”可导出图片。网页和地图均可离线使用。<br>Select a start and destination on the map, or choose “示例路线 / Example route”. Use the “中文 / English” buttons at the top to switch languages at any time. The current route and map view are preserved. Switch between route options and choose “保存路线图 / Save route image” to export an image. The app and maps work offline.

## 校园栅格图 / Campus grid maps

| 地图 / Map | 文件 / Files |
| --- | --- |
| 带校园底图的双层路网 / Two-floor road network over the campus basemap | [双层总图 / Combined map](maps/campus_grid_full_color.png) |
| 含地物与跨层通道编号的分类栅格 / Classified grids with landmarks and floor-transfer IDs | [一层 / Floor 1](maps/floor1_grid_highres.png) · [二层 / Floor 2](maps/floor2_grid_highres.png) |
| 白底可通行路网 / Walkable road grids on white backgrounds | [一层 / Floor 1](maps/floor1_roads.png) · [二层 / Floor 2](maps/floor2_roads.png) |

白底路网图保留各楼层原始栅格尺寸。蓝色表示宽路，青绿色表示小道，紫色表示楼梯，黄色表示坡道。

The white-background road grids retain the original pixel dimensions for each floor. Blue marks wide roads, teal marks paths, purple marks stairs, and yellow marks ramps.

## 路线验证 / Route checks

需要 Node.js 18 或更新版本。在仓库根目录运行 `node tests/check_routes.js`。检查程序会在相同地图和代价条件下比较 A* 与 Dijkstra 的路线，并检查跨层落点和地图点击对应的楼层。

Node.js 18 or later is required. Run `node tests/check_routes.js` from the repository root. The checker compares A* and Dijkstra routes under the same map and cost settings, and checks floor-transfer endpoints and floor matching for map clicks.

## 数据说明 / Data notes

底图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。楼层划分、道路栅格和路线代价用于课程项目演示；部分道路连接和实际通行条件仍需现场核实。

Basemap data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Floor divisions, road grids, and route costs are provided for a course project demonstration. Some road connections and on-site accessibility still require verification.
