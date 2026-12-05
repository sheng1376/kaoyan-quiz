(function () {
  "use strict";

  const App = (window.App = window.App || {});

  const paths = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-7h5v7"/>',
    bank: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v18H6.5A2.5 2.5 0 0 0 4 22V4.5Z"/><path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20"/><path d="M8 6h8"/>',
    wrong: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6"/><path d="M12 16.6v.4"/>',
    review: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/><path d="M12 7v5l3 2"/>',
    exam: '<path d="M6 2h9l4 4v16H6z"/><path d="M14 2v5h5"/><path d="M9 12h6M9 16h6"/>',
    stats: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    settings: '<path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h7M15 18h5"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="13" cy="18" r="2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    play: '<path d="m8 5 11 7-11 7V5Z"/>',
    bookmark: '<path d="M6 3h12v18l-6-4-6 4V3Z"/>',
    note: '<path d="M5 3h14v14l-4 4H5z"/><path d="M15 21v-4h4"/><path d="M8 8h8M8 12h6"/>',
    zoom: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M11 8v6M8 11h6"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="m5 12 4.5 4.5L19 7"/>',
    download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 20h16"/>',
    upload: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 20h16"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="m6 7 1 14h10l1-14"/><path d="M10 11v6M14 11v6"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4h11l-1.5 4L16 12H5"/>',
    spark: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5v-13Z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
    arrow: '<path d="M5 12h14"/><path d="m14 7 5 5-5 5"/>'
  };

  App.icon = function (name, size) {
    const s = size || 18;
    return (
      '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s +
      '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (paths[name] || paths.spark) + "</svg>"
    );
  };

  App.esc = function (value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  App.clamp = function (n, min, max) {
    return Math.max(min, Math.min(max, n));
  };

  App.shuffle = function (list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  App.pad = function (n) {
    return String(n).padStart(2, "0");
  };

  App.dayKey = function (ts) {
    const d = new Date(ts || Date.now());
    return d.getFullYear() + "-" + App.pad(d.getMonth() + 1) + "-" + App.pad(d.getDate());
  };

  App.fmtDate = function (ts) {
    const d = new Date(ts);
    return d.getMonth() + 1 + "月" + d.getDate() + "日";
  };

  App.fmtShort = function (ts) {
    const d = new Date(ts);
    return App.pad(d.getMonth() + 1) + "-" + App.pad(d.getDate());
  };

  App.fmtDuration = function (sec) {
    sec = Math.max(0, Math.floor(sec));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return App.pad(m) + ":" + App.pad(s);
  };

  App.relative = function (ts) {
    if (!ts) return "未做";
    const diff = Date.now() - ts;
    if (diff < 60 * 1000) return "刚刚";
    if (diff < 60 * 60 * 1000) return Math.floor(diff / 60000) + " 分钟前";
    if (diff < 24 * 60 * 60 * 1000) return Math.floor(diff / 3600000) + " 小时前";
    if (diff < 48 * 60 * 60 * 1000) return "昨天";
    return App.fmtDate(ts);
  };

  App.stars = function (n) {
    n = App.clamp(Number(n) || 1, 1, 5);
    return '<span class="stars" title="难度 ' + n + ' 星">' + "★".repeat(n) +
      '<span class="off">' + "★".repeat(5 - n) + "</span></span>";
  };

  App.pct = function (a, b) {
    if (!b) return 0;
    return Math.round((a / b) * 100);
  };

  App.subjectColor = function (key) {
    return { ds: "#2563eb", co: "#7c3aed", os: "#d97706", cn: "#0d9488" }[key] || "#4f46e5";
  };

  App.empty = function (title, text, actionHtml) {
    return (
      '<div class="empty"><div class="empty-ico">' + App.icon("book", 26) + "</div>" +
      "<h3>" + App.esc(title) + "</h3><p>" + App.esc(text) + "</p>" +
      (actionHtml ? '<div class="mt-16">' + actionHtml + "</div>" : "") + "</div>"
    );
  };

  let toastTimer = null;
  App.toast = function (msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2300);
  };

  App.closeModal = function () {
    const wrap = document.getElementById("modal");
    wrap.classList.add("hidden");
    wrap.innerHTML = "";
  };

  App.modal = function (opts) {
    const wrap = document.getElementById("modal");
    const actions = (opts.actions || []).map(function (a, i) {
      return '<button class="btn ' + (a.cls || "") + '" data-modal-action="' + i + '">' +
        App.esc(a.label) + "</button>";
    }).join("");
    wrap.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true">' +
      "<h3>" + App.esc(opts.title || "") + "</h3>" +
      (opts.body ? "<p>" + App.esc(opts.body) + "</p>" : "") +
      (opts.html || "") +
      '<div class="modal-actions">' + actions + "</div></div>";
    wrap.classList.remove("hidden");
    wrap.querySelectorAll("[data-modal-action]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const action = (opts.actions || [])[Number(btn.dataset.modalAction)];
        if (!action) return;
        if (action.keepOpen !== true) App.closeModal();
        if (action.onClick) action.onClick();
      });
    });
    wrap.onclick = function (e) {
      if (e.target === wrap) App.closeModal();
    };
  };

  let overlayScale = 1;
  let overlayBase = 1200;
  let scratchCleanup = null;

  function applyOverlayScale() {
    const img = document.getElementById("overlayImg");
    if (!img) return;
    overlayBase = Math.min(window.innerWidth * 0.96, 1400);
    img.style.width = Math.round(overlayBase * overlayScale) + "px";
  }

  App.openImage = function (src) {
    const overlay = document.getElementById("overlay");
    if (scratchCleanup) scratchCleanup();
    overlayScale = 1;
    overlay.innerHTML =
      '<div class="overlay-tools">' +
      '<button class="icon-btn" data-zoom="out" aria-label="缩小">−</button>' +
      '<button class="icon-btn" data-zoom="reset" aria-label="恢复">1×</button>' +
      '<button class="icon-btn" data-zoom="in" aria-label="放大">+</button>' +
      '<button class="icon-btn" data-zoom="close" aria-label="关闭">' + App.icon("x") + "</button>" +
      "</div>" +
      '<div class="overlay-img-wrap"><img id="overlayImg" src="' + App.esc(src) + '" alt="题目原图"></div>' +
      '<div class="overlay-tip">双指缩放或右上角 + / − · 点击空白处关闭</div>';
    overlay.classList.remove("hidden");
    applyOverlayScale();

    const zoomWrap = overlay.querySelector(".overlay-img-wrap");
    let pinchStart = 0;
    let pinchBase = 1;
    function touchDistance(touches) {
      const dx = touches[0].clientX - touches[1].clientX;
      const dy = touches[0].clientY - touches[1].clientY;
      return Math.max(1, Math.sqrt(dx * dx + dy * dy));
    }
    zoomWrap.addEventListener("touchstart", function (e) {
      if (e.touches.length === 2) {
        pinchStart = touchDistance(e.touches);
        pinchBase = overlayScale;
      }
    }, { passive: true });
    zoomWrap.addEventListener("touchmove", function (e) {
      if (e.touches.length === 2 && pinchStart) {
        e.preventDefault();
        overlayScale = App.clamp(pinchBase * (touchDistance(e.touches) / pinchStart), 0.75, 4);
        applyOverlayScale();
      }
    }, { passive: false });
    zoomWrap.addEventListener("touchend", function () { pinchStart = 0; });

    overlay.onclick = function (e) {
      const btn = e.target.closest("[data-zoom]");
      if (btn) {
        const z = btn.dataset.zoom;
        if (z === "close") App.closeOverlay();
        if (z === "in") overlayScale = Math.min(3, overlayScale + 0.25);
        if (z === "out") overlayScale = Math.max(0.75, overlayScale - 0.25);
        if (z === "reset") overlayScale = 1;
        applyOverlayScale();
        return;
      }
      if (e.target === overlay) App.closeOverlay();
    };
  };

  App.closeOverlay = function () {
    const overlay = document.getElementById("overlay");
    if (scratchCleanup) scratchCleanup();
    overlay.classList.add("hidden");
    overlay.innerHTML = "";
    overlay.onclick = null;
  };

  App.openScratch = function () {
    const overlay = document.getElementById("overlay");
    if (scratchCleanup) scratchCleanup();
    const colors = ["#111827", "#2563eb", "#dc2626", "#059669"];
    overlay.innerHTML =
      '<div class="scratch-shell">' +
      '<div class="scratch-top"><strong>草稿纸</strong>' +
      '<span class="scratch-save" id="scratchSave">自动保留本题草稿</span><span class="spacer"></span>' +
      '<button class="btn btn-sm" data-scratch="clear">清空本题</button>' +
      '<button class="btn btn-sm btn-primary" data-scratch="close">保留并关闭</button></div>' +
      '<div class="scratch-body">' +
      '<section class="scratch-question" id="scratchQuestion"></section>' +
      '<section class="scratch-editor"><div class="scratch-toolbar">' +
      '<button class="scratch-tool active" data-scratch-tool="pen">画笔</button>' +
      '<button class="scratch-tool" data-scratch-tool="erase">橡皮</button>' +
      '<span class="scratch-sep"></span>' +
      colors.map(function (c, i) {
        return '<button class="scratch-color' + (i === 0 ? " active" : "") +
          '" data-scratch-color="' + c + '" style="--swatch:' + c + '" aria-label="选择颜色 ' + c + '"></button>';
      }).join("") +
      '<input class="scratch-custom-color" id="scratchColor" type="color" value="#111827" aria-label="自定义画笔颜色">' +
      '<label class="scratch-size"><span id="scratchSizeLabel">画笔粗细</span> ' +
      '<input id="scratchSize" type="range" min="1" max="12" step="0.5" value="2.4">' +
      '<span id="scratchSizeValue">2.4</span></label>' +
      '<span class="scratch-sep"></span>' +
      '<div class="scratch-paper" role="group" aria-label="草稿纸底纹">' +
      '<button class="scratch-tool" data-scratch-paper="blank">空白</button>' +
      '<button class="scratch-tool" data-scratch-paper="line">横线</button>' +
      '<button class="scratch-tool" data-scratch-paper="grid">网格</button></div>' +
      '<button class="scratch-tool" data-scratch="undo">撤销</button></div>' +
      '<div class="scratch-wrap"><canvas id="scratchCanvas"></canvas></div>' +
      '<div class="scratch-tip">题目与 A-D 可直接作答 · 每题草稿独立保留 · 关闭不会删除</div>' +
      '</section></div></div>';
    overlay.classList.remove("hidden");

    const canvas = document.getElementById("scratchCanvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) { App.toast("当前浏览器不支持草稿纸"); return; }
    const questionArea = document.getElementById("scratchQuestion");
    const saveLabel = document.getElementById("scratchSave");
    const sizeInput = document.getElementById("scratchSize");
    const sizeValue = document.getElementById("scratchSizeValue");
    const sizeLabel = document.getElementById("scratchSizeLabel");
    const colorInput = document.getElementById("scratchColor");
    const wrapEl = canvas.parentElement;
    const prefs = App.scratchPrefs();
    let qid = App.currentQ() ? App.currentQ().id : "free";
    let strokes = App.getScratch(qid);
    let color = "#111827";
    let penSize = Number(prefs.penSize) || 2.4;
    let eraseSize = Number(prefs.eraseSize) || 16;
    let paper = prefs.paper || "blank";
    let tool = "pen";
    let drawing = null;
    let cssWidth = 1;
    let cssHeight = 1;

    function strokeWidth(stroke) {
      return stroke.tool === "erase" ? Math.max(4, stroke.size) : stroke.size;
    }

    function applyStyle(stroke) {
      ctx.globalCompositeOperation = stroke.tool === "erase" ? "destination-out" : "source-over";
      ctx.strokeStyle = stroke.color;
      ctx.fillStyle = stroke.color;
      ctx.lineWidth = strokeWidth(stroke);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
    }

    function drawDot(stroke) {
      const p = stroke.points[0];
      applyStyle(stroke);
      ctx.beginPath();
      ctx.arc(p[0] * cssWidth, p[1] * cssHeight, Math.max(0.8, strokeWidth(stroke) / 2), 0, Math.PI * 2);
      ctx.fill();
    }

    function drawSegment(stroke, index) {
      const points = stroke.points;
      if (points.length < 2) { drawDot(stroke); return; }
      const a = points[Math.max(0, index - 1)];
      const b = points[index];
      applyStyle(stroke);
      ctx.beginPath();
      ctx.moveTo(a[0] * cssWidth, a[1] * cssHeight);
      ctx.lineTo(b[0] * cssWidth, b[1] * cssHeight);
      ctx.stroke();
    }

    function drawStroke(stroke) {
      if (!stroke || !stroke.points || !stroke.points.length) return;
      if (stroke.points.length === 1) { drawDot(stroke); return; }
      applyStyle(stroke);
      ctx.beginPath();
      stroke.points.forEach(function (p, i) {
        const x = p[0] * cssWidth;
        const y = p[1] * cssHeight;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }

    function redraw() {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
      strokes.forEach(drawStroke);
    }

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      cssWidth = Math.max(1, rect.width);
      cssHeight = Math.max(1, rect.height);
      canvas.width = Math.max(1, Math.floor(cssWidth * dpr));
      canvas.height = Math.max(1, Math.floor(cssHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      redraw();
    }

    function updateSaveLabel(ok) {
      if (ok === false) {
        saveLabel.textContent = "保存失败，请导出备份";
        saveLabel.classList.add("error");
        return;
      }
      saveLabel.classList.remove("error");
      saveLabel.textContent = strokes.length ? "已保留 " + strokes.length + " 笔" : "自动保留本题草稿";
    }

    function save() {
      updateSaveLabel(App.saveScratch(qid, strokes));
    }

    function applyPaper() {
      wrapEl.classList.remove("paper-blank", "paper-line", "paper-grid");
      wrapEl.classList.add("paper-" + paper);
      overlay.querySelectorAll("[data-scratch-paper]").forEach(function (btn) {
        btn.classList.toggle("active", btn.dataset.scratchPaper === paper);
      });
    }

    function syncTools() {
      overlay.querySelectorAll("[data-scratch-tool]").forEach(function (btn) {
        btn.classList.toggle("active", btn.dataset.scratchTool === tool);
      });
      overlay.querySelectorAll("[data-scratch-color]").forEach(function (btn) {
        btn.classList.toggle("active", btn.dataset.scratchColor.toLowerCase() === color.toLowerCase());
      });
      colorInput.value = color;
      const erasing = tool === "erase";
      sizeLabel.textContent = erasing ? "橡皮粗细" : "画笔粗细";
      sizeInput.min = erasing ? "8" : "1";
      sizeInput.max = erasing ? "60" : "12";
      sizeInput.step = erasing ? "2" : "0.5";
      const current = erasing ? eraseSize : penSize;
      sizeInput.value = current;
      sizeValue.textContent = String(current);
      applyPaper();
    }

    function renderQuestion() {
      const q = App.currentQ();
      const s = App.session;
      if (!q || !s) {
        questionArea.innerHTML = '<div class="empty"><h3>自由草稿</h3><p>从题库开始练习后，这里会显示题目和选项。</p></div>';
        return;
      }
      if (s.finished && !s.exam) { App.closeOverlay(); return; }
      const submitted = !s.exam && !!(s.submitted && s.submitted[q.id]);
      const selected = s.answers[q.id];
      const sub = App.subjectMap.get(q.subject);
      const hasOptions = q.options && typeof q.options === "object";
      const selSet = {};
      if (selected) String(selected).split("").forEach(function (c) { if (c) selSet[c] = 1; });
      const ansSet = {};
      if (q.answer) String(q.answer).split("").forEach(function (c) { if (c) ansSet[c] = 1; });
      const buttons = ["A", "B", "C", "D"].map(function (c) {
        let cls = "answer-btn";
        if (submitted) {
          if (ansSet[c]) cls += " correct";
          else if (selSet[c]) cls += " wrong";
        } else if (selSet[c]) cls += " selected";
        const label = (hasOptions && q.options[c]) ? App.esc(q.options[c]) : "选项";
        return '<button class="' + cls + '" data-scratch-answer="' + c + '"' +
          (submitted ? " disabled" : "") + "><strong>" + c + "</strong><small>" + label + "</small></button>";
      }).join("");
      let controls = "";
      if (s.exam) {
        controls = '<div class="scratch-answer-hint">模考中只记录选项，交卷后判分</div>' +
          '<div class="scratch-question-actions"><button class="btn" data-scratch-action="prev"' +
          (s.idx === 0 ? " disabled" : "") + ">上一题</button>" +
          '<button class="btn btn-primary" data-scratch-action="next">下一题</button></div>';
      } else if (submitted) {
        controls = '<div class="scratch-feedback ' + (selected === q.answer ? "ok" : "bad") + '">' +
          (selected === q.answer ? "回答正确" : "回答错误") + " · 正确答案 " + q.answer + "</div>" +
          '<div class="scratch-question-actions"><button class="btn" data-scratch-action="prev"' +
          (s.idx === 0 ? " disabled" : "") + ">上一题</button>" +
          '<button class="btn btn-primary" data-scratch-action="next">' +
          (s.idx === s.ids.length - 1 ? "完成练习" : "下一题") + "</button></div>";
      } else {
        controls = '<div class="scratch-question-actions"><button class="btn" data-scratch-action="prev"' +
          (s.idx === 0 ? " disabled" : "") + ">上一题</button>" +
          '<button class="btn btn-primary" data-scratch-action="submit"' + (selected ? "" : " disabled") + ">提交答案</button></div>";
      }
      questionArea.innerHTML =
        '<div class="q-meta"><span class="chip brand">' + App.esc(sub ? sub.name : q.subject) + "</span>" +
        '<span class="chip">' + App.esc(q.sec) + " " + App.esc(q.secName) + "</span>" +
        '<span class="chip">' + (s.idx + 1) + " / " + s.ids.length + "</span></div>" +
        (q.text ? '<div class="q-stem">' + App.esc(q.text) + "</div>" : "") +
        (q.image ? '<div class="q-image-wrap"><img src="' + App.esc(q.image) + '" alt="题目原图"></div>' : "") +
        '<div class="answer-grid' + (hasOptions ? " is-text" : "") + '">' + buttons + "</div>" + controls;
    }

    function loadCurrentQuestion() {
      const q = App.currentQ();
      const nextId = q ? q.id : "free";
      if (nextId !== qid) {
        qid = nextId;
        strokes = App.getScratch(qid);
        redraw();
        updateSaveLabel();
      }
      renderQuestion();
    }

    function point(e) {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return [0, 0];
      return [
        Math.round(App.clamp((e.clientX - r.left) / r.width, 0, 1) * 10000) / 10000,
        Math.round(App.clamp((e.clientY - r.top) / r.height, 0, 1) * 10000) / 10000
      ];
    }

    canvas.addEventListener("pointerdown", function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      drawing = {
        tool: tool,
        color: color,
        size: tool === "erase" ? eraseSize : penSize,
        points: [point(e)]
      };
      strokes.push(drawing);
      drawDot(drawing);
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!drawing) return;
      e.preventDefault();
      const p = point(e);
      const last = drawing.points[drawing.points.length - 1];
      if (last[0] === p[0] && last[1] === p[1]) return;
      drawing.points.push(p);
      drawSegment(drawing, drawing.points.length - 1);
    });
    function end(e) {
      if (!drawing) return;
      drawing = null;
      try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
      save();
    }
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);

    sizeInput.addEventListener("input", function () {
      const value = Number(sizeInput.value);
      if (tool === "erase") eraseSize = value;
      else penSize = value;
      sizeValue.textContent = String(value);
    });
    sizeInput.addEventListener("change", function () {
      App.saveScratchPrefs({ penSize: penSize, eraseSize: eraseSize });
    });
    colorInput.addEventListener("input", function () {
      color = colorInput.value;
      tool = "pen";
      syncTools();
    });

    overlay.onclick = function (e) {
      const toolBtn = e.target.closest("[data-scratch-tool]");
      if (toolBtn) {
        tool = toolBtn.dataset.scratchTool;
        syncTools();
        return;
      }
      const paperBtn = e.target.closest("[data-scratch-paper]");
      if (paperBtn) {
        paper = paperBtn.dataset.scratchPaper;
        App.saveScratchPrefs({ paper: paper });
        syncTools();
        return;
      }
      const colorBtn = e.target.closest("[data-scratch-color]");
      if (colorBtn) {
        color = colorBtn.dataset.scratchColor;
        tool = "pen";
        syncTools();
        return;
      }
      const answerBtn = e.target.closest("[data-scratch-answer]");
      if (answerBtn) {
        const s = App.session;
        const q = App.currentQ();
        if (!s || !q || (!s.exam && s.submitted[q.id])) return;
        App.chooseAnswer(answerBtn.dataset.scratchAnswer);
        renderQuestion();
        App.render();
        return;
      }
      const actionBtn = e.target.closest("[data-scratch-action]");
      if (actionBtn) {
        const action = actionBtn.dataset.scratchAction;
        if (action === "submit") {
          if (App.submitCurrent()) { renderQuestion(); App.render(); }
          return;
        }
        if (action === "prev") App.prevQuestion();
        if (action === "next") App.nextQuestion();
        if (!App.session || (App.session.finished && !App.session.exam)) { App.closeOverlay(); return; }
        loadCurrentQuestion();
        App.render();
        return;
      }
      const btn = e.target.closest("[data-scratch]");
      if (!btn) return;
      if (btn.dataset.scratch === "close") { save(); App.closeOverlay(); }
      if (btn.dataset.scratch === "undo" && strokes.length) {
        strokes.pop();
        redraw();
        save();
      }
      if (btn.dataset.scratch === "clear") {
        App.modal({
          title: "清空本题草稿？",
          body: "只会删除这道题的草稿，其他题目的草稿和学习记录不受影响。",
          actions: [
            { label: "保留草稿", cls: "btn-ghost" },
            { label: "确认清空", cls: "btn-danger", onClick: function () {
              strokes = [];
              redraw();
              save();
            } }
          ]
        });
      }
    };

    window.addEventListener("resize", resize);
    scratchCleanup = function () {
      window.removeEventListener("resize", resize);
      scratchCleanup = null;
    };
    resize();
    requestAnimationFrame(resize);
    renderQuestion();
    updateSaveLabel();
    syncTools();
  };

  /* ---------- AI 答疑 ---------- */
  const AI_PRESETS = {
    deepseek: { name: "DeepSeek", baseUrl: "https://api.deepseek.com/v1", model: "deepseek-chat" },
    kimi: { name: "Kimi（月之暗面）", baseUrl: "https://api.moonshot.cn/v1", model: "moonshot-v1-8k" },
    zhipu: { name: "智谱 GLM", baseUrl: "https://open.bigmodel.cn/api/paas/v4", model: "glm-4-flash" },
    openai: { name: "OpenAI", baseUrl: "https://api.openai.com/v1", model: "gpt-4o-mini" },
    custom: { name: "自定义（OpenAI 兼容）", baseUrl: "", model: "" }
  };
  App.aiPresets = AI_PRESETS;

  let aiMessages = [];
  let aiBusy = false;

  function aiQuestionContext() {
    const q = App.currentQ();
    if (!q) return null;
    const s = App.session;
    const submitted = !!(s && !s.exam && s.submitted && s.submitted[q.id]);
    const sub = App.subjectMap.get(q.subject);
    const lines = [
      "科目：" + (sub ? sub.name : q.subject),
      "考点：" + q.sec + " " + q.secName,
      "年份：" + q.year,
      "题目原文：",
      String(q.text || "").slice(0, 1800)
    ];
    if (submitted) {
      lines.push("已作答：" + (s.answers[q.id] || "未选") + "，正确答案：" + q.answer);
    }
    return { text: lines.join("\n"), submitted: submitted };
  }

  function aiRenderMessages(box, context) {
    if (!App.aiReady()) {
      box.innerHTML =
        '<div class="ai-empty"><div class="ai-empty-ico">' + App.icon("spark", 26) + "</div>" +
        "<h3>先配置大模型接口</h3><p>支持 DeepSeek、Kimi、智谱、OpenAI 等 OpenAI 兼容接口。Key 只保存在本机。</p>" +
        '<button class="btn btn-primary mt-16" data-ai="settings">去设置接口</button></div>';
      return;
    }
    if (!aiMessages.length) {
      box.innerHTML =
        '<div class="ai-empty"><div class="ai-empty-ico">' + App.icon("spark", 26) + "</div>" +
        "<h3>问我这道题</h3><p>" +
        (context ? "我会结合当前题目帮你分析思路、讲解考点。" : "可以问 408 学习方法、概念辨析或解题步骤。") +
        "</p></div>";
      return;
    }
    box.innerHTML = aiMessages.map(function (m) {
      return '<div class="ai-msg ' + (m.role === "user" ? "user" : "bot") + '">' +
        '<div class="ai-bubble">' + App.esc(m.content).replace(/\n/g, "<br>") + "</div></div>";
    }).join("");
    box.scrollTop = box.scrollHeight;
  }

  App.openAI = function (initialPrompt) {
    const overlay = document.getElementById("overlay");
    if (scratchCleanup) scratchCleanup();
    overlay.innerHTML =
      '<div class="ai-shell">' +
      '<div class="ai-head"><strong>AI 答疑</strong>' +
      '<span class="chip" id="aiModelChip">' + App.esc(App.aiConfig().model || "未配置") + "</span>" +
      '<span class="spacer"></span>' +
      '<button class="btn btn-sm" data-ai="settings">接口设置</button>' +
      '<button class="icon-btn" data-ai="close" aria-label="关闭">' + App.icon("x") + "</button></div>" +
      '<div class="ai-context" id="aiContext"></div>' +
      '<div class="ai-messages" id="aiMessages"></div>' +
      '<div class="ai-quick" id="aiQuick"></div>' +
      '<div class="ai-composer"><textarea id="aiInput" rows="2" placeholder="输入问题，Enter 发送，Shift+Enter 换行"></textarea>' +
      '<button class="btn btn-primary" id="aiSend">发送</button></div>' +
      '<div class="ai-status" id="aiStatus">内容由大模型生成，请自行核对。</div>' +
      "</div>";
    overlay.classList.remove("hidden");

    const context = aiQuestionContext();
    const contextBox = document.getElementById("aiContext");
    const box = document.getElementById("aiMessages");
    const input = document.getElementById("aiInput");
    const sendBtn = document.getElementById("aiSend");
    const status = document.getElementById("aiStatus");
    const quick = document.getElementById("aiQuick");

    contextBox.innerHTML = context
      ? '<span class="ai-context-label">当前题目</span><span class="ai-context-text">' +
        App.esc(String(App.currentQ().text || "").replace(/\n+/g, " ").slice(0, 90)) + "…</span>"
      : '<span class="ai-context-label">自由提问</span><span class="ai-context-text">未选择题目，可直接提问</span>';

    quick.innerHTML = (context
      ? ["解释这道题", "给我解题步骤", "这题考什么知识点", "易错点提醒"]
      : ["408 怎么规划复习", "选择题提速技巧", "概念辨析方法"]
    ).map(function (p) {
      return '<button class="ai-quick-chip" data-ai-prompt="' + App.esc(p) + '">' + App.esc(p) + "</button>";
    }).join("");

    function setBusy(busy) {
      aiBusy = busy;
      sendBtn.disabled = busy;
      sendBtn.textContent = busy ? "思考中…" : "发送";
      status.textContent = busy ? "正在请求大模型…" : "内容由大模型生成，请自行核对。";
      status.classList.toggle("busy", busy);
    }

    function send(text) {
      const value = String(text || input.value || "").trim();
      if (!value || aiBusy) return;
      if (!App.aiReady()) { App.toast("请先在设置里配置 AI 接口"); return; }
      input.value = "";
      aiMessages.push({ role: "user", content: value });
      aiRenderMessages(box, context);
      setBusy(true);

      const system = [
        "你是 408 计算机学科专业基础考研辅导老师，擅长数据结构、计算机组成原理、操作系统、计算机网络。",
        "回答用简体中文，先给结论，再分点讲思路；计算题给出关键步骤；不要编造题目条件。",
        "如果用户提供的题目信息不完整，先说明缺少什么，再给出可执行的分析。"
      ].join("");
      const payload = [{ role: "system", content: system }];
      if (context) payload.push({ role: "system", content: "当前题目信息：\n" + context.text });
      payload.push.apply(payload, aiMessages.slice(-8));

      App.aiChat(payload).then(function (reply) {
        aiMessages.push({ role: "assistant", content: reply });
        aiRenderMessages(box, context);
        setBusy(false);
      }).catch(function (err) {
        const msg = String(err && err.message || err);
        const hint = /Failed to fetch|NetworkError|Load failed/i.test(msg)
          ? "网络请求失败：请检查接口地址、网络，或该接口是否允许浏览器跨域访问。"
          : msg;
        aiMessages.push({ role: "assistant", content: "请求失败：" + hint });
        aiRenderMessages(box, context);
        setBusy(false);
        status.textContent = "请求失败，可到“接口设置”检查配置。";
        status.classList.add("error");
      });
    }

    sendBtn.addEventListener("click", function () { send(); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        send();
      }
    });
    quick.addEventListener("click", function (e) {
      const chip = e.target.closest("[data-ai-prompt]");
      if (chip) send(chip.dataset.aiPrompt);
    });
    overlay.onclick = function (e) {
      const el = e.target.closest("[data-ai]");
      if (!el) return;
      if (el.dataset.ai === "close") App.closeOverlay();
      if (el.dataset.ai === "settings") {
        App.closeOverlay();
        App.go("settings");
      }
    };

    aiRenderMessages(box, context);
    if (initialPrompt) send(initialPrompt);
    else if (App.aiReady()) setTimeout(function () { input.focus(); }, 60);

    scratchCleanup = function () {
      aiBusy = false;
      scratchCleanup = null;
    };
  };

  window.addEventListener("resize", function () {
    if (!document.getElementById("overlay").classList.contains("hidden")) applyOverlayScale();
  });
})();
