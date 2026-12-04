// Scoring engine: SEO score (S), simulated peer copy score (Q), ranking, funnel metrics, KPI, client email.
var ENGINE = (function(){
const E = {};
E.rng = function(seed){ let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const low = s => (s || "").toLowerCase();
const words = s => (s || "").toLowerCase().match(/[a-z0-9à-ÿ]+/gi) || [];
const sentences = s => (s || "").split(/[.!?]+\s|\n+/).map(x => x.trim()).filter(x => x.split(/\s+/).length > 2);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
E.clamp = clamp;
const countPhrase = (text, ph) => { if (!ph) return 0; const t = " " + words(text).join(" ") + " ", p = " " + words(ph).join(" ") + " "; let n = 0, i = 0; while ((i = t.indexOf(p, i)) >= 0) { n++; i += p.length - 1; } return n; };
const hasPhrase = (text, ph) => countPhrase(text, ph) > 0;

E.parseBody = function(body){
  const lines = (body || "").split("\n");
  const heads = lines.filter(l => /^#{2,3}\s+/.test(l)).map(l => l.replace(/^#+\s+/, ""));
  const text = lines.filter(l => !/^#{2,3}\s+/.test(l)).join("\n");
  const paras = text.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  return {heads, text, paras};
};

// How well the keyword the writer chose matches what people actually search.
E.kwMatch = function(brief, kw){
  const k = words(kw).join(" ");
  if (!k) return {f:0, label:"Belum memilih kata kunci"};
  if (k === words(brief.kw.main).join(" ")) return {f:1, label:"Kata kunci utama"};
  for (const v of brief.kw.variants) if (k === words(v[0]).join(" ")) return {f:clamp(0.55 + 0.35 * v[1] / brief.kw.vol, 0.55, 0.85), label:"Varian kata kunci"};
  const mainW = words(brief.kw.main), overlap = words(k).filter(w => mainW.includes(w)).length / mainW.length;
  if (overlap >= 0.5) return {f:0.45, label:"Mirip kata kunci utama"};
  return {f:0.2, label:"Kata kunci jarang dicari"};
};

E.seoScore = function(post, brief, research){
  const kw = low(post.kw).trim(), P = E.parseBody(post.body), all = P.text + "\n" + post.faqA;
  const W = words(all).length, checks = [];
  const add = (name, pts, max, tip) => checks.push({name, pts, max, ok: pts >= max * 0.99, tip});
  const ti = low(post.title).indexOf(kw);
  add("Kata kunci di awal judul", kw && ti >= 0 ? (ti <= post.title.length * 0.5 ? 15 : 9) : 0, 15, "Letakkan kata kunci di paruh pertama judul SEO.");
  const tl = (post.title || "").length, ml = (post.meta || "").length;
  add("Panjang judul 30–60 karakter", tl >= 30 && tl <= 60 ? 7.5 : tl > 0 ? 3 : 0, 7.5, "Judul terlalu " + (tl > 60 ? "panjang: akan terpotong di Google." : "pendek."));
  add("Meta 120–155 karakter + kata kunci", (ml >= 120 && ml <= 160 ? 4 : ml > 0 ? 1.5 : 0) + (kw && hasPhrase(post.meta, kw) ? 3.5 : 0), 7.5, "Meta description: 120–155 karakter dan memuat kata kunci.");
  add("Kata kunci di paragraf pertama", kw && P.paras[0] && hasPhrase(P.paras[0], kw) ? 10 : 0, 10, "Sebutkan kata kunci di paragraf pembuka.");
  const kwW = words(kw);
  add("Subjudul (##) memakai kata kunci", (P.heads.length >= 2 ? 5 : P.heads.length * 2) + (P.heads.some(h => kwW.length && kwW.filter(w => low(h).includes(w)).length >= Math.ceil(kwW.length / 2)) ? 5 : 0), 10, "Buat minimal 2 subjudul dengan awalan ## dan pakai kata kunci di salah satunya.");
  const dens = W && kwW.length ? countPhrase(all, kw) * kwW.length / W * 100 : 0;
  add("Kepadatan kata kunci 0,5–2,5%", dens > 3.5 ? -5 : dens >= 0.5 && dens <= 2.5 ? 10 : dens > 0 ? 5 : 0, 10, dens > 3.5 ? "Terlalu sering mengulang kata kunci (keyword stuffing): Google dan AI justru menurunkan halaman ini." : "Kepadatan " + dens.toFixed(1).replace(".", ",") + "%.");
  const fs = sentences(post.faqA)[0] || "", qW = words(post.faqQ).filter(w => w.length > 3);
  add("FAQ: jawaban langsung di kalimat pertama", post.faqA && fs.split(/\s+/).length <= 35 && qW.some(w => low(fs).includes(w)) ? 15 : post.faqA ? 6 : 0, 15, "Jawab pertanyaan FAQ langsung di kalimat pertama (maks. 35 kata).");
  const S = sentences(P.text), avgS = S.length ? S.reduce((a, s) => a + s.split(/\s+/).length, 0) / S.length : 0;
  const avgP = P.paras.length ? S.length / P.paras.length : 0;
  add("Mudah dibaca", (avgS && avgS <= 20 ? 8 : avgS <= 25 ? 4 : 0) + (avgP && avgP <= 4 ? 7 : avgP <= 6 ? 3 : 0), 15, "Kalimat rata-rata " + Math.round(avgS) + " kata, paragraf rata-rata " + avgP.toFixed(1).replace(".", ",") + " kalimat.");
  const cov = brief.subtopics.filter(t => hasPhrase(all + " " + P.heads.join(" "), t)).length;
  add("Membahas subtopik yang dicari", Math.round(cov / brief.subtopics.length * 10), 10, cov + " dari " + brief.subtopics.length + " subtopik dibahas" + (research.serp ? "." : ". Beli snapshot 10 besar untuk melihat daftarnya."));
  let raw = checks.reduce((a, c) => a + c.pts, 0);
  if (research.paa && brief.paa.some(q => words(q).filter(w => w.length > 3).filter(w => low(post.faqQ).includes(w)).length >= 3)) { raw += 5; checks.push({name:"FAQ menjawab pertanyaan nyata pencari", pts:5, max:5, ok:true, tip:""}); }
  const m = E.kwMatch(brief, post.kw), lenF = clamp(W / 300, 0.4, 1);
  const score = clamp(Math.round(raw * (0.55 + 0.45 * m.f) * lenF), 0, 100);
  return {score, checks, match:m, words:W, avgSent:avgS, coverage:cov, density:dens, lenF};
};

// Simulated anonymous peer rating (1–5) on clarity, persuasion, brief fit (+ answered request in round 3).
E.peerScore = function(post, brief, seo, research, rand, request){
  const P = E.parseBody(post.body), all = low(P.text + " " + post.faqA + " " + post.cta);
  const clarity = clamp(1.4 + (seo.avgSent && seo.avgSent <= 18 ? 1.6 : seo.avgSent <= 24 ? 0.9 : 0.2) + (P.paras.length >= 3 ? 1 : 0.4) + (P.heads.length >= 2 ? 0.6 : 0) + (seo.words >= 250 ? 0.4 : 0), 1, 5);
  let pers = 1.3;
  if (/\b(kamu|anda)\b/.test(all)) pers += 0.8;
  if (/\d/.test(all)) pers += 0.5;
  if ((post.cta || "").trim().split(/\s+/).length >= 3) pers += 1;
  if (/\?/.test(P.paras[0] || "")) pers += 0.4;
  if (/(hemat|gratis|mudah|cepat|nyaman|aman|bukti|nyata|terbukti|spesial|hanya)/.test(all)) pers += 0.6;
  if (/(nyata|cerita|pernah|bayangkan|contoh)/.test(all)) pers += 0.4;
  pers = clamp(pers, 1, 5);
  const cueHits = brief.cues.filter(c => all.includes(c)).length;
  let fit = 1.3 + clamp(cueHits / 3, 0, 1) * 2.2 + (hasPhrase(all, low(brief.brand)) ? 0.6 : 0) + (research.aud ? 0.4 : 0);
  if (brief.overclaim && brief.overclaim.some(o => all.includes(o))) fit -= 1.2;
  fit = clamp(fit, 1, 5);
  const n = () => (rand() - 0.5) * 0.5;
  const crit = {clarity:clamp(clarity + n(), 1, 5), persuasion:clamp(pers + n(), 1, 5), fit:clamp(fit + n(), 1, 5)};
  if (request != null) crit.request = clamp(request + n(), 1, 5);
  const vals = Object.values(crit), avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  const t = low(post.title), m = low(post.meta);
  let snip = 0.8 + (/\d/.test(t) ? 0.1 : 0) + (/(kamu|anda|cara|kenapa|tips|panduan)/.test(t) ? 0.1 : 0) + ((post.meta || "").length >= 100 ? 0.1 : 0) + (/(coba|pesan|lihat|cek|temukan|dapatkan|yuk)/.test(m) ? 0.15 : 0) + (pers - 3) * 0.08;
  return {Q:Math.round(clamp(avg * 20, 20, 98)), crit, snippet:clamp(snip, 0.6, 1.4)};
};

// Snippet factor (CTR multiplier 0.6–1.4) from the title, meta and how persuasive the judges found the copy.
E.snippet = function(post, pers){
  const t = low(post.title), m = low(post.meta);
  const v = 0.8 + (/\d/.test(t) ? 0.1 : 0) + (/(kamu|anda|cara|kenapa|tips|panduan)/.test(t) ? 0.1 : 0) + ((post.meta || "").length >= 100 ? 0.1 : 0) + (/(coba|pesan|lihat|cek|temukan|dapatkan|yuk)/.test(m) ? 0.15 : 0) + (pers - 3) * 0.08;
  return clamp(v, 0.6, 1.4);
};
E.hasCTA = post => (post.cta || "").trim().split(/\s+/).filter(Boolean).length >= 3;
E.words = words;
E.researchScore = r => (r.kw ? 35 : 0) + (r.serp ? 25 : 0) + (r.paa ? 20 : 0) + (r.aud ? 20 : 0);
E.ctrCurve = [0.28, 0.15, 0.11, 0.08, 0.06, 0.05, 0.04, 0.03, 0.025, 0.02];
E.vis = p => p <= 10 ? 1 - (p - 1) * 0.045 : 0.06;
E.expCTR = p => p <= 10 ? E.ctrCurve[p - 1] : 0.005;

E.strength = (S, Q, R, rep, noise) => 0.40 * S + 0.35 * Q + 0.10 * R + 0.15 * rep + noise;

// Build results page for one client and compute funnel for every page.
E.serp = function(brief, pages, kwVol){
  const list = brief.npc.map((s, i) => ({name:["kompas","detik","tokopedia","kumparan","blog lokal","forum kaskus","idntimes"][i] + ".com", strength:s, npc:true}));
  pages.forEach(p => list.push(p));
  list.sort((a, b) => b.strength - a.strength);
  list.forEach((p, i) => {
    p.pos = i + 1;
    if (p.npc) return;
    p.impr = Math.round(kwVol * E.vis(p.pos));
    p.ctr = E.expCTR(p.pos) * (p.snippet || 1);
    p.clicks = Math.round(p.impr * p.ctr);
    p.conv = Math.round(p.clicks * brief.baseCR * (0.5 + (p.fit || 3) / 5) * (p.hasCTA ? 1 : 0.5) * 10) / 10;
  });
  return list;
};

E.kpiTarget = function(brief, kpi){
  const v = brief.kw.vol;
  return {impressions:Math.round(v * 0.75), conversions:Math.max(1, Math.round(v * 0.09 * brief.baseCR * 10) / 10), engagement:Math.round(v * 0.14), trust:72}[kpi];
};
E.kpiValue = function(kpi, page, peer, seo){
  if (kpi === "impressions") return page.impr;
  if (kpi === "conversions") return page.conv;
  if (kpi === "engagement") return Math.round(page.clicks * (0.4 + 0.6 * peer.crit.clarity / 5) * (seo.avgSent <= 20 ? 1.1 : 0.9));
  if (kpi === "trust") return Math.round(clamp(peer.crit.fit * 12 + seo.coverage / 6 * 25 + (page.pos <= 10 ? 15 : 0), 0, 100));
};
E.kpiLabel = {impressions:"Tayangan", conversions:"Konversi (pesanan)", engagement:"Keterlibatan pembaca", trust:"Skor kepercayaan", position:"Posisi di Google", ctr:"CTR", fit:"Kesesuaian pesan", upsell:"Peringkat kata kunci baru"};

// Round 3: client reply email based on the weakest stage of round 2.
E.diagnose = function(r){
  const p = r.team;
  const g = {
    position: p.pos > 10 ? 1 : p.pos > 6 ? 0.4 : 0,
    ctr: p.pos <= 10 && p.ctr < E.expCTR(p.pos) * 0.85 ? 1 - p.ctr / E.expCTR(p.pos) : 0,
    conversions: p.clicks > 0 && p.conv / p.clicks < r.brief.baseCR * 0.7 ? 0.8 : 0,
    fit: r.peer.crit.fit < 3 ? (3 - r.peer.crit.fit) / 2 + 0.3 : 0
  };
  let key = Object.keys(g).sort((a, b) => g[b] - g[a])[0];
  if (g[key] <= 0.05) key = "upsell";
  const b = r.brief, v = b.kw.variants[0][0];
  const mail = {
    position:{subj:"Kenapa kami belum ketemu di Google?", body:`Kami sudah cari \"${b.kw.main}\" di Google dan halaman kita ada di posisi ${p.pos}. Pelanggan tidak akan menggulir sejauh itu. Untuk minggu ini, tolong fokus agar kita masuk 5 besar.`, kpi:"position", target:5, fix:"Kata kunci, judul SEO, subjudul, dan subtopik."},
    ctr:{subj:"Banyak yang lihat, sedikit yang klik", body:`Laporan kalian bagus: kita muncul ${p.impr} kali di Google. Tapi yang mengklik hanya ${p.clicks} orang. Judul dan deskripsi kita kalah menarik dibanding hasil lain. Tolong naikkan CTR.`, kpi:"ctr", target:+(E.expCTR(Math.min(p.pos, 10)) * 1.2).toFixed(3), fix:"Judul SEO dan meta description: janji yang jelas dan alasan untuk mengklik."},
    conversions:{subj:"Pengunjung datang, tapi tidak ada yang pesan", body:`Ada ${p.clicks} orang yang membuka artikel kita, tapi hasilnya hanya ${p.conv} pesanan. Pembaca belum yakin atau tidak tahu harus melakukan apa. Fokus ke konversi.`, kpi:"conversions", target:Math.max(+(p.conv * 1.6).toFixed(1), 1), fix:"Ajakan bertindak, penawaran, bukti, dan alasan untuk percaya."},
    fit:{subj:"Ini bukan pesan yang kami mau", body:`Terima kasih atas artikelnya, tapi nadanya belum sesuai dengan kami. Brief kami: \"${b.goal}\" dengan nada \"${b.tone}\". Tolong perbaiki sudut dan nadanya.`, kpi:"fit", target:4, fix:"Sudut pandang, nada, dan pilihan kata sesuai brief."},
    upsell:{subj:"Hasilnya bagus! Kami mau lebih", body:`Kerja bagus, kami puas. Sekarang kami ingin menjangkau orang yang mencari \"${v}\". Tolong sesuaikan artikel yang sama agar juga menang untuk kata kunci itu tanpa kehilangan yang sekarang.`, kpi:"upsell", target:70, kw2:v, fix:"Tambahkan bagian dan subjudul untuk kata kunci kedua."}
  }[key];
  mail.key = key;
  return mail;
};
E.reqKpiValue = function(mail, page, peer, seo, post, brief){
  if (mail.kpi === "position") return page.pos;
  if (mail.kpi === "ctr") return +page.ctr.toFixed(3);
  if (mail.kpi === "conversions") return page.conv;
  if (mail.kpi === "fit") return +peer.crit.fit.toFixed(1);
  if (mail.kpi === "upsell") { const s2 = E.seoScore(Object.assign({}, post, {kw:mail.kw2}), brief, {}); return s2.score; }
};
E.reqAttain = (mail, v) => mail.kpi === "position" ? clamp((11 - v) / (11 - mail.target), 0, 1.3) : clamp(v / mail.target, 0, 1.3);

// How much the revision changed in the parts the client asked about (for the extra peer criterion).
E.requestAnswered = function(mail, before, after){
  const diff = (a, b) => { const A = new Set(words(a)), B = words(b); if (!B.length) return 0; return B.filter(w => !A.has(w)).length / B.length; };
  const parts = {position:["title","body","kw"], ctr:["title","meta"], conversions:["cta","body"], fit:["body","title"], upsell:["body"]}[mail.key];
  const ch = parts.reduce((a, k) => a + diff(before[k], after[k]), 0) / parts.length;
  return clamp(1.5 + ch * 9, 1, 5);
};
// Pitch rubric: five objective checks, 20 points each.
E.pitchRubric = function(t, b){
  const w = low(t), n = (t || "").trim().split(/\s+/).filter(Boolean).length;
  const goalW = words(b.goal + " " + b.area).filter(x => x.length > 4);
  const checks = [
    ["Menyebut nama klien", w.includes(low(b.brand))],
    ["Menyebut masalah atau tujuan klien", b.cues.some(c => w.includes(c)) || goalW.filter(x => w.includes(x)).length >= 2],
    ["Ada rencana konkret (angka, waktu, atau saluran)", /\d/.test(w) || /(artikel|google|kata kunci|minggu|bulan|konten|blog|halaman)/.test(w)],
    ["Ada alasan memilih agensi ini", /(kami|tim)/.test(w) && /(karena|sudah|pernah|khusus|fokus|terbukti|berbeda|paham)/.test(w)],
    ["Panjang 12–40 kata", n >= 12 && n <= 40]
  ].map(([name, ok]) => ({name, ok}));
  return {score:checks.filter(c => c.ok).length * 20, checks};
};
return E;
})();
if (typeof window !== "undefined") window.ENGINE = ENGINE;
if (typeof module !== "undefined" && module.exports) module.exports = ENGINE;
