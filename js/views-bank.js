(function () {
  "use strict";
  const App = window.App;
  App.views = App.views || {};

  App.ui = Object.assign({
    bankSubject: "ds",
    bankYear: "all",
    bankDiff: "all",
    bankStatus: "all",
    bankOrder: "random",
    bankLimit: 20,
    wrongTab: "active",
    wrongSubject: "all",
    search: ""
  }, App.ui || {});

  function yearsOf(subject) {
    const set = {};
    App.questions.forEach(function (q) {
      if (q.subject === subject) set[q.year] = true;
    });
    return Object.keys(set).sort(function (a, b) { return Number(b) - Number(a); });
  }

  function chapters(subject) {
    const map = {};
    App.subjects.forEach(function (s) {
      if (s.key !== subject) return;
      s.sections.forEach(function (sec) {
        const ch = sec.chapter || "全部";
        if (!map[ch]) map[ch] = [];
        map[ch].push(sec);
      });
    });
    return map;
  }

  App.views.bank = function () {
    const subject = App.ui.bankSubject;
    const info = App.subjectMap.get(subject) || App.subjects[0];
    if (!info) return App.empty("题库为空", "请先运行数据生成脚本。");
    const st = App.subjectStats(subject);
    const secStats = App.sectionStats();
    const groups = chapters(subject);
    const years = yearsOf(subject);
    const isPol = App.bankMode === "politics";

    const tabs = App.subjects.map(function (s) {
      return '<button class="tab ' + (s.key === subject ? "active" : "") +
        '" data-action="bank-subject" data-subject="' + s.key + '">' + App.esc(s.name) + "</button>";
    }).join("");

    const yearOpts = '<option value="all">全部年份</option>' + years.map(function (y) {
      return '<option value="' + y + '"' + (String(y) === String(App.ui.bankYear) ? " selected" : "") + ">" + y + " 年</option>";
    }).join("");

    const chapterHtml = Object.keys(groups).map(function (name, idx) {
      const secs = groups[name];
      const total = secs.reduce(function (n, s) { return n + s.count; }, 0);
      const rows = secs.map(function (sec) {
        const s = secStats[subject + "|" + sec.id] || { attempted: 0, total: sec.count, accuracy: 0, progress: 0 };
        return (
          '<div class="section-row">' +
          '<div class="s-name"><span title="' + App.esc(sec.name) + '">' + App.esc(sec.name) + "</span></div>" +
          '<div class="s-count">' + sec.count + " 题</div>" +
          '<div class="s-acc"><div class="progress"><i style="width:' + s.progress + '%"></i></div><span>' +
          (s.seen ? s.accuracy + "%" : "未做") + "</span></div>" +
          '<button class="btn btn-sm" data-action="start-section" data-sec="' + sec.id + '">练习</button>' +
          "</div>"
        );
      }).join("");
      return (
        '<details class="chapter" ' + (idx < 2 ? "open" : "") + ">" +
        "<summary>" + App.icon("chevron", 16) + "<h3>" + App.esc(name) + "</h3>" +
        '<span class="meta">' + secs.length + " 个考点 · " + total + " 题</span></summary>" +
        '<div class="chapter-body">' + rows + "</div></details>"
      );
    }).join("");

    const orderOpts = [
      ["random", "随机顺序"],
      ["sequence", "按题号顺序"],
      ["weak", "薄弱考点优先"],
      ["adaptive", "自适应难度"]
    ].map(function (x) {
      return '<option value="' + x[0] + '"' + (App.ui.bankOrder === x[0] ? " selected" : "") + ">" + x[1] + "</option>";
    }).join("");

    const diffOpts = [
      ["all", "全部难度"],
      ["basic", "基础 ★1-2"],
      ["mid", "强化 ★3"],
      ["hard", "冲刺 ★4-5"]
    ].map(function (x) {
      return '<option value="' + x[0] + '"' + (App.ui.bankDiff === x[0] ? " selected" : "") + ">" + x[1] + "</option>";
    }).join("");

    const statusOpts = [
      ["all", "全部状态"],
      ["new", "未做过"],
      ["wrong", "做错过"],
      ["mastered", "已掌握"],
      ["bookmarked", "已收藏"]
    ].map(function (x) {
      return '<option value="' + x[0] + '"' + (App.ui.bankStatus === x[0] ? " selected" : "") + ">" + x[1] + "</option>";
    }).join("");

    return (
      '<div class="page">' +
      '<div class="page-head"><div><div class="eyebrow">' + App.icon("bank", 14) + " 题库</div>" +
      "<h1>按考点刷题</h1><p>" + App.subjects.length + " 科 " + App.questions.length + " 题，题号与答案速查表逐题对齐。</p></div>" +
      '<button class="btn" data-action="open-search">' + App.icon("search") + " 搜题</button></div>" +

      '<div class="tabs">' + tabs + "</div>" +

      '<div class="kpi-grid mt-16" style="grid-template-columns:repeat(4,minmax(0,1fr))">' +
      '<div class="kpi"><small>题量</small><strong>' + st.total + "</strong><span>道选择题</span></div>" +
      '<div class="kpi"><small>已覆盖</small><strong>' + st.attempted + "</strong><span>" + st.progress + "% 的题做过</span></div>" +
      '<div class="kpi"><small>正确率</small><strong>' + (st.seen ? st.accuracy + "%" : "—") + "</strong><span>" + st.seen + " 次作答</span></div>" +
      '<div class="kpi"><small>待攻克</small><strong>' + App.wrongList(false).filter(function (q) { return q.subject === subject; }).length +
      "</strong><span>错题</span></div></div>" +

      '<div class="filterbar">' +
      '<label>筛选</label>' +
      (isPol ? "" : '<select class="select" data-filter="bank-year">' + yearOpts + "</select>") +
      '<select class="select" data-filter="bank-diff">' + diffOpts + "</select>" +
      '<select class="select" data-filter="bank-status">' + statusOpts + "</select>" +
      '<select class="select" data-filter="bank-order">' + orderOpts + "</select>" +
      '<select class="select" data-filter="bank-limit">' +
      [10, 20, 50, 100, 0].map(function (n) {
        return '<option value="' + n + '"' + (Number(App.ui.bankLimit) === n ? " selected" : "") + ">" + (n ? n + " 题" : "全部") + "</option>";
      }).join("") + "</select>" +
      '<span class="spacer"></span>' +
      '<button class="btn btn-primary" data-action="start-filtered">' + App.icon("play") + " 开始练习</button>" +
      "</div>" +

      '<div class="muted mb-12" style="font-size:12px">提示：点某个考点的“练习”，只刷该考点；筛选条件会一起生效。</div>' +
      chapterHtml +
      "</div>"
    );
  };
})();
