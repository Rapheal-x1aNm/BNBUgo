# BNBUgo 校园步行导航

在同一张校园地图上选择起点和终点，比较跨楼层行走时的最短路线和最低加权代价路线。A* 在一层和二层的道路栅格上搜索，通过已标注的楼梯和坡道换层。

下载并解压仓库后，用浏览器打开 [index.html](index.html)。在路网上依次点击起点和终点，或点击「示例路线」。点击路线方案即可切换显示，「保存路线图」可导出当前路线。网页与地图均可离线使用。

## 校园栅格图

| 地图 | 图片 |
| --- | --- |
| 带校园底图的双层路网 | [双层总图](maps/campus_grid_full_color.png) |
| 含地物与跨层通道编号的分类栅格 | [一层](maps/floor1_grid_highres.png) · [二层](maps/floor2_grid_highres.png) |
| 白底可通行路网 | [一层](maps/floor1_roads.png) · [二层](maps/floor2_roads.png) |

白底图使用各楼层原始栅格尺寸。蓝色代表宽路，青绿色代表小道，紫色代表楼梯，黄色代表坡道。

## 路线验证

在仓库根目录运行 `node tests/check_routes.js`（Node.js 18 或以上）。测试在相同的楼层和路段代价下对照 A* 和 Dijkstra 的结果，并检查跨层落点与地图点击的楼层匹配。

底图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。楼层划分、道路栅格和路线代价用于课程项目演示。
