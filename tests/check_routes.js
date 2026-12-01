// Run with Node.js 18+ from any directory.
"use strict";
const assert = require("node:assert/strict");
require("../campus_data.js");
const {CampusGraph} = require("../astar.js");
const graph = new CampusGraph(campusData);
let checks = 0;

function verify(start, goal, expected, objective = "effort") {
  const route = graph.search(start,goal,true,objective);
  const reference = graph.search(start,goal,false,objective);
  assert.equal(route.cost, reference.cost);
  assert.equal(route.cost, route[objective]);
  if (expected !== undefined) assert.equal(route.cost,expected);
  if (Number.isFinite(route.cost)) {
    assert.equal(route.path[0],start);
    assert.equal(route.path.at(-1),goal);
    let totalDistance = 0, totalEffort = 0, crossings = 0;
    for (let i = 1; i < route.path.length; i++) {
      const a = route.path[i-1], b = route.path[i];
      if (graph.level[a] === graph.level[b]) {
        assert.equal(Math.abs(graph.x[a]-graph.x[b])+Math.abs(graph.y[a]-graph.y[b]),1);
        totalDistance += 1;
        totalEffort += graph.walkingCost(a,b);
      } else {
        const t = route.transfers[crossings++];
        assert.equal(t.from,a); assert.equal(t.to,b);
        assert(graph.portals.get(a).some(e => e.to === b && graph.links[e.link] === t.link));
        const direction = graph.level[b] > graph.level[a] ? "up" : "down";
        const rate = t.link.transfer_costs[direction];
        assert.equal(t.length,t.link.length_source_pixels);
        assert.equal(t.rate,rate);
        assert.equal(t.effortCost,t.length*rate);
        assert.equal(t.cost,objective === "distance" ? t.length : t.effortCost);
        totalDistance += t.length;
        totalEffort += t.effortCost;
      }
    }
    assert.equal(crossings,route.transfers.length);
    assert.equal(totalDistance,route.distance);
    assert.equal(totalEffort,route.effort);
  } else {
    assert.equal(route.path.length,0);
  }
  checks++;
  return route;
}

function sameFloorConnected(floor, start, goal) {
  const queue = [start], seen = new Set(queue);
  for (let head = 0; head < queue.length; head++) {
    const node = queue[head];
    if (node === goal) return true;
    const x = graph.x[node], y = graph.y[node];
    for (const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]) {
      const next = graph.nodeAt(floor,x+dx,y+dy);
      if (next && !seen.has(next)) { seen.add(next); queue.push(next); }
    }
  }
  return false;
}

