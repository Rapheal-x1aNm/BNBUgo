"use strict";

const graph = new CampusGraph(campusData);
const connectivity = graph.components();
const mainNetwork = connectivity.groups[0];
const onMainRoad = node => connectivity.labels[node] === mainNetwork.id;
const $ = id => document.getElementById(id);
const canvas = $("map");
let language = "zh";
let statusKey = "selectStart";
const translations = {
  zh: {
    pageTitle: "校园寻路 · 双层步行地图",
    appTitle: "校园步行路线",
    languageLabel: "界面语言",
    startGoalTitle: "起点与终点",
    startLabel: "设置起点",
    destinationLabel: "设置终点",
    startMarker: "起",
    destinationMarker: "终",
    routeOptionsTitle: "路线方案",
    distanceLabel: "最短距离",
    effortLabel: "最低总代价",
    resultTitle: "路线结果",
    exampleLabel: "示例路线",
    saveLabel: "保存路线图",
    mapNotesTitle: "地图与代价说明",
    distanceNotes: "最短距离路线只比较路段长度。最低总代价路线把每段长度乘以基础代价后相加。宽路基础代价为 1，小道为 1.5，楼梯为 3，坡道上行为 3、下行为 0.5。跨层连接同样按其描绘长度乘方向基础代价。起点不计代价。",
    mapNotes: "路线计算使用各楼层独立的白底栅格。示意图同时显示一层和二层，只叠加当前导航路线、起终点和路线经过的跨层点，底图保留地名与建筑标识。地图按左下角 50 m 比例尺校准，约 1 个源图像素对应 0.37 m。图中的 100 ft 为英制刻度，100 ft 等于 30.48 m。",
    coordinateNotes: "坐标为各楼层的（列，行），从左上角的（0，0）起算。15、19 号已接入二层道路。至善路西侧经 18 号上到二层中段，东侧经 18E 回到一层。部分道路在当前栅格中断开，上下层落点及实际通行条件仍待现场核实。",
    mapSection: "交互校园地图",
    mapTitle: "校园地图",
    zoomOut: "缩小",
    zoomIn: "放大",
    fitMap: "全图",
    focusRoute: "定位路线",
    canvasLabel: "一层和二层合并校园地图及导航路线",
    canvasFallback: "请使用支持画布的浏览器打开。",
    legendFloor1: "一层路线（实线）",
    legendFloor2: "二层路线（虚线）",
    legendStart: "起点",
    legendDestination: "终点",
    legendTransfer: "跨层连接点",
    attribution: "地图数据 © OpenStreetMap contributors",
    floor1: "一层",
    floor2: "二层",
    meters: "米",
    sourcePixels: "源图像素",
    weightedMeters: "加权米",
    weightedUnits: "加权长度单位",
    notSelected: "待选",
    floorInferred: "楼层推定",
    chooseOtherFloor: "匹配到两层道路，待另一端确定",
    transferHeading: "跨层路线：",
    via: "经",
    sameFloor: "本路线不跨层",
    disconnected: "当前两点无法连通",
    unreachable: "无法到达",
    totalCost: "总代价",
    routeLength: "路线长度",
    shortestRoute: "最短距离路线",
    lowestCostRoute: "最低总代价路线",
    weightedCost: "加权总代价",
    sameFloorSteps: "同层步行",
    cells: "格",
    transfers: "跨层",
    segments: "段",
    length: "长度",
    cost: "代价",
    noRoute: "当前地图中的道路和已接通楼梯无法连通这两点，请重新选点。",
    start: "出发",
    arrive: "到达",
    destination: "到达",
    exampleStatus: "示例路线",
    noRoad: "此处附近没有可通行道路，请重新点选。",
    inferredFloor: "道路重叠或等近，已按两点间最短可通行距离推定楼层。",
    updated: "路线已更新。",
    selectStart: "请选择起点。",
    selectDestination: "请选择终点。",
    startSelected: "起点已选，请点选终点。",
    destinationSelected: "终点已选，请点选起点。",
    exportDistanceTitle: "校园双层最短距离路线",
    exportCostTitle: "校园双层最低总代价路线",
    mapData: "地图数据 © OpenStreetMap contributors",
    meterShort: "米"
  },
  en: {
    pageTitle: "Campus Pathfinding · Two-Floor Walking Map",
    appTitle: "Campus Walking Routes",
    languageLabel: "Interface language",
    startGoalTitle: "Start and destination",
    startLabel: "Set start",
    destinationLabel: "Set destination",
    startMarker: "S",
    destinationMarker: "G",
    routeOptionsTitle: "Route options",
    distanceLabel: "Shortest distance",
    effortLabel: "Lowest weighted cost",
    resultTitle: "Route results",
    exampleLabel: "Example route",
    saveLabel: "Save route image",
    mapNotesTitle: "Map and cost notes",
    distanceNotes: "The shortest-distance route compares segment lengths only. The lowest-cost route sums each segment length multiplied by its base cost. Base costs are 1 for wide roads, 1.5 for paths, 3 for stairs, and 3 uphill or 0.5 downhill for ramps. Floor transfers use their drawn length and direction-specific base cost. The start point has no cost.",
    mapNotes: "Route search uses a separate white-background grid for each floor. The map shows both floors and overlays the selected route, its endpoints, and the transfer points it uses. Place names and building labels remain on the basemap. The map is calibrated against the 50 m scale at the lower left, with about 0.37 m per source pixel. The 100 ft mark is an imperial scale and equals 30.48 m.",
    coordinateNotes: "Coordinates are given as (column, row) for each floor, starting at (0, 0) in the upper-left corner. Transfers 15 and 19 connect to Floor 2. West of Zhishan Road, transfer 18 leads to the middle of Floor 2. On the east side, transfer 18E returns to Floor 1. Some roads are disconnected in the current grids. Transfer endpoints and on-site accessibility still need verification.",
    mapSection: "Interactive campus map",
    mapTitle: "Campus map",
    zoomOut: "Zoom out",
    zoomIn: "Zoom in",
    fitMap: "Fit map",
    focusRoute: "Focus route",
    canvasLabel: "Combined campus map and route for Floors 1 and 2",
    canvasFallback: "Open in a browser that supports canvas.",
    legendFloor1: "Floor 1 route (solid)",
    legendFloor2: "Floor 2 route (dashed)",
    legendStart: "Start",
    legendDestination: "Destination",
    legendTransfer: "Floor transfer",
    attribution: "Map data © OpenStreetMap contributors",
    floor1: "Floor 1",
    floor2: "Floor 2",
    meters: "m",
    sourcePixels: "source px",
    weightedMeters: "weighted m",
    weightedUnits: "weighted units",
    notSelected: "Not selected",
    floorInferred: "floor inferred",
    chooseOtherFloor: "Matches roads on both floors. Select the other endpoint to infer the floor.",
    transferHeading: "Floor transfers: ",
    via: "via",
    sameFloor: "This route stays on one floor",
    disconnected: "These points are not connected",
    unreachable: "Unreachable",
    totalCost: "Total cost",
    routeLength: "Route length",
    shortestRoute: "Shortest-distance route",
    lowestCostRoute: "Lowest-cost route",
    weightedCost: "Weighted cost",
    sameFloorSteps: "Same-floor steps",
    cells: "cells",
    transfers: "Transfers",
    segments: "segments",
    length: "length",
    cost: "cost",
    noRoute: "The mapped roads and connected stairs do not link these points. Please choose different points.",
    start: "Start",
    arrive: "to",
    destination: "Destination",
    exampleStatus: "Example route",
    noRoad: "No walkable road was found nearby. Please choose another point.",
    inferredFloor: "Roads overlap or are equally close. The floor was inferred from the shortest walkable distance between the points.",
    updated: "Route updated.",
    selectStart: "Select a start point.",
    selectDestination: "Select a destination.",
    startSelected: "Start selected. Choose a destination.",
    destinationSelected: "Destination selected. Choose a start.",
    exportDistanceTitle: "BNBU Campus Shortest-Distance Route",
    exportCostTitle: "BNBU Campus Lowest-Cost Route",
    mapData: "Map data © OpenStreetMap contributors",
    meterShort: "m"
  }
};
const t = key => translations[language][key];
function applyStaticLanguage() {
  const labels = {
    pageTitle: "pageTitle", appTitle: "appTitle", startGoalTitle: "startGoalTitle",
    startLabel: "startLabel", destinationLabel: "destinationLabel", startMarker: "startPin",
    destinationMarker: "goalPin", routeOptionsTitle: "routeOptionsTitle", distanceLabel: "distanceLabel",
    effortLabel: "effortLabel", resultTitle: "resultTitle", exampleLabel: "example",
    saveLabel: "save", mapNotesTitle: "mapNotesTitle", distanceNotes: "distanceNotes",
    mapNotes: "mapNotes", coordinateNotes: "coordinateNotes", mapSection: "mapSection",
    mapTitle: "mapTitle", zoomOut: "out", zoomIn: "in", fitMap: "full", focusRoute: "focus",
    canvasLabel: "map", canvasFallback: "mapFallback", legendFloor1: "legendFloor1",
    legendFloor2: "legendFloor2", legendStart: "legendStart", legendDestination: "legendDestination",
    legendTransfer: "legendTransferLabel", attribution: "attribution"
  };
  for (const [key, id] of Object.entries(labels)) $(id).textContent = t(key);
  document.title = t("pageTitle");
  $("pageTitle").textContent = t("pageTitle");
  $("mapSection").setAttribute("aria-label", t("mapSection"));
  canvas.setAttribute("aria-label", t("canvasLabel"));
  $("out").setAttribute("aria-label", t("zoomOut"));
  $("in").setAttribute("aria-label", t("zoomIn"));
  $("languageToggle").setAttribute("aria-label", t("languageLabel"));
  $("chineseButton").setAttribute("aria-pressed", String(language === "zh"));
  $("englishButton").setAttribute("aria-pressed", String(language === "en"));
  document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
}
function setStatus(key) {
  statusKey = key;
  $("status").textContent = t(key);
}
const backgroundMap = new Image();
backgroundMap.onload = () => {
  paint();
  $("save").disabled = !route?.path.length;
};
backgroundMap.src = campusData.background_map.data_uri;

