/* Native four-neighbor floor grids, joined only by the configured landings. */
"use strict";

class MinHeap {
  constructor() { this.items = []; }

  before(a, b) {
    return a.priority < b.priority || (a.priority === b.priority && a.cost > b.cost);
  }

  push(entry) {
    let i = this.items.length;
    this.items.push(entry);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (!this.before(entry, this.items[parent])) break;
      this.items[i] = this.items[parent];
      i = parent;
    }
    this.items[i] = entry;
  }

  pop() {
    const first = this.items[0], last = this.items.pop();
    if (!this.items.length) return first;
    let i = 0;
    while (2 * i + 1 < this.items.length) {
      let child = 2 * i + 1;
      if (child + 1 < this.items.length && this.before(this.items[child + 1], this.items[child])) child++;
      if (!this.before(this.items[child], last)) break;
      this.items[i] = this.items[child];
      i = child;
    }
    this.items[i] = last;
    return first;
  }
}

function decodeFloor(raw) {
  const pixels = new Uint8Array(raw.width * raw.height);
  const packed = atob(raw.runs);
  let offset = 0;
  for (let i = 0; i < packed.length; i += 3) {
    const count = packed.charCodeAt(i + 1) + 256 * packed.charCodeAt(i + 2);
    pixels.fill(packed.charCodeAt(i), offset, offset + count);
    offset += count;
  }
  if (offset !== pixels.length) throw Error("地图尺寸与数据不一致 / Map dimensions do not match the data");
  return {...raw, pixels, nodes: new Int32Array(pixels.length)};
}

