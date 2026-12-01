"use strict";

const graph = new CampusGraph(campusData);
const connectivity = graph.components();
const mainNetwork = connectivity.groups[0];
const onMainRoad = node => connectivity.labels[node] === mainNetwork.id;
const $ = id => document.getElementById(id);
const canvas = $("map");
const backgroundMap = new Image();
backgroundMap.onload = () => {
  paint();
  $("save").disabled = !route?.path.length;
};
backgroundMap.src = campusData.background_map.data_uri;

const floorName = f => f === 1 ? "一层" : "二层";
const namePoint = n => floorName(graph.level[n]) + "（" + graph.x[n] + ", " + graph.y[n] + "）";
const point = n => {
  const [ox,oy] = graph.floors.get(graph.level[n]).origin;
  return [graph.x[n]+ox+0.5, graph.y[n]+oy+0.5];
};
let startCandidates = [], goalCandidates = [];
let start, goal, distanceRoute, effortRoute, route,
  selectedObjective = "effort", picking = "start", view, framing = "full";
let segments = [], walkSteps = 0;

const metersPerSourcePixel = campusData.meters_per_source_pixel;
const numberText = value => new Intl.NumberFormat("zh-CN", {maximumFractionDigits:1}).format(value);
const lengthText = value => metersPerSourcePixel
  ? numberText(value * metersPerSourcePixel) + " 米"
  : numberText(value) + " 源图像素";