const floorName = f => f === 1 ? t("floor1") : t("floor2");
const transferNames = {
  "01": "T29 east long staircase",
  "02": "V25 / near Mixue Ice Cream & Tea",
  "03": "north of the English Language Centre on Mingde Road",
  "04": "beside the Office of International Development at T4",
  "05": "northwest of the Learning Resource Centre",
  "06A": "parallel staircase east of T2 / near Luckin Coffee",
  "07": "south of Central Lake / near the Cultural and Creative Tribe",
  "08": "long staircase inside T29",
  "09": "short staircase beside the road northeast of T5",
  "10": "west of the Student Affairs Office",
  "11": "east of the English Language Centre",
  "12": "diagonal long staircase south of the Learning Resource Centre",
  "13": "ramp at the southwest corner of Central Lake",
  "14": "staircase at the east plaza on University Avenue",
  "15": "short staircase by Huixian Village Plaza",
  "16": "short staircase south of the Learning Resource Centre",
  "17": "staircase beside 7-Eleven",
  "18": "long ramp on Zhishan Road",
  "19": "long ramp north of the gymnasium",
  "18E": "east-side downhill ramp on Zhishan Road"
};
const transferName = link => language === "zh" ? link.name : transferNames[link.id] || link.id;
const namePoint = n => language === "zh"
  ? floorName(graph.level[n]) + "（" + graph.x[n] + "，" + graph.y[n] + "）"
  : floorName(graph.level[n]) + " (" + graph.x[n] + ", " + graph.y[n] + ")";
