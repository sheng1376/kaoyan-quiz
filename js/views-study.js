(function () {
  "use strict";
  const App = window.App;
  App.views = App.views || {};

  function thumbInner(q) {
    if (q.image) return '<img src="' + App.esc(q.image) + '" alt="" loading="lazy">';
    return '<span class="wrong-thumb-text">' + App.esc((q.text || "").replace(/\s+/g, " ").slice(0, 50)) + "</span>";
  }

  function wrongRow(q, mastered) {
    const att = App.attemptOf(q.id) || {};
    return (
      '<div class="wrong-row">' +
      '<button class="wrong-thumb" data-action="redo-one" data-id="' + q.id + '" aria-label="重做这题">' +
      thumbInner(q) + '</button>' +
      '<div class="wrong-main"><h4>' + App.esc(q.secName) + " · 第 " + q.index + " 题</h4>" +
      "<p>" + (q.text || "").replace(/\s+/g, " ").slice(0, 90) + "</p>" +
      '<div class="wrong-meta">' +
      '<span class="chip">' + q.year + " 年</span>" +
      '<span class="chip">' + App.esc(q.sec) + "</span>" +
      '<span class="chip danger">错 ' + att.wrong + " 次</span>" +
      (att.errorReason ? '<span class="chip warning">' + App.esc(att.errorReason) + "</span>" : "") +
      (att.note ? '<span class="chip brand">有笔记</span>' : "") +
      '<span class="chip">' + App.relative(att.lastAt) + "</span>" +
      "</div></div>" +
      '<div class="wrong-actions">' +
      '<button class="btn btn-sm btn-primary" data-action="redo-one" data-id="' + q.id + '">重做</button>' +
      (mastered
        ? '<button class="btn btn-sm" data-action="unmaster" data-id="' + q.id + '">恢复错题</button>'
        : '<button class="btn btn-sm" data-action="master" data-id="' + q.id + '">标记掌握</button>') +
      "</div></div>"
    );
  }

  App.views.wrong = function () {
    const tab = App.ui.wrongTab;
    const subject = App.ui.wrongSubject;
    let list = App.wrongList(tab === "mastered");
    if (subject !== "all") list = list.filter(function (q) { return q.subject === subject; });
    const reasons = App.reasonStats();

    const tabs = App.subjects.map(function (s) {
      return '<button class="tab ' + (subject === s.key ? "active" : "") + '" data-action="wrong-subject" data-subject="' +
        s.key + '">' + App.esc(s.name) + "</button>";
    }).join("");

    const rows = list.map(function (q) { return wrongRow(q, tab === "mastered"); }).join("");

    return (
      '<div class="page">' +
      '<div class="page-head"><div><div class="eyebrow">' + App.icon("wrong", 14) + " 错题本</div>" +
      "<h1>错题整理</h1><p>答错自动收录；连续两次答对，或手动标记，即归档为已掌握。</p></div>" +
      (list.length ? '<button class="btn btn-primary" data-action="start-wrong" data-mode="' + tab + '">' +
        App.icon("play") + " 重练这 " + list.length + " 题</button>" : "") +
      "</div>" +

      (tab === "active"
        ? '<div class="toolbar-line"><span class="muted">导出待攻克错题</span><span class="spacer"></span>' +
          '<button class="btn btn-sm" data-action="export-wrong-md">' + App.icon("download", 15) + " Markdown</button>" +
          '<button class="btn btn-sm" data-action="export-wrong-csv">' + App.icon("download", 15) + " CSV</button>" +
          '<button class="btn btn-sm" data-action="print-wrong">打印错题卷</button></div>'
        : "") +

      '<div class="tabs"><button class="tab ' + (tab === "active" ? "active" : "") +
      '" data-action="wrong-tab" data-tab="active">待攻克</button>' +
      '<button class="tab ' + (tab === "mastered" ? "active" : "") +
      '" data-action="wrong-tab" data-tab="mastered">已掌握</button></div>' +

      '<div class="tabs mt-12">' +
      '<button class="tab ' + (subject === "all" ? "active" : "") + '" data-action="wrong-subject" data-subject="all">全部</button>' +
      tabs + "</div>" +

      (Object.keys(reasons).length
        ? '<div class="card card-pad mt-16"><div class="card-head"><h3>错因分布</h3><small>手动标注</small></div>' +
          Object.keys(reasons).sort(function (a, b) { return reasons[b] - reasons[a]; }).map(function (r) {
            const max = Math.max.apply(null, Object.values(reasons));
            return '<div class="bar-row"><span class="bar-label">' + App.esc(r) + "</span>" +
              '<div class="progress"><i style="width:' + Math.round((reasons[r] / max) * 100) + '%"></i></div>' +
              '<span class="bar-val">' + reasons[r] + " 次</span></div>";
          }).join("") + "</div>"
        : "") +

      '<div class="card mt-16" style="overflow:hidden">' +
      (rows || App.empty(tab === "mastered" ? "还没有已掌握的题" : "错题本是空的",
        tab === "mastered" ? "连续答对两次后，错题会自动移到这里。" : "做错的题会自动收进来，并安排复习。",
        '<button class="btn btn-primary" data-action="quick-start">去刷 20 题</button>')) +
      "</div></div>"
    );
  };

  function favRow(q, tab) {
    const att = App.attemptOf(q.id) || {};
    return (
      '<div class="wrong-row">' +
      '<button class="wrong-thumb" data-action="redo-one" data-id="' + q.id + '" aria-label="做这题">' +
      thumbInner(q) + '</button>' +
      '<div class="wrong-main"><h4>' + App.esc(q.secName) + " · 第 " + q.index + " 题</h4>" +
      "<p>" + (q.text || "").replace(/\s+/g, " ").slice(0, 90) + "</p>" +
      '<div class="wrong-meta">' +
      '<span class="chip">' + q.year + " 年</span>" +
      '<span class="chip">' + App.esc(q.sec) + "</span>" +
      (att.wrong ? '<span class="chip danger">错 ' + att.wrong + " 次</span>" : "") +
      (tab === "flagged" ? '<span class="chip warning">待定</span>' : "") +
      (att.note ? '<span class="chip brand">有笔记</span>' : "") +
      "</div></div>" +
      '<div class="wrong-actions">' +
      '<button class="btn btn-sm btn-primary" data-action="redo-one" data-id="' + q.id + '">做这题</button>' +
      '<button class="btn btn-sm" data-action="' + (tab === "flagged" ? "toggle-flag" : "bookmark") +
      '" data-id="' + q.id + '">' + (tab === "flagged" ? "取消待定" : "取消收藏") + "</button>" +
      "</div></div>"
    );
  }

  App.views.favorites = function () {
    const tab = App.ui.favTab || "bookmark";
    const list = tab === "bookmark" ? App.bookmarkList() : App.flaggedList();
    const rows = list.map(function (q) { return favRow(q, tab); }).join("");
    return (
      '<div class="page">' +
      '<div class="page-head"><div><div class="eyebrow">' + App.icon("bookmark", 14) + " 收藏与待定</div>" +
      "<h1>稍后再看</h1><p>收藏的题和答题卡标记的待定题都集中在这里，可一键成组练习。</p></div>" +
      (list.length ? '<button class="btn btn-primary" data-action="start-favorites" data-tab="' + tab + '">' +
        App.icon("play") + " 练这 " + list.length + " 题</button>" : "") +
      "</div>" +
      '<div class="tabs">' +
      '<button class="tab ' + (tab === "bookmark" ? "active" : "") + '" data-action="fav-tab" data-tab="bookmark">收藏 ' +
      App.bookmarkList().length + "</button>" +
      '<button class="tab ' + (tab === "flagged" ? "active" : "") + '" data-action="fav-tab" data-tab="flagged">待定 ' +
      App.flaggedList().length + "</button></div>" +
      '<div class="card mt-16" style="overflow:hidden">' +
      (rows || App.empty(tab === "bookmark" ? "还没有收藏" : "没有待定题",
        tab === "bookmark" ? "答题时点“收藏”，这里就能集中复习。" : "答题时点旗子标记待定，回头集中处理。",
        '<button class="btn btn-primary" data-action="quick-start">去刷 20 题</button>')) +
      "</div></div>"
    );
  };

  App.views.review = function () {
    const due = App.dueList();
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const schedule = [];
    for (let i = 0; i < 7; i++) {
      const a = start + i * 86400000;
      const b = a + 86400000;
      let count = 0;
      Object.keys(App.state.reviews).forEach(function (qid) {
        const r = App.state.reviews[qid];
        const att = App.state.attempts[qid] || {};
        if (!att.mastered && r.due >= a && r.due < b) count += 1;
      });
      schedule.push({ label: i === 0 ? "今天" : App.fmtShort(a), count: count });
    }
    const max = Math.max.apply(null, schedule.map(function (x) { return x.count; }).concat([1]));

    const rows = due.slice(0, 20).map(function (x) {
      const q = x.q;
      const att = App.attemptOf(q.id) || {};
      return (
        '<div class="wrong-row">' +
        '<button class="wrong-thumb" data-action="redo-one" data-id="' + q.id + '">' +
        thumbInner(q) + '</button>' +
        '<div class="wrong-main"><h4>' + App.esc(q.secName) + " · 第 " + q.index + " 题</h4>" +
        "<p>" + (q.text || "").replace(/\s+/g, " ").slice(0, 90) + "</p>" +
        '<div class="wrong-meta"><span class="chip">' + q.year + " 年</span>" +
        '<span class="chip">已错 ' + (att.wrong || 0) + " 次</span>" +
        '<span class="chip warning">间隔 ' + (x.review.interval || 1) + " 天</span></div></div>" +
        '<div class="wrong-actions"><button class="btn btn-sm btn-primary" data-action="redo-one" data-id="' +
        q.id + '">复习</button></div></div>'
      );
    }).join("");

    return (
      '<div class="page">' +
      '<div class="page-head"><div><div class="eyebrow">' + App.icon("review", 14) + " 间隔复习</div>" +
      "<h1>到期复习</h1><p>按 1 / 2 / 4 / 7 / 15 / 30 天间隔安排；答对推进，答错回到 1 天。</p></div>" +
      (due.length ? '<button class="btn btn-primary" data-action="start-review">' + App.icon("play") +
        " 开始复习 " + due.length + " 题</button>" : "") +
      "</div>" +

      '<div class="card card-pad"><div class="review-hero">' +
      '<div><div class="due-num">' + due.length + "<small>题到期</small></div>" +
      '<div class="muted mt-8" style="font-size:12px">' + (due.length ? "建议今天清空" : "今天已经清空") + "</div></div>" +
      '<div><div class="schedule">' + schedule.map(function (x) {
        return '<div class="sch" title="' + x.label + " · " + x.count + ' 题">' +
          '<i style="height:' + Math.max(3, Math.round((x.count / max) * 100)) + '%"></i>' +
          "<small>" + x.label + "</small></div>";
      }).join("") + "</div><div class=\"muted mt-8\" style=\"font-size:11px;text-align:center\">未来 7 天到期量</div></div>" +
      "</div></div>" +

      '<div class="card mt-16" style="overflow:hidden">' +
      (rows || App.empty("今天没有到期题", "错题会在 1 天后进入复习队列，之后间隔逐步拉长。",
        '<button class="btn btn-primary" data-action="quick-start">去刷 20 题</button>')) +
      "</div></div>"
    );
  };
})();