const start = graph.nodeAt(1,1012,726), goal = graph.nodeAt(2,740,837);
const exampleEffortRoute = verify(start,goal);
assert(exampleEffortRoute.transfers.length > 0);
verify(start,goal,undefined,"distance");
verify(goal,start);
verify(goal,start,undefined,"distance");
verify(goal,goal,0);
// The blue connection at the learning resource centre links this former island.
assert.equal(graph.nodeAt(1,1012,663),0); // Removed side of the small loop.
verify(graph.nodeAt(1,1010,663),goal);
assert.equal(graph.nodeAt(2,233,432),0);
const feedback = require("./route_feedback.json").floors;
for (const layer of graph.floors.values()) {
  const {floor,origin:[ox,oy]} = layer;
  for (const fragment of feedback[floor].remove) {
    let cells = 0;
    for (const [y,lo,hi] of fragment.runs) {
      for (let x=lo; x<=hi; x++) {
        assert.equal(graph.nodeAt(floor,x-ox,y-oy),0);
        cells++;
      }
    }
    assert.equal(cells,fragment.original_cells);
  }
  for (const road of feedback[floor].connect) {
    const toNode = ([x,y]) => graph.nodeAt(floor,x-ox,y-oy);
    const route = verify(toNode(road.points[0]),toNode(road.points.at(-1)));
    assert(Number.isFinite(route.cost) && !route.transfers.length,road.name);
  }
}
const blocked = graph.links.filter(l => !l.active).map(l => l.id);
assert.deepEqual(blocked,[]);
// Keep the rejected branches blocked and the confirmed junctions locally usable.
for (const [x,y] of [[1449,963],[1485,967],[1542,926],[1027,318],[960,352],
                     [936,768],[1058,891],[851,960],[901,1000]]) {
  assert.equal(graph.nodeAt(1,x,y),0);
}
const rampStart = graph.nodeAt(1,605,734), rampNext = graph.nodeAt(1,606,735);
const rampEnd = graph.nodeAt(1,733,857);
assert(rampStart && rampNext && rampEnd);
const firstFloor = graph.floors.get(1);
// The replacement footpath turns south at T2 before joining the existing east path.
const newWalkway = verify(graph.nodeAt(1,634,647), graph.nodeAt(1,858,808), 581.5);
assert.equal(newWalkway.transfers.length,0);
for (const [x,y,surface] of [[697,667,7],[819,740,7],[819,770,7],[844,805,8]]) {
  assert(newWalkway.path.some(node => Math.abs(graph.x[node]-x)+Math.abs(graph.y[node]-y)<=4));
  assert.equal(firstFloor.pixels[y*firstFloor.width+x],surface);
}
for (const [x,y] of [[648,618],[679,623],[790,659],[881,730],[899,741]]) {
  assert.equal(graph.nodeAt(1,x,y),0);
}
assert.equal(firstFloor.pixels[734 * firstFloor.width + 605],9);
assert.equal(firstFloor.pixels[857 * firstFloor.width + 733],9);
assert.equal(graph.walkingCost(rampStart,rampNext),3);
assert.equal(graph.walkingCost(rampNext,rampStart),0.5);
assert(sameFloorConnected(1,rampStart,rampEnd));
verify(rampStart,rampEnd);
verify(rampEnd,rampStart);
const lakeRampStart = graph.nodeAt(2,642,990), lakeRampNext = graph.nodeAt(2,643,989);
const lakeRampEnd = graph.nodeAt(2,731,899);
assert(lakeRampStart && lakeRampNext && lakeRampEnd);
const secondFloor = graph.floors.get(2);
assert.equal(secondFloor.pixels[990 * secondFloor.width + 642],9);
assert.equal(secondFloor.pixels[899 * secondFloor.width + 731],9);
assert.equal(graph.walkingCost(lakeRampStart,lakeRampNext),3);
assert.equal(graph.walkingCost(lakeRampNext,lakeRampStart),0.5);
assert(sameFloorConnected(2,lakeRampStart,lakeRampEnd));
verify(lakeRampStart,lakeRampEnd);
verify(lakeRampEnd,lakeRampStart);
for (const [x,y,u,v,cost] of [[569,821,572,822,4],[369,828,366,830,5],
  [729,848,727,851,10],[727,851,729,848,7.5],[785,886,781,890,9.5],[935,761,945,770,28.5],
  [0,395,0,405,10],[653,397,653,407,11],[873,1263,883,1263,10],
  [583,232,565,236,33],[405,410,422,407,29]]) {
  const route = verify(graph.nodeAt(1,x,y),graph.nodeAt(1,u,v),cost);
  assert.equal(route.transfers.length,0);
}
const west = graph.nodeAt(1,805,284), east = graph.nodeAt(1,1300,389);
assert.deepEqual(verify(west,east).transfers.map(t=>t.link.id),["18","18E"]);
assert.deepEqual(verify(east,west).transfers.map(t=>t.link.id),["18E","18"]);
assert(!graph.links.some(link=>link.id==="06B"));
for(const [x,y] of [[435,827],[712,907],[717,897],[700,916],[680,930],[683,1055],[1029,980],[1065,978],[1126,941],[496,770]]) {
  assert.equal(graph.nodeAt(2,x,y),0);
}
for(const [x,y,u,v,cost] of [[801,679,802,680,3],[630,27,632,27,2],
  [630,72,632,72,2],[637,778,642,781,12.5],[490,794,499,802,25.5],
  [103,357,98,371,28.5],[136,458,147,468,31.5],[13,413,53,433,91.5],
  [555,1088,629,1002,160],[615,630,583,718,180]]) {
  const route=verify(graph.nodeAt(2,x,y),graph.nodeAt(2,u,v),cost);
  assert.equal(route.transfers.length,0);
}
const active = graph.links.filter(l => l.active);
const removedTips = {
  1: [[49,318],[655,584],[653,592],[637,597],[993,674],[890,726],[880,739],
      [897,759],[938,792],[570,860],[1105,927],[1237,955],[1207,991]],
  2: [[618,644],[814,686],[1166,945],[791,1030],[698,1070],[906,1054]]
};
for (const [floor,points] of Object.entries(removedTips)) {
  for (const [x,y] of points) assert.equal(graph.nodeAt(Number(floor),x,y),0);
}
// Six user-circled branches. Each adjacent main road must still work locally.
for (const [x,y] of [[1005,671],[1019,848],[1242,950],[1177,990],[470,50],[666,193]]) {
  assert.equal(graph.nodeAt(1,x,y),0);
}
for (const [x,y,u,v,cost] of [[991,683,1015,655,78],[1020,834,1047,853,127.5],
  [1236,942,1255,946,34.5],[1181,978,1195,989,49.5],[456,65,483,60,32],[639,189,645,204,21]]) {
  assert.equal(verify(graph.nodeAt(1,x,y),graph.nodeAt(1,u,v),cost).transfers.length,0);
}
// Verify the continuous main roads on both sides of the marked forks.
for (const [floor,x,y,u,v,cost] of [[1,567,829,548,878,68],
  [2,686,1041,726,1040,65],[2,876,1018,918,1024,48],[2,646,343,756,377,144]]) {
  const route = verify(graph.nodeAt(floor,x,y),graph.nodeAt(floor,u,v),cost);
  assert.equal(route.transfers.length,0);
}
for (const [i,link] of active.entries()) {
  const [a,b] = link.endpoints.map(p => graph.nodeAt(p.floor,...p.grid_col_row));
  const up = graph.level[b] > graph.level[a] ? [a,b] : [b,a];
  const [lower,upper] = up;
  const edgeUp = graph.portals.get(lower).find(e => e.to === upper);
  const edgeDown = graph.portals.get(upper).find(e => e.to === lower);
  assert.equal(edgeUp.length,link.length_source_pixels);
  assert.equal(edgeUp.rate,link.transfer_costs.up);
  assert.equal(edgeDown.length,link.length_source_pixels);
  assert.equal(edgeDown.rate,link.transfer_costs.down);
  verify(a,b,undefined,"distance"); verify(b,a,undefined,"distance");
  verify(a,b); verify(b,a);
  const next = active[(i+1)%active.length].endpoints[0];
  verify(a,graph.nodeAt(next.floor,...next.grid_col_row));
}