const point = n => {
  const [ox,oy] = graph.floors.get(graph.level[n]).origin;
  return [graph.x[n]+ox+0.5, graph.y[n]+oy+0.5];
};
let startCandidates = [], goalCandidates = [];
let start, goal, distanceRoute, effortRoute, route,
  selectedObjective = "effort", picking = "start", view, framing = "full";
let segments = [], walkSteps = 0;

const metersPerSourcePixel = campusData.meters_per_source_pixel;
const numberText = value => new Intl.NumberFormat(language === "zh" ? "zh-CN" : "en-US", {maximumFractionDigits:1}).format(value);
const lengthText = value => metersPerSourcePixel
  ? numberText(value * metersPerSourcePixel) + " " + t("meters")
  : numberText(value) + " " + t("sourcePixels");
const effortText = value => metersPerSourcePixel
  ? numberText(value * metersPerSourcePixel) + " " + t("weightedMeters")
  : numberText(value) + " " + t("weightedUnits");

function setPicking(value) {
  picking = value;
  $("startPick").setAttribute("aria-pressed", String(value === "start"));
  $("goalPick").setAttribute("aria-pressed", String(value === "goal"));
}

function updateEndpoints() {
  start = startCandidates[0];
  goal = goalCandidates[0];
  if (start && goal) {
    const resolved = graph.resolveMapEndpoints(startCandidates,goalCandidates);
    start = resolved.start;
    goal = resolved.goal;
    distanceRoute = resolved.route;
    effortRoute = graph.search(start,goal,true,"effort");
  }
  const describe = (node, candidates) => {
    if (!node) return t("notSelected");
    if (candidates.length === 1) return namePoint(node);
    return start && goal
      ? namePoint(node) + " · " + t("floorInferred")
      : t("chooseOtherFloor");
  };
  $("startText").textContent = describe(start,startCandidates);
  $("goalText").textContent = describe(goal,goalCandidates);
  $("focus").disabled = !start && !goal;
  if (start && goal) displayRoute();
}

