/* Makes the model files of both 3D offices lighter, in place, without changing
   what is seen. Run after adding a model: node kantor/tools/slim.js
   (a file that is already slim stays as it is).

   What goes: animations nobody plays, and per-corner data that only pictures
   with bumps or second pictures need (tangents, a second set of picture
   places; the first set too, for things without a picture). Every shape,
   colour and kept animation stays exactly as Kenney made it (CC0). */
"use strict";

var fs = require("fs"), path = require("path"), crypto = require("crypto");
var ROOT = path.resolve(__dirname, "..", "..");
var FOLDERS = ["agensi-pemasaran/assets", "kantor/assets"];
// The animations the two offices play. tests.js checks that no other name is used.
var CLIPS = ["idle", "walk", "sit", "emote-yes", "interact-right"];
var SIZE = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }, PARTS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

function slim(b) {
  var n = b.readUInt32LE(12), g = JSON.parse(b.slice(20, 20 + n).toString("utf8")), bin = b.slice(28 + n);
  if (g.animations) {
    g.animations = g.animations.filter(function (a) { return CLIPS.indexOf(a.name) >= 0; });
    if (!g.animations.length) delete g.animations;
  }
  (g.materials || []).forEach(function (m) {
    var t = m.pbrMetallicRoughness && m.pbrMetallicRoughness.baseColorTexture, move = t && t.extensions && t.extensions.KHR_texture_transform;
    if (move && Object.keys(move).every(function (k) { return k === "texCoord" && move[k] === 0; })) delete t.extensions;
  });
  if (JSON.stringify(g.materials || []).indexOf("KHR_") < 0) delete g.extensionsUsed;

  // The data that is still used, each piece once and packed tightly.
  var out = [], views = [], accessors = [], moved = {}, seen = {}, at = 0;
  function keep(i, target) {
    if (moved[i] !== undefined) return moved[i];
    var a = g.accessors[i], v = g.bufferViews[a.bufferView], el = SIZE[a.componentType] * PARTS[a.type], step = v.byteStride || el;
    if (a.sparse || v.buffer) throw new Error("a kind of data this tool does not know");
    var from = (v.byteOffset || 0) + (a.byteOffset || 0), row = target === 34962 ? Math.ceil(el / 4) * 4 : el, d = Buffer.alloc(row * a.count);
    for (var k = 0; k < a.count; k++) bin.copy(d, k * row, from + k * step, from + k * step + el);
    var c = {}; Object.keys(a).forEach(function (p) { if (p !== "bufferView" && p !== "byteOffset" && p !== "name") c[p] = a[p]; });
    var id = crypto.createHash("sha1").update(d).update(JSON.stringify([target || 0, row])).digest("hex");
    if (seen[id] === undefined) {
      var view = { buffer: 0, byteOffset: at, byteLength: d.length };
      if (target) view.target = target;
      if (target === 34962 && row !== el) view.byteStride = row;
      seen[id] = views.push(view) - 1;
      out.push(d); at += d.length;
      if (at % 4) { out.push(Buffer.alloc(4 - at % 4)); at += 4 - at % 4; }
    }
    c.bufferView = seen[id];
    return (moved[i] = accessors.push(c) - 1);
  }
  g.meshes.forEach(function (m) {
    m.primitives.forEach(function (p) {
      if (p.targets) throw new Error("a kind of model this tool does not know");
      var mat = (g.materials || [])[p.material], pic = mat && mat.pbrMetallicRoughness && mat.pbrMetallicRoughness.baseColorTexture;
      if (mat && (mat.normalTexture || mat.occlusionTexture || mat.emissiveTexture || (pic && pic.texCoord))) throw new Error("a picture this tool does not know");
      delete p.attributes.TANGENT; delete p.attributes.TEXCOORD_1;
      if (!pic) delete p.attributes.TEXCOORD_0;
      Object.keys(p.attributes).forEach(function (k) { p.attributes[k] = keep(p.attributes[k], 34962); });
      if (p.indices !== undefined) p.indices = keep(p.indices, 34963);
    });
  });
  (g.skins || []).forEach(function (s) { if (s.inverseBindMatrices !== undefined) s.inverseBindMatrices = keep(s.inverseBindMatrices); });
  (g.animations || []).forEach(function (a) { a.samplers.forEach(function (s) { s.input = keep(s.input); s.output = keep(s.output); }); });
  g.accessors = accessors; g.bufferViews = views; g.buffers = [{ byteLength: at }];
  return write(g, Buffer.concat(out));
}
function write(g, data) {
  var j = Buffer.from(JSON.stringify(g)), jp = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]), h = Buffer.alloc(20), d = Buffer.alloc(8);
  h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + jp.length + data.length, 8);
  h.writeUInt32LE(jp.length, 12); h.writeUInt32LE(0x4E4F534A, 16);
  d.writeUInt32LE(data.length, 0); d.writeUInt32LE(0x004E4942, 4);
  return Buffer.concat([h, jp, d, data]);
}
function files() {
  var list = [];
  function walk(dir) {
    fs.readdirSync(path.join(ROOT, dir)).sort().forEach(function (f) {
      var p = dir + "/" + f;
      if (fs.statSync(path.join(ROOT, p)).isDirectory()) walk(p); else if (/\.glb$/.test(f)) list.push(p);
    });
  }
  FOLDERS.forEach(walk);
  return list;
}

module.exports = { slim: slim, files: files, CLIPS: CLIPS };
if (require.main === module) {
  var before = 0, after = 0;
  files().forEach(function (f) {
    var b = fs.readFileSync(path.join(ROOT, f)), s = slim(b);
    before += b.length; after += s.length;
    if (!b.equals(s)) fs.writeFileSync(path.join(ROOT, f), s);
  });
  console.log("models: " + Math.round(before / 1024) + " KB, now " + Math.round(after / 1024) + " KB");
}
