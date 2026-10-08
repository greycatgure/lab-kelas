/* Reads what the tests and tools need from a GLB model file, without a 3D
   library: which picture files it uses, and how big the model is.
   Node only; nothing here is loaded by a student's phone. */
"use strict";

var fs = require("fs");

// The JSON part of a GLB file.
function json(file) {
  var b = fs.readFileSync(file);
  if (b.length < 20 || b.readUInt32LE(0) !== 0x46546C67) throw new Error("not a GLB file: " + file);
  if (b.readUInt32LE(16) !== 0x4E4F534A) throw new Error("no JSON part in " + file);
  return JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)).toString("utf8"));
}

// The picture files a model asks for, as written in the file (relative to it).
function images(file) {
  return (json(file).images || []).map(function (i) { return i.uri; })
    .filter(function (uri) { return uri && uri.indexOf("data:") !== 0; })
    .map(decodeURIComponent);
}

/* 4 × 4 matrices, as glTF writes them (column by column). */
function multiply(a, b) {
  var o = new Array(16);
  for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
}
function matrixOf(node) {
  if (node.matrix) return node.matrix;
  var t = node.translation || [0, 0, 0], q = node.rotation || [0, 0, 0, 1], s = node.scale || [1, 1, 1];
  var x = q[0], y = q[1], z = q[2], w = q[3];
  return [ (1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
           2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
           2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
           t[0], t[1], t[2], 1 ];
}

/* The box around a model: { min: [x, y, z], max: [x, y, z] }, worked out the
   way Three.js does it (Box3.setFromObject): the box of every mesh, moved by
   its place in the model, and then the box around all of those. */
function box(file) {
  var g = json(file), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  function visit(index, parent) {
    var node = g.nodes[index], m = multiply(parent, matrixOf(node));
    if (node.mesh !== undefined) {
      g.meshes[node.mesh].primitives.forEach(function (p) {
        var a = g.accessors[p.attributes.POSITION];
        if (!a || !a.min || !a.max) throw new Error("a mesh without a size in " + file);
        for (var k = 0; k < 8; k++) {
          var x = k & 1 ? a.max[0] : a.min[0], y = k & 2 ? a.max[1] : a.min[1], z = k & 4 ? a.max[2] : a.min[2];
          var p3 = [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
          for (var i = 0; i < 3; i++) { min[i] = Math.min(min[i], p3[i]); max[i] = Math.max(max[i], p3[i]); }
        }
      });
    }
    (node.children || []).forEach(function (c) { visit(c, m); });
  }
  var identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  (g.scenes[g.scene || 0].nodes || []).forEach(function (n) { visit(n, identity); });
  if (min[0] === Infinity) throw new Error("no mesh in " + file);
  return { min: min, max: max };
}

module.exports = { json: json, images: images, box: box };