function displayRoute() {
  route = selectedObjective === "distance" ? distanceRoute : effortRoute;
  segments = [];
  for (const n of route.path) {
    const last = segments[segments.length-1];
    if (!last || last.floor !== graph.level[n]) segments.push({floor:graph.level[n], nodes:[n]});
    else last.nodes.push(n);
  }
  walkSteps = Math.max(0, route.path.length - 1 - route.transfers.length);
  $("transferLegend").hidden = route.transfers.length === 0;
  $("transferSummary").textContent = route.path.length
    ? route.transfers.length
      ? t("transferHeading") + route.transfers.map(transfer => {
        const from = floorName(graph.level[transfer.from]);
        const to = floorName(graph.level[transfer.to]);
        return language === "zh"
          ? from + " → " + to + "，经 " + transfer.link.id + " 号" + transferName(transfer.link)
          : from + " → " + to + ", via " + transfer.link.id + " " + transferName(transfer.link);
      }).join(language === "zh" ? "；" : "; ")
      : t("sameFloor")
    : t("disconnected");
  $("transferSummary").hidden = !route.path.length;
  $("save").disabled = !route.path.length || !backgroundMap.complete || !backgroundMap.naturalWidth;
  $("distanceOption").setAttribute("aria-pressed", String(selectedObjective === "distance"));
  $("effortOption").setAttribute("aria-pressed", String(selectedObjective === "effort"));
  $("distanceOption").disabled = !distanceRoute.path.length;
  $("effortOption").disabled = !effortRoute.path.length;
  $("distanceMetric").textContent = distanceRoute.path.length ? lengthText(distanceRoute.distance) : t("unreachable");
  $("distanceMeta").textContent = distanceRoute.path.length ? t("totalCost") + " " + effortText(distanceRoute.effort) : "";
  $("effortMetric").textContent = effortRoute.path.length ? effortText(effortRoute.effort) : t("unreachable");
  $("effortMeta").textContent = effortRoute.path.length ? t("routeLength") + " " + lengthText(effortRoute.distance) : "";
  $("resultTitle").textContent = selectedObjective === "distance" ? t("shortestRoute") : t("lowestCostRoute");
  const displayedValue = (selectedObjective === "distance" ? route.distance : route.effort) * metersPerSourcePixel;
  $("cost").textContent = route.path.length ? numberText(displayedValue) : t("unreachable");
  $("costUnit").textContent = route.path.length
    ? selectedObjective === "distance"
      ? (metersPerSourcePixel ? t("meters") : t("sourcePixels"))
      : (metersPerSourcePixel ? t("weightedMeters") : t("weightedUnits"))
    : "";
  const transferLength = route.transfers.reduce((n,t) => n+t.length, 0);
  const transferEffort = route.transfers.reduce((n,t) => n+t.effortCost, 0);
  $("breakdown").textContent = route.path.length
    ? language === "zh"
      ? "路线总长 " + lengthText(route.distance) + "；加权总代价 " + effortText(route.effort) +
        "。同层步行 " + walkSteps + " 格，跨层 " + route.transfers.length + " 段，长度 " +
        lengthText(transferLength) + "，代价 " + effortText(transferEffort) + "。"
      : "Route length " + lengthText(route.distance) + "; weighted cost " + effortText(route.effort) +
        ". Same-floor steps " + walkSteps + " cells; " + route.transfers.length + " transfers, " +
        lengthText(transferLength) + " long, with a cost of " + effortText(transferEffort) + "."
    : t("noRoute");
  const list = $("itinerary");
  list.replaceChildren();
  if (route.path.length) {
    const lines = [namePoint(start) + " " + t("start")];
    for (const transfer of route.transfers) lines.push(language === "zh"
      ? "经 " + transfer.link.id + " 号" + transferName(transfer.link) + " 到" + floorName(graph.level[transfer.to]) +
        "（长度 " + lengthText(transfer.length) + "，加权代价 " + effortText(transfer.effortCost) + "）"
      : "Via " + transfer.link.id + " " + transferName(transfer.link) + " to " + floorName(graph.level[transfer.to]) +
        " (length " + lengthText(transfer.length) + ", weighted cost " + effortText(transfer.effortCost) + ")");
    lines.push(namePoint(goal) + " " + t("destination"));
    for (const line of lines) {
      const item = document.createElement("li"); item.textContent = line; list.append(item);
    }
  }
}