const effortText = value => metersPerSourcePixel
  ? numberText(value * metersPerSourcePixel) + " 加权米"
  : numberText(value) + " 加权长度单位";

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
    if (!node) return "待选";
    if (candidates.length === 1) return namePoint(node);
    return start && goal ? namePoint(node) + " · 楼层推定" : "匹配到两层道路，待另一端确定";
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
      ? "跨层路线：" + route.transfers.map(t => floorName(graph.level[t.from]) + " → " +
        floorName(graph.level[t.to]) + "，经 " + t.link.id + " 号" + t.link.name).join("；")
      : "本路线不跨层"
    : "当前两点无法连通";
  $("transferSummary").hidden = !route.path.length;
  $("save").disabled = !route.path.length || !backgroundMap.complete || !backgroundMap.naturalWidth;
  $("distanceOption").setAttribute("aria-pressed", String(selectedObjective === "distance"));
  $("effortOption").setAttribute("aria-pressed", String(selectedObjective === "effort"));
  $("distanceOption").disabled = !distanceRoute.path.length;
  $("effortOption").disabled = !effortRoute.path.length;
  $("distanceMetric").textContent = distanceRoute.path.length ? lengthText(distanceRoute.distance) : "无法到达";
  $("distanceMeta").textContent = distanceRoute.path.length ? "总代价 " + effortText(distanceRoute.effort) : "";
  $("effortMetric").textContent = effortRoute.path.length ? effortText(effortRoute.effort) : "无法到达";
  $("effortMeta").textContent = effortRoute.path.length ? "路线长度 " + lengthText(effortRoute.distance) : "";
  $("resultTitle").textContent = selectedObjective === "distance" ? "最短距离路线" : "最低总代价路线";
  const displayedValue = (selectedObjective === "distance" ? route.distance : route.effort) * metersPerSourcePixel;
  $("cost").textContent = route.path.length ? numberText(displayedValue) : "无法到达";
  $("costUnit").textContent = route.path.length
    ? selectedObjective === "distance"
      ? (metersPerSourcePixel ? "米" : "源图像素")
      : (metersPerSourcePixel ? "加权米" : "加权长度单位")
    : "";
  const transferLength = route.transfers.reduce((n,t) => n+t.length, 0);
  const transferEffort = route.transfers.reduce((n,t) => n+t.effortCost, 0);
  $("breakdown").textContent = route.path.length
    ? "路线总长 " + lengthText(route.distance) + "；加权总代价 " + effortText(route.effort) +
      "。同层步行 " + walkSteps + " 格，跨层 " + route.transfers.length +
      " 段，长度 " + lengthText(transferLength) + "，代价 " + effortText(transferEffort) + "。"
    : "当前地图的道路和已接通的楼梯无法连通这两点，可重新选点。";
  const list = $("itinerary");
  list.replaceChildren();
  if (route.path.length) {
    const lines = [namePoint(start) + " 出发"];
    for (const t of route.transfers) lines.push("经 " + t.link.id + " 号" + t.link.name +
      "到" + floorName(graph.level[t.to]) + "（长度 " + lengthText(t.length) +
      "，加权代价 " + effortText(t.effortCost) + "）");
    lines.push(namePoint(goal) + " 到达");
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
  for (const [node,label,color] of [[start,"起","#00755d"],[goal,"终","#af3450"]]) {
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
  ctx.fillText(numberText(distance) + " m",x,y-5); ctx.strokeStyle = "#172d37"; ctx.lineWidth = 2;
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
  $("status").textContent = "示例路线";
}

function selectAt(sx,sy) {
  const x = (sx-view.dx)/view.scale, y = (sy-view.dy)/view.scale;
  const candidates = graph.mapCandidates(x,y,Math.min(12,7/view.scale),onMainRoad);
  if (!candidates.length) {
    $("status").textContent = "此处附近没有可通行道路，请重新点选。";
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
    $("status").textContent = startCandidates.length > 1 || goalCandidates.length > 1
      ? "道路重叠或等近，已按两点间最短可通行距离推定楼层。" : "路线已更新。";
  } else {
    $("status").textContent = start ? "起点已选，请点选终点。" : "终点已选，请点选起点。";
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
  const title = selectedObjective === "distance" ? "校园双层最短距离路线" : "校园双层最低总代价路线";
  const value = selectedObjective === "distance" ? lengthText(route.distance) : effortText(route.effort);
  ctx.fillText(title + "   ·   " + value,28,43); ctx.font = "18px 'Microsoft YaHei',sans-serif";
  ctx.fillText(namePoint(start) + " → " + namePoint(goal) + "     总长 " + lengthText(route.distance) +
    "，总代价 " + effortText(route.effort) + "，跨层 " + route.transfers.length + " 段",28,79);
  ctx.save(); ctx.translate(26,105); draw(ctx,fit("route",1788,665),1788,665); ctx.restore();
  ctx.textAlign = "right"; ctx.fillStyle = "#50666d"; ctx.font = "13px 'Microsoft YaHei',sans-serif";
  ctx.fillText("地图数据 © OpenStreetMap contributors",surface.width-28,surface.height-10); ctx.textAlign = "left";
  const download = document.createElement("a");
  const safeValue = ((selectedObjective === "distance" ? route.distance : route.effort) * metersPerSourcePixel).toFixed(1);
  download.download = (selectedObjective === "distance" ? "校园双层最短距离路线-" : "校园双层最低代价路线-") + safeValue + ".png";
  download.href = surface.toDataURL("image/png"); download.click();
}

$("startPick").onclick = () => { setPicking("start"); $("status").textContent = "请选择起点。"; };
$("goalPick").onclick = () => { setPicking("goal"); $("status").textContent = "请选择终点。"; };
$("in").onclick = () => zoom(1.5,canvas.clientWidth/2,canvas.clientHeight/2);
$("out").onclick = () => zoom(1/1.5,canvas.clientWidth/2,canvas.clientHeight/2);
$("full").onclick = () => { framing = "full"; paint(); };
$("focus").onclick = () => { framing = "route"; paint(); };
$("save").onclick = saveMap;
$("distanceOption").onclick = () => { selectedObjective = "distance"; displayRoute(); paint(); };
$("effortOption").onclick = () => { selectedObjective = "effort"; displayRoute(); paint(); };
$("example").onclick = example;
setPicking("start"); updateEndpoints(); paint();
new ResizeObserver(paint).observe(canvas.parentElement);
