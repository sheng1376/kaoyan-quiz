(function () {
  "use strict";
  const App = window.App;
  App.views = App.views || {};

  App.ui = Object.assign({ examDuration: 45 }, App.ui || {});

  function setup() {
    const last = App.examList().slice(0, 5);
    const durations = [30, 45, 60, 90];
    const years = App.examYears();
    const isPol = App.bankMode === "politics";
    const examTitle = isPol ? "33 题，一次交卷" : "40 题，一次交卷";
    const examDesc = isPol
      ? "按真实政治选择题结构抽题：单选 16 题 + 多选 17 题，计时完成，交卷后统一判分。"
      : "按四科比例抽题，计时完成；交卷后统一判分，错题自动进入错题本。";
    const fullMark = isPol ? "满分 50 分" : "满分 80 分";
    const qtyText = isPol ? "33 题（单选 16 · 多选 17）" : "40 题 × 2 分";
    const composeText = isPol
      ? "马原 9 · 毛特 3 · 习概 7 · 史纲 7 · 道法 3 · 形策 4"
      : "数据结构 11 · 计组 11 · 操作系统 10 · 计网 8";
    const yearCard = years.length
      ? '<div class="card card-pad"><div class="card-head"><h3>按年份真题模考</h3><small>整套计时</small></div>' +
        '<p class="muted" style="margin:0 0 12px;font-size:11.5px;line-height:1.6">抽取该年全部选择题，按真实顺序作答；交卷后计入历年趋势。</p>' +
        '<div class="year-grid">' + years.map(function (y) {
          return '<button class="year-btn" data-action="start-year-exam" data-year="' + y.year + '">' +
            "<strong>" + y.year + "</strong><small>" + y.count + " 题</small></button>";
        }).join("") + "</div></div>"
      : "";
    const yearTrend = (function () {
      const byYear = {};
      App.examList().forEach(function (e) {
        if (!e.year) return;
        if (!byYear[e.year] || e.score > byYear[e.year].score) byYear[e.year] = e;
      });
      const keys = Object.keys(byYear).sort(function (a, b) { return Number(b) - Number(a); });
      if (!keys.length) return "";
      return '<div class="card card-pad mt-16"><div class="card-head"><h3>历年真题得分</h3><small>每年最好成绩</small></div>' +
        keys.slice(0, 8).map(function (y) {
          const e = byYear[y];
          const max = App.examMaxScore(e);
          return '<div class="bar-row"><span class="bar-label">' + y + " 年</span>" +
            '<div class="progress"><i style="width:' + Math.round((e.score / max) * 100) + '%"></i></div>' +
            '<span class="bar-val">' + e.score + " / " + max + "</span></div>";
        }).join("") + "</div>";
    })();
    const recent = last.length
      ? '<div class="card card-pad mt-16"><div class="card-head"><h3>最近模考</h3><small>最近 5 次</small></div>' +
        last.map(function (e) {
          return '<div class="meta-row"><span>' + App.fmtDate(e.at) + " · 用时 " + App.fmtDuration(e.used) + "</span>" +
            "<strong>" + e.score + " / " + App.examMaxScore(e) + " 分</strong></div>";
        }).join("") + "</div>"
      : "";

    return (
      '<div class="page">' +
      '<div class="page-head"><div><div class="eyebrow">' + App.icon("exam", 14) + " 模拟考试</div>" +
      "<h1>" + examTitle + "</h1><p>" + examDesc + "</p></div></div>" +

      '<div class="exam-setup">' +
      '<div class="card card-pad"><div class="card-head"><h3>考试设置</h3><small>' + fullMark + '</small></div>' +
      '<div class="meta-row"><span>题量</span><strong>' + qtyText + '</strong></div>' +
      '<div class="meta-row"><span>构成</span><strong>' + composeText + '</strong></div>' +
      '<div class="meta-row"><span>计时</span><strong>到时自动交卷</strong></div>' +
      '<div class="mt-16"><div class="muted mb-12" style="font-size:12px">选择时长</div>' +
      '<div class="exam-option">' + durations.map(function (m) {
        return '<button class="radio-card ' + (App.ui.examDuration === m ? "active" : "") +
          '" data-action="exam-duration" data-min="' + m + '">' + m + " 分钟</button>";
      }).join("") + "</div></div>" +
      '<button class="btn btn-primary btn-lg btn-block mt-20" data-action="start-exam">' +
      App.icon("play") + " 开始模拟考试</button>" +
      '<div class="muted mt-12" style="font-size:11.5px">考试中不显示对错；交卷后可查看得分和分科正确率。</div>' +
      "</div>" +
      yearCard +
      '<div class="card card-pad"><div class="card-head"><h3>考试规则</h3></div>' +
      '<div class="meta-row"><span>选择题</span><strong>' + (App.bankMode === "politics" ? "单选 + 多选" : "单选，四选一") + '</strong></div>' +
      '<div class="meta-row"><span>判分</span><strong>' + (App.bankMode === "politics" ? "全部选对得满分，漏选错选 0 分" : "答对 2 分，答错 0 分") + '</strong></div>' +
      '<div class="meta-row"><span>错题</span><strong>交卷后自动收录</strong></div>' +
      '<div class="meta-row"><span>建议</span><strong>先易后难，标记后回头</strong></div>' +
      '<div class="mt-16" style="padding:12px;border-radius:10px;background:var(--surface-2);color:var(--muted);font-size:11.5px;line-height:1.7">' +
      (App.bankMode === "politics"
        ? "本模考只针对选择题。严格按真实结构抽取 33 题：单选 16 题（每题 1 分）+ 多选 17 题（每题 2 分），满分 50 分。"
        : "本模考只针对选择题。真实 408 选择题为 40 题、每题 2 分；这里按题库四科题量比例抽题，用于节奏训练。") + "</div>" +
      "</div></div>" + recent + yearTrend + "</div>"
    );
  }

  function inProgress(s) {
    const q = App.currentQ();
    if (!q) return setup();
    const answered = Object.keys(s.answers).length;
    const selected = s.answers[q.id];
    const pct = Math.round(((s.idx + 1) / s.ids.length) * 100);
    const remaining = App.examRemaining();
    const att = App.attemptOf(q.id) || {};
    const cards = s.ids.map(function (id, i) {
      let cls = "ac-btn";
      if (s.answers[id]) cls += " answered";
      if ((App.state.attempts[id] || {}).flagged) cls += " flagged";
      if (i === s.idx) cls += " current";
      return '<button class="' + cls + '" data-action="jump" data-idx="' + i + '">' + (i + 1) + "</button>";
    }).join("");

    return (
      '<div class="page">' +
      '<div class="quiz-top">' +
      '<button class="icon-btn" data-action="exit-exam" aria-label="退出考试">' + App.icon("x") + "</button>" +
      '<div class="grow"><strong style="font-size:13px">' + App.esc(s.title || "模拟考试") + '</strong>' +
      '<div class="q-progress"><div class="progress"><i style="width:' + pct + '%"></i></div></div></div>' +
      '<span class="chip">已答 ' + answered + " / " + s.ids.length + "</span>" +
      '<span class="timer ' + (remaining < 300 ? "hot" : "") + '" data-exam-timer>' + App.icon("clock", 15) +
      App.fmtDuration(remaining) + "</span>" +
      '<button class="icon-btn ' + (att.flagged ? "active" : "") + '" data-action="toggle-flag" aria-label="标记待定">' + App.icon("flag", 17) + "</button>" +
      '<button class="icon-btn" data-action="scratch" aria-label="打开草稿纸">' + App.icon("note", 17) + "</button>" +
      '<button class="btn btn-dark" data-action="submit-exam">交卷</button>' +
      "</div>" +

      '<div class="quiz-layout"><div class="quiz-main"><div class="card q-card">' +
      '<div class="q-meta"><span class="chip brand">' + App.esc(App.subjectMap.get(q.subject).name) + "</span>" +
      '<span class="chip">' + App.esc(q.sec) + " " + App.esc(q.secName) + "</span>" +
      '<span class="chip">第 ' + (s.idx + 1) + " / " + s.ids.length + " 题</span></div>" +
      App.views.questionImage(q) +
      App.views.answerButtons(q, selected, false) +
      '<div class="answer-hint">考试中不显示对错，交卷后统一判分</div>' +
      '<div class="flex gap-8 mt-16" style="flex-wrap:wrap">' +
      '<button class="btn btn-lg" data-action="prev" ' + (s.idx === 0 ? "disabled" : "") + ">" +
      App.icon("left", 16) + " 上一题</button>" +
      '<button class="btn btn-primary btn-lg" data-action="next">' +
      (s.idx === s.ids.length - 1 ? "检查答题卡" : "下一题") + " " + App.icon("right", 16) + "</button>" +
      '<span class="spacer"></span>' +
      '<button class="btn btn-lg" data-action="submit-exam">交卷</button>' +
      "</div></div></div>" +
      '<aside class="quiz-side"><div class="card side-card"><h4>答题卡 · ' + s.ids.length + ' 题</h4>' +
      '<div class="answer-card">' + cards + "</div>" +
      '<div class="muted mt-12" style="font-size:11px;line-height:1.6">蓝色为已作答。交卷前可以随时修改。</div>' +
      '<button class="btn btn-primary btn-block mt-16" data-action="submit-exam">交卷并查看得分</button>' +
      "</div></aside></div></div>"
    );
  }

  function result(s) {
    const r = s.result;
    if (!r) return setup();
    const subRows = Object.keys(r.perSubject).map(function (key) {
      const x = r.perSubject[key];
      const sub = App.subjectMap.get(key);
      const pct = x.total ? Math.round((x.correct / x.total) * 100) : 0;
      return '<div class="bar-row"><span class="bar-label">' + App.esc(sub ? sub.name : key) + "</span>" +
        '<div class="progress"><i style="width:' + pct + '%;background:' + App.subjectColor(key) + '"></i></div>' +
        '<span class="bar-val">' + x.correct + " / " + x.total + "</span></div>";
    }).join("");
    const wrongIds = s.ids.filter(function (id) {
      const q = App.qmap.get(id);
      return q && s.answers[id] && s.answers[id] !== q.answer;
    });
    const blank = s.ids.filter(function (id) { return !s.answers[id]; }).length;

    return (
      '<div class="page">' +
      '<div class="page-head"><div><div class="eyebrow">' + App.icon("check", 14) + " 已交卷" +
      (r.auto ? " · 到时自动交卷" : "") + "</div><h1>" + (s.year ? s.year + " 年真题模考" : "模考结果") + "</h1>" +
      "<p>" + App.fmtDate(r.at) + " · 用时 " + App.fmtDuration(r.used) + "</p></div>" +
      '<button class="btn" data-action="go-home">返回首页</button></div>' +

      '<div class="card card-pad" style="max-width:820px">' +
      '<div class="exam-result-score"><strong>' + r.score + "</strong><span>/ " + App.examMaxScore(r) + " 分</span></div>" +
      '<div class="muted mt-8" style="font-size:12.5px">答对 ' + r.correct + " / " + r.total +
      " 题 · 正确率 " + Math.round((r.correct / r.total) * 100) + "%" + (blank ? " · 未答 " + blank + " 题" : "") + "</div>" +
      '<div class="progress mt-16"><i style="width:' + Math.round((r.correct / r.total) * 100) + '%"></i></div>' +
      '<div class="mt-20">' + subRows + "</div>" +
      '<div class="flex gap-8 mt-20" style="flex-wrap:wrap">' +
      (wrongIds.length ? '<button class="btn btn-primary" data-action="exam-wrong">查看本次错题（' + wrongIds.length + "）</button>" : "") +
      '<button class="btn" data-action="exam-again">再考一次</button>' +
      '<button class="btn" data-action="open-wrong">打开错题本</button>' +
      "</div></div></div>"
    );
  }

  App.views.exam = function () {
    const s = App.session;
    if (!s || !s.exam) return setup();
    if (s.finished) return result(s);
    return inProgress(s);
  };
})();