function fit(mode,width,height) {
  const mapWidth = campusData.background_map.width, mapHeight = campusData.background_map.height;
  let xmin = 0, xmax = mapWidth, ymin = 0, ymax = mapHeight;
  if (mode === "route") {
    const nodes = route?.path.length ? route.path : [start,goal].filter(Boolean);
    if (nodes.length) {
      const points = nodes.map(point);
      xmin = Math.min(...points.map(p => p[0])) - 64;
      xmax = Math.max(...points.map(p => p[0])) + 64;
      ymin = Math.min(...points.map(p => p[1])) - 64;
      ymax = Math.max(...points.map(p => p[1])) + 64;
    }
  }
  const scale = Math.min(width/(xmax-xmin), height/(ymax-ymin)) * 0.94;
  return {scale, dx:(width-(xmin+xmax)*scale)/2, dy:(height-(ymin+ymax)*scale)/2};
}

function sourcePoint(n) { return point(n); }

// Both floors use the common source-map coordinate system. The white route grid remains the search model.
function draw(ctx, camera, width, height) {
  const {scale,dx,dy} = camera;
  const screen = (x,y) => [dx+x*scale, dy+y*scale];
  const at = n => screen(...sourcePoint(n));
  ctx.save();
  ctx.beginPath(); ctx.rect(0,0,width,height); ctx.clip();
  ctx.fillStyle = "#fff"; ctx.fillRect(0,0,width,height);
  if (backgroundMap.complete && backgroundMap.naturalWidth) {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(backgroundMap,dx,dy,backgroundMap.naturalWidth*scale,backgroundMap.naturalHeight*scale);
  }
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  const floorColors = {1:"#b42b53",2:"#245ea8"};
  for (const seg of segments) {
    if (seg.nodes.length < 2) continue;
    ctx.beginPath();
    seg.nodes.forEach((n,i) => {
      const [x,y] = at(n);
      if (i === 0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    });
    ctx.strokeStyle = "white"; ctx.lineWidth = 8; ctx.stroke();
    ctx.strokeStyle = floorColors[seg.floor]; ctx.lineWidth = 4;
    ctx.setLineDash(seg.floor === 2 ? [10,6] : []); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.font = "bold 12px 'Microsoft YaHei',sans-serif"; ctx.textBaseline = "middle";
  for (const transfer of route?.transfers || []) {
    const from = at(transfer.from), to = at(transfer.to);
    ctx.strokeStyle = "#bf600e"; ctx.lineWidth = 2.5; ctx.setLineDash([7,5]);
    ctx.beginPath(); ctx.moveTo(...from); ctx.lineTo(...to); ctx.stroke(); ctx.setLineDash([]);
    const midX = (from[0]+to[0])/2, midY = (from[1]+to[1])/2;
    ctx.fillStyle = "#bf600e"; ctx.beginPath(); ctx.arc(midX,midY,7,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle = "white"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeText(transfer.link.id,midX+10,midY); ctx.fillText(transfer.link.id,midX+10,midY);
    for (const node of [transfer.from,transfer.to]) {
      const [x,y] = at(node); ctx.fillStyle = "#bf600e";
      ctx.beginPath(); ctx.arc(x,y,6,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle = "white"; ctx.lineWidth = 1.5; ctx.stroke();
    }
  }
  for (const [node,label,color] of [[start,t("startMarker"),"#00755d"],[goal,t("destinationMarker"),"#af3450"]]) {
    if (!node) continue;
    const [x,y] = at(node);
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x,y-14); ctx.stroke();
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x,y-21,14,0,2*Math.PI); ctx.fill();
    ctx.strokeStyle = "white"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "white"; ctx.textAlign = "center"; ctx.fillText(label,x,y-21); ctx.textAlign = "left";
  }
  drawScaleBar(ctx,height,scale);
  ctx.restore();
}

function drawScaleBar(ctx,height,scale) {
  const metersPerScreenPixel = campusData.meters_per_source_pixel / scale;
  const targetMeters = 100 * metersPerScreenPixel;
  const magnitude = 10 ** Math.floor(Math.log10(targetMeters));
  const distance = [1,2,5,10].map(n => n*magnitude).filter(n => n <= targetMeters).at(-1) || magnitude;
  const barWidth = distance / metersPerScreenPixel, x = 16, y = height - 18;
  ctx.save(); ctx.fillStyle = "rgba(255,255,255,.93)"; ctx.fillRect(x-8,y-28,barWidth+18,38);
  ctx.fillStyle = "#172d37"; ctx.font = "12px 'Microsoft YaHei',sans-serif"; ctx.textBaseline = "bottom";
  ctx.fillText(numberText(distance) + " " + t("meterShort"),x,y-5); ctx.strokeStyle = "#172d37"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x,y-2); ctx.lineTo(x+barWidth,y-2); ctx.moveTo(x,y-7); ctx.lineTo(x,y+1);
  ctx.moveTo(x+barWidth,y-7); ctx.lineTo(x+barWidth,y+1); ctx.stroke(); ctx.restore();
}

function paint() {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  if (!width || !height) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 3);
  const pixelWidth = Math.round(width*ratio), pixelHeight = Math.round(height*ratio);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) { canvas.width = pixelWidth; canvas.height = pixelHeight; }
  if (!view || framing !== "manual") view = fit(framing,width,height);
  const ctx = canvas.getContext("2d"); ctx.setTransform(pixelWidth/width,0,0,pixelHeight/height,0,0);
  draw(ctx,view,width,height);
}