function encodeGrid(cells) {
  const packed = [];
  for (let start=0; start<cells.length;) {
    let end=start+1;
    while (end<cells.length && cells[end]===cells[start]) end++;
    let count=end-start;
    while (count) {
      const run=Math.min(count,65535);
      packed.push(cells[start],run&255,run>>8);
      count-=run;
    }
    start=end;
  }
  return Buffer.from(packed).toString("base64");
}

const comparisonCells = Array(27).fill(6);
for (let x=1; x<8; x++) comparisonCells[9+x]=7;
const comparisonGraph = new CampusGraph({
  costs:{wide:1,narrow:1.5,stairs:3,up:3,down:0.5}, links:[],
  floors:[{floor:1,width:9,height:3,walkableCount:27,runs:encodeGrid(comparisonCells)}]
});
const comparisonStart = comparisonGraph.nodeAt(1,0,1);
const comparisonGoal = comparisonGraph.nodeAt(1,8,1);
const shortest = comparisonGraph.search(comparisonStart,comparisonGoal,"distance");
const leastEffort = comparisonGraph.search(comparisonStart,comparisonGoal,"effort");
assert.equal(shortest.distance,8);
assert.equal(shortest.effort,11.5);
assert.equal(leastEffort.distance,10);
assert.equal(leastEffort.effort,10);
assert.equal(shortest.cost,comparisonGraph.search(comparisonStart,comparisonGoal,false,"distance").cost);
assert.equal(leastEffort.cost,comparisonGraph.search(comparisonStart,comparisonGoal,false,"effort").cost);
checks += 2;

const main = graph.components();
const onRoad = n => main.labels[n] === main.groups[0].id;
const atSource = (x,y,r=0) => graph.mapCandidates(x+0.5,y+0.5,r,onRoad);
const lower = atSource(805,316), upper = atSource(1066,350);
const overlap = atSource(1120,840);
assert.deepEqual(lower.map(n=>graph.level[n]),[1]);
assert.deepEqual(upper.map(n=>graph.level[n]),[2]);
assert.deepEqual(atSource(0,0,12),[]);
assert.deepEqual(atSource(873,1295).map(n=>graph.level[n]),[1]);
assert(campusData.background_map.height > 1295);
assert.deepEqual(overlap.map(n=>graph.level[n]),[1,2]);
assert.deepEqual(graph.resolveMapEndpoints(lower,upper).route.transfers.map(t=>t.link.id),["18"]);
assert.deepEqual(graph.resolveMapEndpoints(upper,lower).route.transfers.map(t=>t.link.id),["18"]);
assert.equal(graph.level[graph.resolveMapEndpoints(atSource(1012,758),overlap).goal],1);
assert.equal(graph.level[graph.resolveMapEndpoints(upper,overlap).goal],2);
assert.equal(graph.resolveMapEndpoints(overlap,overlap).route.distance,0);
const snap = graph.mapCandidates(1120.5,840.5,12,onRoad);
assert.deepEqual(snap,overlap);

console.log(checks + " route checks passed against Dijkstra for distance and effort objectives, including all active landings.");
console.log("Automatic floor matching and overlap checks passed.");
