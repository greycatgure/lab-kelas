/* Kantor Lab Bisnis: the picture (see KANTOR.md).

   The root index.html loads this file, after kantor/map.js, only when the
   student asks for the office. Everything the student sees of the office is
   made here and put on top of the menu page; the menu page itself stays as
   it is underneath.

     KantorOffice.start({ labs: LABS, tutup: function (alasan) {} })
       labs    the DAFTAR LAB list of the menu page
       tutup   called when the office closes: "menu" (the student chose
               Menu biasa), "gagal" (it could not be loaded)
       returns a promise: fulfilled when the student can walk, rejected when
       the office could not be loaded (it has then closed itself) */
var KantorOffice = (function () {
  "use strict";

  var M = window.KantorMap;
  var opts = null, root = null, view = null, msg = null, hidden = [];

  /* ---- The page around the picture --------------------------------------- */

  var CSS =
    ".kt{position:fixed; left:0; top:0; right:0; bottom:0; z-index:50; display:flex; flex-direction:column; background:#D5D9CE; color:#17202B;" +
    " font-family:\"Arial Narrow\",\"Helvetica Neue Condensed\",\"Liberation Sans Narrow\",system-ui,sans-serif; font-size:16px; line-height:1.3}" +
    ".kt *{box-sizing:border-box}" +
    ".kt-top{flex:none; display:flex; align-items:center; gap:10px; min-height:56px; padding:6px 8px 6px 14px; background:#17202B; color:#E7EAE2}" +
    ".kt-who{flex:1; min-width:0}" +
    ".kt-who b,.kt-who span{display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis}" +
    ".kt-who b{font-size:1.08rem}" +
    ".kt-who span{font-size:.84rem; color:#9AA69B}" +
    ".kt-btn{flex:none; min-height:44px; padding:6px 12px; font:inherit; font-size:.92rem; background:rgba(251,251,247,.94); color:#17202B; border:1px solid #8E9685; border-radius:5px; cursor:pointer}" +
    ".kt-btn:focus{outline:2px solid #F2C14E; outline-offset:2px}" +
    ".kt-view{flex:1; min-height:0; position:relative; overflow:hidden}" +
    ".kt-msg{position:absolute; left:0; right:0; top:42%; margin:0; padding:0 24px; text-align:center; font-size:1.05rem; color:#4A5563}";

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function button(text, onclick) {
    var b = el("button", "kt-btn", text);
    b.type = "button";
    b.onclick = onclick;
    return b;
  }

  function open() {
    if (!document.getElementById("kt-css")) {
      var style = el("style");
      style.id = "kt-css";
      style.textContent = CSS;
      document.head.appendChild(style);
    }
    root = el("div", "kt");
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-label", "Kantor Lab Bisnis");
    var top = el("div", "kt-top"), who = el("div", "kt-who");
    who.appendChild(el("b", "", "Kantor Lab Bisnis"));
    who.appendChild(el("span", "", "Tamu"));
    top.appendChild(who);
    top.appendChild(button("Menu biasa", function () { close("menu"); }));
    view = el("div", "kt-view");
    msg = el("p", "kt-msg");
    msg.setAttribute("role", "status");
    view.appendChild(msg);
    root.appendChild(top);
    root.appendChild(view);
    // The menu page stays where it is, but out of the way: no scrolling, and not read out.
    hidden = [].slice.call(document.body.children).filter(function (n) { return n.tagName !== "SCRIPT" && !n.hasAttribute("aria-hidden"); });
    hidden.forEach(function (n) { n.setAttribute("aria-hidden", "true"); });
    document.documentElement.style.overflow = "hidden";
    document.body.appendChild(root);
  }

  function close(reason) {
    if (!root) return;
    document.body.removeChild(root);
    root = null; view = null; msg = null;
    hidden.forEach(function (n) { n.removeAttribute("aria-hidden"); });
    hidden = [];
    document.documentElement.style.overflow = "";
    if (opts && opts.tutup) opts.tutup(reason);
  }

  function start(options) {
    if (root) return Promise.resolve();
    opts = options || {};
    open();
    msg.textContent = "Kantor sedang dibangun.";
    return Promise.resolve();
  }

  return { start: start, close: close, isOpen: function () { return !!root; } };
})();