function example() {
  startCandidates = graph.mapCandidates(805.5,316.5,0,onMainRoad);
  goalCandidates = graph.mapCandidates(1066.5,350.5,0,onMainRoad);
  updateEndpoints(); setPicking("start"); framing = "route"; paint();
  setStatus("exampleStatus");
}

function selectAt(sx,sy) {
  const x = (sx-view.dx)/view.scale, y = (sy-view.dy)/view.scale;
  const candidates = graph.mapCandidates(x,y,Math.min(12,7/view.scale),onMainRoad);
  if (!candidates.length) {
    setStatus("noRoad");
    return;
  }
  if (picking === "start") {
    startCandidates = candidates;
    setPicking("goal");
  } else {
    goalCandidates = candidates;
    if (!start) setPicking("start");
  }
  framing = "manual"; updateEndpoints(); paint();
  if (route) {
    setStatus(startCandidates.length > 1 || goalCandidates.length > 1 ? "inferredFloor" : "updated");
  } else {
    setStatus(start ? "startSelected" : "destinationSelected");
  }
}

function zoom(factor,x,y) {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  const current = view || fit("full",width,height), base = fit("full",width,height).scale;
  const target = Math.max(base*0.6,Math.min(18,current.scale*factor)), k = target/current.scale;
  view = {scale:target,dx:x-(x-current.dx)*k,dy:y-(y-current.dy)*k}; framing = "manual"; paint();
}

