// Detection boxes: whatever the mouse points at gets a box with a label and a score, like the
// output of an object detector. One box, moved from thing to thing. Mouse only: nothing happens
// on touch screens, and nothing ever moves on its own.
(function () {
  if (!document.body || !document.createRange) return;

  // What gets a box: selector, label, and whether the box hugs the text or the whole element.
  var TARGETS = [
    [".intro h1", "name", "text"],
    [".intro .role", "role", "text"],
    [".intro .lead", "summary", "text"],
    ['.intro .links a[href^="mailto:"]', "email", "text"],
    [".intro .links a", "link", "text"],
    [".section-head h2", "title", "text"],
    [".highlight", "award", "box"],
    [".slide .panel-head h3", "project", "text"],
    [".slide-shot img", "image", "box"],
    [".tags li", "tool", "box"],
    ["#experience .entries h3", "job", "text"],
    ["#education .entries h3", "degree", "text"],
    ["#certificates .entries h3", "certificate", "text"],
    [".entry-logo", "logo", "box"],
  ];
  var ANY = TARGETS.map(function (t) { return t[0]; }).join(",");

  var box = document.createElement("div"), label = document.createElement("span"), shown = null;
  box.className = "det-box mono";
  box.setAttribute("aria-hidden", "true");
  box.appendChild(label);
  document.body.appendChild(box);

  // A steady made-up score between 0.90 and 0.99, the same every time for the same thing.
  function score(text) {
    var h = 0;
    for (var i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) % 9973;
    return (0.90 + (h % 10) / 100).toFixed(2);
  }

  function show(el) {
    if (el === shown) return;
    var kind = null;
    for (var i = 0; i < TARGETS.length && !kind; i++) if (el.matches(TARGETS[i][0])) kind = TARGETS[i];
    var r;
    if (kind[2] === "text") {
      var range = document.createRange();
      range.selectNodeContents(el);
      r = range.getBoundingClientRect();
    } else r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var pad = kind[2] === "text" ? 6 : 4;
    if (!shown) {                       // coming from nothing: appear in place instead of sliding in from the last spot
      box.classList.add("jump");
    }
    box.style.transform = "translate(" + (r.left + window.scrollX - pad).toFixed(1) + "px," + (r.top + window.scrollY - pad).toFixed(1) + "px)";
    box.style.width = (r.width + pad * 2).toFixed(1) + "px";
    box.style.height = (r.height + pad * 2).toFixed(1) + "px";
    label.textContent = kind[1] + " " + score(kind[1] + (el.textContent || el.alt || ""));
    if (!shown) { void box.offsetWidth; box.classList.remove("jump"); }
    box.classList.add("on");
    shown = el;
  }
  function hide() {
    if (!shown) return;
    shown = null;
    box.classList.remove("on");
  }

  document.addEventListener("pointerover", function (e) {
    if (e.pointerType !== "mouse") return;
    var el = e.target.closest ? e.target.closest(ANY) : null;
    if (el) show(el); else hide();
  });
  document.documentElement.addEventListener("pointerleave", hide);
  // things can slide away under the mouse (the projects carousel) or change size
  document.addEventListener("scroll", function (e) { if (e.target !== document) hide(); }, true);
  window.addEventListener("resize", hide);
})();
