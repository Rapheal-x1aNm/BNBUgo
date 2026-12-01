"use strict";

function drawRoadLayer(f, connectivity) {
  const main = connectivity.groups[0].id;
  const colors = {
    6: [35, 121, 219],
    7: [0, 143, 131],
    8: [164, 70, 190],
    9: [232, 171, 0]
  };
  const bitmap = document.createElement("canvas");
  bitmap.width = f.width;
  bitmap.height = f.height;
  const ctx = bitmap.getContext("2d"), img = ctx.createImageData(f.width,f.height);
  for (let i = 0; i < f.pixels.length; i++) {
    const node = f.nodes[i];
    const road = connectivity.labels[node] === main;
    const color = road ? colors[f.pixels[i]] : [255, 255, 255];
    const j = i*4;
    img.data[j] = color[0];
    img.data[j+1] = color[1];
    img.data[j+2] = color[2];
    img.data[j+3] = 255;
  }
  ctx.putImageData(img,0,0);
  return bitmap;
}