let drag = null;
function position(e) { const box = canvas.getBoundingClientRect(); return [e.clientX-box.left,e.clientY-box.top]; }
canvas.onpointerdown = e => {
  if (!e.isPrimary || e.button !== 0) return;
  const [x,y] = position(e); drag = {x,y,dx:view.dx,dy:view.dy,moved:false}; canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = e => {
  if (!e.isPrimary || !drag) return;
  const [x,y] = position(e); if (Math.hypot(x-drag.x,y-drag.y) > 4) drag.moved = true;
  if (drag.moved) { framing = "manual"; view.dx = drag.dx+x-drag.x; view.dy = drag.dy+y-drag.y; paint(); }
};
canvas.onpointerup = e => {
  if (!e.isPrimary || !drag) return;
  const click = !drag.moved; drag = null; if (click) selectAt(...position(e));
};
canvas.onpointercancel = () => { drag = null; };
canvas.addEventListener("wheel", e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.2 : 1/1.2,...position(e)); },{passive:false});

function saveMap() {
  const surface = document.createElement("canvas"); surface.width = 1840; surface.height = 800;
  const ctx = surface.getContext("2d"); ctx.fillStyle = "white"; ctx.fillRect(0,0,surface.width,surface.height);
  ctx.fillStyle = "#172d37"; ctx.font = "bold 28px 'Microsoft YaHei',sans-serif";
  const title = selectedObjective === "distance" ? t("exportDistanceTitle") : t("exportCostTitle");
  const value = selectedObjective === "distance" ? lengthText(route.distance) : effortText(route.effort);
  ctx.fillText(title + "   ·   " + value,28,43); ctx.font = "18px 'Microsoft YaHei',sans-serif";
  const summary = language === "zh"
    ? namePoint(start) + " → " + namePoint(goal) + "     总长 " + lengthText(route.distance) +
      "，总代价 " + effortText(route.effort) + "，跨层 " + route.transfers.length + " 段"
    : namePoint(start) + " → " + namePoint(goal) + "     Route length " + lengthText(route.distance) +
      ", weighted cost " + effortText(route.effort) + ", transfers " + route.transfers.length;
  ctx.fillText(summary,28,79);
  ctx.save(); ctx.translate(26,105); draw(ctx,fit("route",1788,665),1788,665); ctx.restore();
  ctx.textAlign = "right"; ctx.fillStyle = "#50666d"; ctx.font = "13px 'Microsoft YaHei',sans-serif";
  ctx.fillText(t("mapData"),surface.width-28,surface.height-10); ctx.textAlign = "left";
  const download = document.createElement("a");
  const safeValue = ((selectedObjective === "distance" ? route.distance : route.effort) * metersPerSourcePixel).toFixed(1);
  const filePrefix = language === "zh"
    ? selectedObjective === "distance" ? "校园双层最短距离路线-" : "校园双层最低代价路线-"
    : selectedObjective === "distance" ? "BNBUgo-shortest-distance-" : "BNBUgo-lowest-cost-";
  download.download = filePrefix + safeValue + (language === "zh" ? "米.png" : "m.png");
  download.href = surface.toDataURL("image/png"); download.click();
}

$("startPick").onclick = () => { setPicking("start"); setStatus("selectStart"); };
$("goalPick").onclick = () => { setPicking("goal"); setStatus("selectDestination"); };
$("in").onclick = () => zoom(1.5,canvas.clientWidth/2,canvas.clientHeight/2);
$("out").onclick = () => zoom(1/1.5,canvas.clientWidth/2,canvas.clientHeight/2);
$("full").onclick = () => { framing = "full"; paint(); };
$("focus").onclick = () => { framing = "route"; paint(); };
$("save").onclick = saveMap;
$("distanceOption").onclick = () => { selectedObjective = "distance"; displayRoute(); paint(); };
$("effortOption").onclick = () => { selectedObjective = "effort"; displayRoute(); paint(); };
$("example").onclick = example;
function setLanguage(nextLanguage) {
  if (nextLanguage === language) return;
  language = nextLanguage;
  applyStaticLanguage();
  updateEndpoints();
  setStatus(statusKey);
  paint();
}
$("chineseButton").onclick = () => setLanguage("zh");
$("englishButton").onclick = () => setLanguage("en");
applyStaticLanguage();
setPicking("start"); updateEndpoints(); setStatus(statusKey); paint();
new ResizeObserver(paint).observe(canvas.parentElement);
