(function () {
  "use strict";
  const App = window.App;
  const main = document.getElementById("main");
  const nav = document.getElementById("nav");

  const NAV = [
    { id: "home", label: "首页", icon: "home" },
    { id: "bank", label: "题库", icon: "bank" },
    { id: "favorites", label: "收藏", icon: "bookmark", badge: "fav" },
    { id: "wrong", label: "错题本", icon: "wrong", badge: "wrong" },
    { id: "review", label: "复习", icon: "review", badge: "due" },
    { id: "exam", label: "模考", icon: "exam" },
    { id: "stats", label: "统计", icon: "stats" },
    { id: "settings", label: "设置", icon: "settings" }
  ];

  let lastView = "";

  function currentView() {
    const raw = (location.hash || "").replace(/^#\/?/, "").split("?")[0];
    return raw || "home";
  }

  function badgeCount(kind) {
    if (kind === "wrong") return App.wrongList(false).length;
    if (kind === "due") return App.dueList().length;
    if (kind === "fav") return App.bookmarkList().length;
    return 0;
  }

  function renderNav(view) {
    const active = view === "quiz" || view === "search" ? "bank" : view;
    const buttons = NAV.map(function (item) {
      const n = item.badge ? badgeCount(item.badge) : 0;
      return '<button class="nav-item ' + (active === item.id ? "active" : "") +
        '" data-action="nav" data-view="' + item.id + '">' + App.icon(item.icon, 19) +
        "<span>" + item.label + "</span>" +
        (n ? '<span class="nav-badge">' + (n > 99 ? "99+" : n) + "</span>" : "") + "</button>";
    }).join("");
    const mode = (App.state && App.state.settings && App.state.settings.mode) || "cs408";
    const modes = [
      { key: "cs408", label: "408" },
      { key: "politics", label: "政治" }
    ];
    const sw = '<div class="mode-switch">' + modes.map(function (m) {
      return '<button class="mode-btn ' + (mode === m.key ? "active" : "") +
        '" data-action="switch-mode" data-mode="' + m.key + '">' + m.label + "</button>";
    }).join("") + "</div>";
    nav.innerHTML = buttons + sw;
  }

  App.go = function (view, params) {
    if (params) Object.assign(App.ui, params);
    const target = "#/" + view;
    if (location.hash === target) {
      App.render();
    } else {
      location.hash = target;
    }
  };

  App.render = function () {
    const view = currentView();
    const fn = App.views[view] || App.views.home;
    try {
      main.innerHTML = fn();
    } catch (e) {
      console.error(e);
      main.innerHTML = '<div class="page"><div class="card card-pad"><h3>页面渲染出错</h3><p class="muted">' +
        App.esc(e.message || String(e)) + "</p></div></div>";
    }
    if (!App.storageOK) {
      main.insertAdjacentHTML("afterbegin",
        '<div class="card card-pad mb-16" style="border-color:var(--warning);background:var(--warning-soft);color:var(--warning)">' +
        '<div class="flex-center gap-8" style="font-size:13px;font-weight:600">' + App.icon("wrong", 17) +
        " 当前浏览器禁止本地存储，做题记录可能无法保存。请用 Chrome / Edge 打开，并在设置里定期导出备份。</div></div>");
    }
    renderNav(view);
    if (view !== lastView) {
      window.scrollTo(0, 0);
      lastView = view;
    }
    document.title = "考研刷题台 · " + (view === "home" ? "首页" : {
      bank: "题库", quiz: "答题", favorites: "收藏", wrong: "错题本", review: "复习",
      exam: "模拟考试", stats: "统计", settings: "设置", search: "搜题"
    }[view] || "刷题");
  };

  function confirmExit() {
    App.modal({
      title: "退出当前练习？",
      body: "已完成的部分已经保存，未提交的当前题不会记入统计。",
      actions: [
        { label: "继续刷", cls: "btn-ghost" },
        {
          label: "退出", cls: "btn-danger", onClick: function () {
            App.endSession();
            App.go("home");
          }
        }
      ]
    });
  }

  function confirmExamExit() {
    App.modal({
      title: "退出模拟考试？",
      body: "退出后本次考试成绩不会保存，已答题目也不会计入统计。",
      actions: [
        { label: "继续考试", cls: "btn-ghost" },
        {
          label: "退出考试", cls: "btn-danger", onClick: function () {
            App.endSession();
            App.go("home");
          }
        }
      ]
    });
  }

  function confirmSubmitExam() {
    const s = App.session;
    if (!s || !s.exam) return;
    const blank = s.ids.filter(function (id) { return !s.answers[id]; }).length;
    App.modal({
      title: "确认交卷？",
      body: blank ? "还有 " + blank + " 题未作答，未答按 0 分计。" : "40 题已全部作答，交卷后统一判分。",
      actions: [
        { label: "再检查一下", cls: "btn-ghost" },
        {
          label: "交卷", cls: "btn-primary", onClick: function () {
            App.finishExam(false);
          }
        }
      ]
    });
  }

  function startWrong(mode) {
    const list = App.wrongList(mode === "mastered");
    if (!list.length) {
      App.toast(mode === "mastered" ? "还没有已掌握的题" : "错题本是空的");
      return;
    }
    App.startSession(list.map(function (q) { return q.id; }), "wrong",
      mode === "mastered" ? "已掌握重练" : "错题重练");
  }

  function startReview() {
    const due = App.dueList();
    if (!due.length) {
      App.toast("今天没有到期题");
      return;
    }
    App.startSession(due.map(function (x) { return x.qid; }), "review", "今日复习");
  }

  function startFiltered() {
    const list = App.pickQuestions({
      subject: App.ui.bankSubject,
      year: App.ui.bankYear,
      difficulty: App.ui.bankDiff,
      status: App.ui.bankStatus,
      order: App.ui.bankOrder,
      limit: Number(App.ui.bankLimit) || 0
    });
    if (!list.length) {
      App.toast("当前筛选没有题目");
      return;
    }
    const sub = App.subjectMap.get(App.ui.bankSubject);
    App.startSession(list.map(function (q) { return q.id; }), "practice",
      (sub ? sub.name : "题库") + " · " + (App.ui.bankOrder === "adaptive" ? "自适应" : "练习"));
  }

  function startSection(secId) {
    const list = App.pickQuestions({
      subject: App.ui.bankSubject,
      section: secId,
      year: App.ui.bankYear,
      difficulty: App.ui.bankDiff,
      status: App.ui.bankStatus,
      order: App.ui.bankOrder,
      limit: Number(App.ui.bankLimit) || 0
    });
    if (!list.length) {
      App.toast("这个考点在当前筛选下没有题");
      return;
    }
    App.startSession(list.map(function (q) { return q.id; }), "practice",
      secId + " " + list[0].secName);
  }

  function quickStart() {
    const list = App.pickQuestions({ order: "random", limit: 20 });
    App.startSession(list.map(function (q) { return q.id; }), "practice", "随机练习 · 20 题");
  }

  function repeatSession() {
    if (!App.session) return;
    const s = App.session;
    s.ids = App.shuffle(s.ids);
    s.idx = 0;
    s.answers = {};
    s.submitted = {};
    s.startAt = Date.now();
    s.qStart = Date.now();
    s.finished = false;
    s.result = null;
    s.recorded = false;
    App.saveSession();
    App.go("quiz");
  }

  function exitWithConfirm() {
    if (App.session && App.session.exam) confirmExamExit();
    else confirmExit();
  }

  nav.addEventListener("click", function (e) {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    if (el.dataset.action === "nav") { App.go(el.dataset.view); return; }
    if (el.dataset.action === "switch-mode") { App.switchMode(el.dataset.mode); return; }
  });

  main.addEventListener("click", function (e) {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const action = el.dataset.action;

    if (action === "nav") { App.go(el.dataset.view); return; }
    if (action === "open-subject") { App.ui.bankSubject = el.dataset.subject; App.go("bank"); return; }
    if (action === "bank-subject") { App.ui.bankSubject = el.dataset.subject; App.render(); return; }
    if (action === "stats-subject") { App.ui.statsSubject = el.dataset.subject; App.render(); return; }
    if (action === "open-search") { App.go("search"); return; }
    if (action === "quick-start") { quickStart(); return; }
    if (action === "start-filtered") { startFiltered(); return; }
    if (action === "start-section") { startSection(el.dataset.sec); return; }
    if (action === "start-wrong") { startWrong(el.dataset.mode); return; }
    if (action === "start-review") { startReview(); return; }
    if (action === "open-wrong") { App.go("wrong"); return; }
    if (action === "go-home") { App.go("home"); return; }
    if (action === "open-exam") { App.go("exam"); return; }
    if (action === "exam-duration") { App.ui.examDuration = Number(el.dataset.min); App.render(); return; }
    if (action === "start-exam") { App.startExam(App.ui.examDuration || 45); return; }
    if (action === "start-year-exam") { App.startYearExam(el.dataset.year, App.ui.examDuration || 45); return; }
    if (action === "smart-start") {
      const ids = App.recommendQuestions(20);
      App.startSession(ids, "smart", "智能组卷 · 20 题");
      return;
    }
    if (action === "fav-tab") { App.ui.favTab = el.dataset.tab; App.render(); return; }
    if (action === "start-favorites") {
      const list = el.dataset.tab === "flagged" ? App.flaggedList() : App.bookmarkList();
      if (!list.length) { App.toast("还没有题目"); return; }
      App.startSession(list.map(function (q) { return q.id; }), "favorites",
        el.dataset.tab === "flagged" ? "待定题练习" : "收藏题练习");
      return;
    }
    if (action === "export-wrong-md") { App.exportWrongMarkdown(); return; }
    if (action === "export-wrong-csv") { App.exportWrongCSV(); return; }
    if (action === "print-wrong") { App.printWrong(); return; }
    if (action === "submit-exam") { confirmSubmitExam(); return; }
    if (action === "exit-exam") { confirmExamExit(); return; }
    if (action === "exam-again") { App.endSession(); App.go("exam"); return; }
    if (action === "exam-wrong") {
      const s = App.session;
      if (!s || !s.result) return;
      const ids = s.ids.filter(function (id) {
        const q = App.qmap.get(id);
        return q && s.answers[id] && s.answers[id] !== q.answer;
      });
      if (!ids.length) { App.toast("这次没有错题"); return; }
      App.startSession(ids, "wrong", "本次模考错题");
      return;
    }
    if (action === "resume") { App.go("quiz"); return; }
    if (action === "repeat-session") { repeatSession(); return; }
    if (action === "submit") {
      const r = App.submitCurrent();
      if (r) App.render();
      return;
    }
    if (action === "answer") {
      App.chooseAnswer(el.dataset.choice);
      App.render();
      return;
    }
    if (action === "next") { App.nextQuestion(); return; }
    if (action === "prev") { App.prevQuestion(); return; }
    if (action === "jump") {
      if (!App.session) return;
      App.session.idx = Number(el.dataset.idx);
      App.session.qStart = Date.now();
      App.saveSession();
      App.go("quiz");
      return;
    }
    if (action === "reason") {
      const q = App.currentQ();
      if (q) { App.setErrorReason(q.id, el.dataset.reason); App.render(); }
      return;
    }
    if (action === "bookmark") {
      const q = App.currentQ();
      const id = el.dataset.id || (q && q.id);
      if (id) {
        const on = App.toggleBookmark(id);
        App.toast(on ? "已收藏" : "已取消收藏");
        App.render();
      }
      return;
    }
    if (action === "toggle-flag") {
      const q = App.currentQ();
      const id = el.dataset.id || (q && q.id);
      if (id) {
        const on = App.toggleFlag(id);
        App.toast(on ? "已标记待定" : "已取消待定");
        App.render();
      }
      return;
    }
    if (action === "reveal-answer") {
      App.ui.revealAnswers = App.ui.revealAnswers || {};
      App.ui.revealAnswers[el.dataset.id] = true;
      App.render();
      return;
    }
    if (action === "adjust-difficulty") {
      const q = App.currentQ();
      if (q) App.openDifficulty(q);
      return;
    }
    if (action === "mark-mastered") {
      const q = App.currentQ();
      if (q) { App.markMastered(q.id, true); App.toast("已移出待攻克错题"); App.render(); }
      return;
    }
    if (action === "exit-session") { exitWithConfirm(); return; }
    if (action === "redo-one") {
      const id = el.dataset.id;
      if (id && App.qmap.has(id)) App.startSession([id], "practice", "单题练习");
      return;
    }
    if (action === "master" || action === "unmaster") {
      App.markMastered(el.dataset.id, action === "master");
      App.render();
      return;
    }
    if (action === "zoom-image") {
      const q = App.currentQ();
      if (q) App.openImage(q.image);
      return;
    }
    if (action === "scratch") { App.openScratch(); return; }
    if (action === "ai-test") {
      if (!App.aiReady()) { App.toast("请先填写接口地址、模型和 API Key"); return; }
      App.toast("正在测试连接…");
      App.aiChat([{ role: "user", content: "请只回复：连接成功" }]).then(function (reply) {
        App.toast("连接成功：" + String(reply).replace(/\s+/g, " ").slice(0, 40));
      }).catch(function (err) {
        App.toast("连接失败：" + String(err && err.message || err).slice(0, 80));
      });
      return;
    }
    if (action === "toggle-hide-answer") {
      App.state.settings.hideWrongAnswer = !App.state.settings.hideWrongAnswer;
      App.saveState();
      App.render();
      return;
    }
    if (action === "toggle-dark") {
      App.state.settings.dark = !App.state.settings.dark;
      App.saveState();
      App.applyTheme();
      App.render();
      return;
    }
    if (action === "export") { App.exportState(); return; }
    if (action === "share") { App.shareState(); return; }
    if (action === "import") {
      const f = document.getElementById("importFile");
      if (f) f.click();
      return;
    }
    if (action === "import-merge") {
      const f = document.getElementById("importMergeFile");
      if (f) f.click();
      return;
    }
    if (action === "cloud-create") {
      App.toast("正在创建云端存档…");
      App.cloudCreate().then(function () {
        App.render();
        App.toast("云端存档已创建");
      }).catch(function (err) {
        App.toast(String(err && err.message || err).slice(0, 90));
      });
      return;
    }
    if (action === "cloud-sync") {
      App.toast("正在同步云端…");
      App.cloudSync().then(function (r) {
        App.render();
        App.toast("云端同步完成");
        App.cloudStatus("同步成功：已合并云端记录，本机共 " + r.questions + " 道题有作答记录", true);
      }).catch(function (err) {
        App.toast(String(err && err.message || err).slice(0, 90));
      });
      return;
    }
    if (action === "cloud-test") {
      App.toast("正在测试 GitHub…");
      App.cloudTest().then(function () {
        App.toast("连接正常");
      }).catch(function (err) {
        App.toast(String(err && err.message || err).slice(0, 90));
      });
      return;
    }
    if (action === "cloud-copy") { App.cloudCopy(); return; }
    if (action === "cloud-auto") {
      App.state.settings.cloud = App.state.settings.cloud || { token: "", gistId: "", auto: false, lastAt: 0 };
      App.state.settings.cloud.auto = !App.state.settings.cloud.auto;
      App.saveState();
      App.render();
      App.toast(App.state.settings.cloud.auto ? "已开启打开应用时自动同步" : "已关闭自动同步");
      return;
    }
    if (action === "sync-test") {
      App.toast("正在测试连接…");
      App.syncTest().then(function () {
        App.toast("连接正常");
      }).catch(function (err) {
        App.toast(String(err && err.message || err).slice(0, 90));
      });
      return;
    }
    if (action === "sync-now") {
      App.toast("正在同步…");
      App.syncNow().then(function (r) {
        App.render();
        App.toast(r.remote ? "同步完成，已合并两台设备的记录" : "已上传本机记录");
        App.syncStatus("同步成功：" + (r.remote ? "已合并两台设备记录" : "已上传本机记录") + "，本机共 " + r.questions + " 道题有作答记录", true);
      }).catch(function (err) {
        App.toast(String(err && err.message || err).slice(0, 90));
      });
      return;
    }
    if (action === "reset") {
      App.modal({
        title: "清空全部学习记录？",
        body: "做题记录、错题、笔记、收藏、保留的草稿和模考历史都会被删除，且不可恢复。题库不会受影响。",
        actions: [
          { label: "取消", cls: "btn-ghost" },
          { label: "确认清空", cls: "btn-danger", onClick: function () { App.resetState(); } }
        ]
      });
      return;
    }
    if (action === "wrong-tab") { App.ui.wrongTab = el.dataset.tab; App.render(); return; }
    if (action === "wrong-subject") { App.ui.wrongSubject = el.dataset.subject; App.render(); return; }
  });

  main.addEventListener("change", function (e) {
    const el = e.target.closest("[data-filter]");
    if (!el) return;
    const key = el.dataset.filter;
    if (key === "bank-year") App.ui.bankYear = el.value;
    if (key === "bank-diff") App.ui.bankDiff = el.value;
    if (key === "bank-status") App.ui.bankStatus = el.value;
    if (key === "bank-order") App.ui.bankOrder = el.value;
    if (key === "bank-limit") App.ui.bankLimit = Number(el.value);
    if (key === "daily-goal") {
      App.state.settings.dailyGoal = Number(el.value);
      App.saveState();
      App.toast("每日目标已更新");
    }
    App.render();
  });

  main.addEventListener("change", function (e) {
    const preset = e.target.closest("[data-ai-preset]");
    if (preset) {
      const p = App.aiPresets[preset.value];
      if (p) {
        const patch = { preset: preset.value };
        if (p.baseUrl) patch.baseUrl = p.baseUrl;
        if (p.model) patch.model = p.model;
        App.saveAIConfig(patch);
        App.render();
        App.toast("已切换为 " + p.name);
      }
      return;
    }
    const field = e.target.closest("[data-ai-field]");
    if (field) {
      const patch = {};
      patch[field.dataset.aiField] = field.value.trim();
      App.saveAIConfig(patch);
      App.toast("AI 配置已保存");
      return;
    }
    const syncField = e.target.closest("[data-sync-field]");
    if (syncField) {
      App.state.settings.sync = App.state.settings.sync || { url: "", token: "408", lastAt: 0 };
      App.state.settings.sync[syncField.dataset.syncField] = syncField.value.trim();
      App.saveState();
      App.toast("同步配置已保存");
      return;
    }
    const cloudField = e.target.closest("[data-cloud-field]");
    if (cloudField) {
      App.state.settings.cloud = App.state.settings.cloud || { token: "", gistId: "", auto: false, lastAt: 0 };
      App.state.settings.cloud[cloudField.dataset.cloudField] = cloudField.value.trim();
      App.saveState();
      App.toast("云端配置已保存");
      return;
    }
    const setting = e.target.closest("[data-setting]");
    if (setting && setting.dataset.setting === "exam-date") {
      App.state.settings.examDate = setting.value;
      App.saveState();
      App.toast("考试日期已保存");
    }
  });

  main.addEventListener("input", function (e) {
    if (e.target.id === "searchInput") {
      App.ui.search = e.target.value;
      const box = document.getElementById("searchResults");
      if (box) box.innerHTML = App.views.searchResults();
      return;
    }
    if (e.target.matches("[data-note]")) {
      const qid = e.target.dataset.note;
      const value = e.target.value;
      clearTimeout(e.target._noteTimer);
      e.target._noteTimer = setTimeout(function () { App.setNote(qid, value); }, 280);
    }
  });

  main.addEventListener("change", function (e) {
    if (e.target.id === "importFile" && e.target.files && e.target.files[0]) {
      App.importState(e.target.files[0]);
      e.target.value = "";
      return;
    }
    if (e.target.id === "importMergeFile" && e.target.files && e.target.files[0]) {
      App.importState(e.target.files[0], true);
      e.target.value = "";
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (!document.getElementById("overlay").classList.contains("hidden")) {
        App.closeOverlay();
        return;
      }
      if (!document.getElementById("modal").classList.contains("hidden")) {
        App.closeModal();
        return;
      }
    }
    const tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select" || e.target.isContentEditable) return;
    if (currentView() !== "quiz" || !App.session) return;
    const s = App.session;
    if (s.exam || s.finished) return;
    const q = App.currentQ();
    if (!q) return;
    const submitted = !!s.submitted[q.id];
    if (!submitted) {
      const map = { a: "A", b: "B", c: "C", d: "D", "1": "A", "2": "B", "3": "C", "4": "D" };
      const key = e.key.toLowerCase();
      if (map[key]) {
        e.preventDefault();
        App.chooseAnswer(map[key]);
        App.render();
        return;
      }
      if (e.key === "Enter" && s.answers[q.id]) {
        e.preventDefault();
        App.submitCurrent();
        App.render();
        return;
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      App.nextQuestion();
      return;
    }
    if (e.key === "ArrowLeft") { e.preventDefault(); App.prevQuestion(); }
    if (e.key === "ArrowRight") { e.preventDefault(); App.nextQuestion(); }
  });

  window.addEventListener("hashchange", App.render);

  setInterval(function () {
    if (!App.session) return;
    if (App.session.exam && !App.session.finished) {
      const left = App.examRemaining();
      const el = document.querySelector("[data-exam-timer]");
      if (el) {
        el.classList.toggle("hot", left < 300);
        el.innerHTML = App.icon("clock", 15) + App.fmtDuration(left);
      }
      if (left <= 0) {
        App.finishExam(true);
        App.render();
      }
      return;
    }
    if (!App.session.finished) {
      const el = document.querySelector("[data-session-timer]");
      if (el) {
        const used = Math.round((Date.now() - App.session.startAt) / 1000);
        el.innerHTML = App.icon("clock", 15) + App.fmtDuration(used);
      }
    }
  }, 1000);

  const aiFab = document.getElementById("aiFab");
  if (aiFab) aiFab.addEventListener("click", function () { App.openAI(); });

  renderNav("home");
  App.render();
  setTimeout(function () {
    const c = App.state.settings.cloud;
    if (c && c.auto && c.token && c.gistId) {
      App.cloudSync({ silent: true }).then(function () {
        if (currentView() === "settings") App.render();
      }).catch(function () {});
    }
  }, 1200);
})();