class CampusGraph {
  constructor(data) {
    this.floors = new Map(data.floors.map(raw => [raw.floor, decodeFloor(raw)]));
    this.count = 1 + data.floors.reduce((n, f) => n + f.walkableCount, 0);
    this.x = new Int32Array(this.count);
    this.y = new Int32Array(this.count);
    this.level = new Uint8Array(this.count);
    this.stepCost = new Float64Array(this.count);
    const rates = data.costs;
    this.costs = rates || {wide:1, narrow:1, stairs:1, up:1, down:1};
    const entryCosts = rates
      ? {6:rates.wide, 7:rates.narrow, 8:rates.stairs, 9:rates.up}
      : {6:1, 7:1};
    this.minEffortRate = Math.min(...Object.values(this.costs));
    this.ramps = [];
    this.rampForNode = new Int32Array(this.count).fill(-1);
    let next = 1;  // 0 is reserved for an impassable cell.
    for (const f of this.floors.values()) {
      for (let i = 0; i < f.pixels.length; i++) {
        if (f.pixels[i] < 6) continue;
        f.nodes[i] = next;
        this.x[next] = i % f.width;
        this.y[next] = Math.floor(i / f.width);
        this.stepCost[next] = entryCosts[f.pixels[i]];
        this.level[next++] = f.floor;
      }
    }
    if (next !== this.count) throw Error("道路格数不一致 / Road cell counts do not match");
    for (const f of this.floors.values()) {
      for (const route of f.ramps || []) {
        const index = this.ramps.push({
          dx:route.points.at(-1)[0] - route.points[0][0],
          dy:route.points.at(-1)[1] - route.points[0][1]
        }) - 1;
        const [[ax,ay],[bx,by]] = [route.points[0],route.points.at(-1)];
        const dx = bx-ax, dy = by-ay, lengthSquared = dx*dx+dy*dy;
        for (let i = 0; i < f.pixels.length; i++) {
          const node = f.nodes[i];
          if (!node || f.pixels[i] !== 9) continue;
          const x = i % f.width, y = Math.floor(i / f.width);
          const t = Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/lengthSquared));
          const distanceX = x-(ax+t*dx), distanceY = y-(ay+t*dy);
          if (distanceX*distanceX+distanceY*distanceY <= (route.width/2+1)**2) {
            this.rampForNode[node] = index;
          }
        }
      }
    }
    this.portals = new Map();
    this.links = data.links;
    const add = (from, to, link) => {
      if (!this.portals.has(from)) this.portals.set(from, []);
      const record = this.links[link];
      const direction = this.level[to] > this.level[from] ? "up" : "down";
      const rate = record.transfer_costs?.[direction] ?? this.costs[direction] ?? record.cost;
      if (!(rate > 0) || !Number.isFinite(rate)) throw Error("无效的跨层基础代价 / Invalid floor-transfer base cost " + record.id);
      const endpoints = record.endpoints.map(p => p.source_xy);
      const length = record.length_source_pixels ?? Math.hypot(
        endpoints[1][0] - endpoints[0][0], endpoints[1][1] - endpoints[0][1]
      );
      if (!(length > 0) || !Number.isFinite(length)) throw Error("无效的跨层长度 / Invalid floor-transfer length " + record.id);
      this.minEffortRate = Math.min(this.minEffortRate, rate);
      this.portals.get(from).push({to, link, length, rate});
    };
    this.links.forEach((link, i) => {
      if (!link.active) return;
      const [a,b] = link.endpoints.map(p => this.nodeAt(p.floor, ...p.grid_col_row));
      if (!a || !b || this.level[a] === this.level[b]) throw Error("无效的跨层通道 / Invalid floor-transfer link " + link.id);
      add(a,b,i);
      if (link.bidirectional) add(b,a,i);
    });
  }

  nodeAt(floor, x, y) {
    const f = this.floors.get(floor);
    if (!f || !Number.isInteger(x) || !Number.isInteger(y) ||
        x < 0 || x >= f.width || y < 0 || y >= f.height) return 0;
    return f.nodes[y * f.width + x];
  }

  nearest(floor, x, y, radius, allowed = null) {
    let best = 0, limit = radius * radius + 1;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const d = dx * dx + dy * dy;
        if (d >= limit) continue;
        const node = this.nodeAt(floor, x + dx, y + dy);
        if (node && (!allowed || allowed(node))) { best = node; limit = d; }
      }
    }
    return best;
  }

  // Return exact hits on every floor before snapping to nearby road cells.
  mapCandidates(x, y, radius, allowed) {
    const candidates = [];
    let best = Infinity;
    for (const layer of this.floors.values()) {
      const [ox,oy] = layer.origin;
      const col = Math.floor(x-ox), row = Math.floor(y-oy);
      const hit = this.nodeAt(layer.floor,col,row);
      let node = hit, distance = 0;
      if (!hit || !allowed(hit)) {
        node = 0;
        distance = Infinity;
        const range = Math.ceil(radius);
        for (let dy=-range; dy<=range; dy++) {
          for (let dx=-range; dx<=range; dx++) {
            const d = Math.hypot(col+dx+ox+0.5-x,row+dy+oy+0.5-y);
            if (d > radius || d >= distance) continue;
            const n = this.nodeAt(layer.floor,col+dx,row+dy);
            if (n && allowed(n)) { node = n; distance = d; }
          }
        }
      }
      if (!node) continue;
      if (distance < best-1e-9) candidates.length = 0;
      if (distance <= best+1e-9) {
        candidates.push(node);
        best = Math.min(distance,best);
      }
    }
    return candidates;
  }

  // The inferred endpoints stay fixed when comparing distance and effort.
  resolveMapEndpoints(starts, goals) {
    let best;
    for (const start of starts) {
      for (const goal of goals) {
        const route = this.search(start,goal,true,"distance");
        if (!best || route.cost < best.route.cost ||
            (route.cost === best.route.cost && route.transfers.length < best.route.transfers.length)) {
          best = {start,goal,route};
        }
      }
    }
    return best;
  }

  walkingCost(from, to) {
    const rampIndex = this.rampForNode[from] >= 0
      ? this.rampForNode[from] : this.rampForNode[to];
    if (rampIndex >= 0) {
      const dx = this.x[to]-this.x[from], dy = this.y[to]-this.y[from];
      const uphill = dx*this.ramps[rampIndex].dx + dy*this.ramps[rampIndex].dy;
      if (uphill > 0) return this.costs.up;
      if (uphill < 0) return this.costs.down;
    }
    return this.stepCost[to];
  }

  edgeWeight(from, to, objective, portal = null) {
    if (objective === "distance") return portal ? portal.length : 1;
    return portal ? portal.length * portal.rate : this.walkingCost(from,to);
  }

  // Exact distance in a relaxed graph: remove floor obstacles, keep every portal
  // and its true cost. This lower bound also permits multiple floor changes.
  lowerBound(goal, objective) {
    const minimumRate = objective === "distance" ? 1 : this.minEffortRate;
    const points = new Set([goal]);
    for (const [a, edges] of this.portals) {
      points.add(a);
      for (const edge of edges) points.add(edge.to);
    }
    const anchors = [...points];
    const index = new Map(anchors.map((p,i) => [p,i]));
    const dist = anchors.map(p => p === goal ? 0 : Infinity);
    const used = new Set();
    const incoming = anchors.map(() => []);
    for (const [from, edges] of this.portals) {
      for (const edge of edges) {
        incoming[index.get(edge.to)].push([
          index.get(from), this.edgeWeight(from,edge.to,objective,edge)
        ]);
      }
    }
    for (;;) {
      let j = -1;
      for (let i = 0; i < anchors.length; i++) {
        if (!used.has(i) && dist[i] < Infinity && (j < 0 || dist[i] < dist[j])) j = i;
      }
      if (j < 0) break;
      used.add(j);
      const b = anchors[j];
      for (let i = 0; i < anchors.length; i++) {
        const a = anchors[i];
        if (this.level[a] !== this.level[b]) continue;
        const length = Math.abs(this.x[a]-this.x[b]) + Math.abs(this.y[a]-this.y[b]);
        dist[i] = Math.min(dist[i], dist[j] + length * minimumRate);
      }
      for (const [i, cost] of incoming[j]) dist[i] = Math.min(dist[i], dist[j] + cost);
    }
    const byFloor = new Map([...this.floors.keys()].map(f => [f, []]));
    anchors.forEach((p, i) => byFloor.get(this.level[p]).push([this.x[p], this.y[p], dist[i]]));
    return node => {
      let best = Infinity;
      const x = this.x[node], y = this.y[node];
      for (const [ax, ay, remaining] of byFloor.get(this.level[node])) {
        best = Math.min(best, (Math.abs(x-ax) + Math.abs(y-ay)) * minimumRate + remaining);
      }
      return best;
    };
  }

  // Bidirectional walking and portal edges form disjoint connected components.
  components(allowTransfers = true) {
    const labels = new Int32Array(this.count);
    const queue = new Int32Array(this.count);
    const groups = [];
    for (let start = 1; start < this.count; start++) {
      if (labels[start]) continue;
      const id = groups.length + 1;
      let head = 0, tail = 1;
      queue[0] = start;
      labels[start] = id;
      const floors = {};
      const visit = n => {
        if (n && !labels[n]) { labels[n] = id; queue[tail++] = n; }
      };
      while (head < tail) {
        const n = queue[head++], f = this.level[n], x = this.x[n], y = this.y[n];
        const layer = floors[f] ||= {cells:0, local_sample:[x,y], local_bbox:[x,y,x,y]};
        layer.cells++;
        const b = layer.local_bbox;
        b[0] = Math.min(b[0],x); b[1] = Math.min(b[1],y);
        b[2] = Math.max(b[2],x); b[3] = Math.max(b[3],y);
        visit(this.nodeAt(f,x-1,y)); visit(this.nodeAt(f,x+1,y));
        visit(this.nodeAt(f,x,y-1)); visit(this.nodeAt(f,x,y+1));
        if (allowTransfers) for (const e of this.portals.get(n) || []) visit(e.to);
      }
      groups.push({id,cells:tail,floors});
    }
    groups.sort((a,b) => b.cells-a.cells);
    return {groups,labels};
  }

  search(start, goal, useHeuristic = true, objective = "effort") {
    if (typeof useHeuristic === "string") {
      objective = useHeuristic;
      useHeuristic = true;
    }
    if (objective !== "distance" && objective !== "effort") {
      throw Error("路线目标必须是 distance 或 effort / Objective must be distance or effort");
    }
    if (!this.level[start] || !this.level[goal]) throw Error("起终点必须位于道路上 / Start and destination must be on walkable roads");
    const h = useHeuristic ? this.lowerBound(goal,objective) : () => 0;
    const costs = new Float64Array(this.count).fill(Infinity);
    const parent = new Int32Array(this.count), via = new Int32Array(this.count);
    const open = new MinHeap();
    costs[start] = 0;
    open.push({node:start, cost:0, priority:h(start)});
    let expanded = 0;
    while (open.items.length) {
      const {node, cost} = open.pop();
      if (cost !== costs[node]) continue;
      expanded++;
      if (node === goal) {
        const path = [], transfers = [];
        for (let n = goal; n; n = parent[n]) {
          path.push(n);
          if (via[n]) {
            const link = this.links[via[n]-1];
            const edge = (this.portals.get(parent[n]) || []).find(e => e.to === n && e.link === via[n]-1);
            transfers.push({from:parent[n], to:n, link, length:edge.length,
              rate:edge.rate, effortCost:edge.length*edge.rate,
              cost:this.edgeWeight(parent[n],n,objective,edge)});
          }
        }
        const orderedPath = path.reverse();
        const orderedTransfers = transfers.reverse();
        let distance = 0, effort = 0;
        for (let i = 1; i < orderedPath.length; i++) {
          const from = orderedPath[i-1], to = orderedPath[i];
          const edge = this.level[from] === this.level[to]
            ? null
            : (this.portals.get(from) || []).find(e => e.to === to);
          distance += this.edgeWeight(from,to,"distance",edge);
          effort += this.edgeWeight(from,to,"effort",edge);
        }
        return {cost, distance, effort, objective, expanded,
          path:orderedPath, transfers:orderedTransfers};
      }
      const relax = (neighbor, weight, link = -1) => {
        const g = cost + weight;
        if (!neighbor || g >= costs[neighbor]) return;
        costs[neighbor] = g;
        parent[neighbor] = node;
        via[neighbor] = link + 1;
        open.push({node:neighbor, cost:g, priority:g + h(neighbor)});
      };
      const f = this.floors.get(this.level[node]);
      const x = this.x[node], y = this.y[node], i = y * f.width + x;
      if (x > 0 && f.nodes[i-1]) relax(f.nodes[i-1],this.edgeWeight(node,f.nodes[i-1],objective));
      if (x+1 < f.width && f.nodes[i+1]) relax(f.nodes[i+1],this.edgeWeight(node,f.nodes[i+1],objective));
      if (y > 0 && f.nodes[i-f.width]) relax(f.nodes[i-f.width],this.edgeWeight(node,f.nodes[i-f.width],objective));
      if (y+1 < f.height && f.nodes[i+f.width]) relax(f.nodes[i+f.width],this.edgeWeight(node,f.nodes[i+f.width],objective));
      for (const e of this.portals.get(node) || []) {
        relax(e.to,this.edgeWeight(node,e.to,objective,e),e.link);
      }
    }
    return {cost:Infinity, expanded, path:[], transfers:[]};
  }
}

if (typeof module !== "undefined" && module.exports) module.exports = {CampusGraph};
