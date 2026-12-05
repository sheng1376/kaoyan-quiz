(function () {
  "use strict";
  const App = window.App;

  App.views = App.views || {};

  function subjectCards() {
    return App.subjects.map(function (s) {
      const st = App.subjectStats(s.key);
      return (
        '<button class="subject-card sub-' + s.key + '" data-action="open-subject" data-subject="' + s.key + '">' +
        '<span class="sc-top"><i class="subject-dot"></i><h3>' + App.esc(s.name) + "</h3>" +
        '<span class="sc-count">' + st.total + " 题</span></span>" +
        '<div class="sc-num">' + st.progress + '%</div>' +
        '<div class="sc-label">已做 ' + st.attempted + " / " + st.total + " 题</div>" +
        '<div class="progress"><i style="width:' + st.progress + '%"></i></div>' +
        '<div class="sc-foot"><span>正确率 ' + (st.seen ? st.accuracy + "%" : "—") + "</span>" +
        "<span>" + (st.progress >= 100 ? "已过一遍" : "继续推进") + "</span></div></button>"
      );
    }).join("");
  }

  function wrongTopics() {
    const stats = {};
    Object.keys(App.state.attempts).forEach(function (qid) {
      const q = App.qmap.get(qid);
      const a = App.state.attempts[qid];
      if (!q || !a || !a.wrong) return;
      if (!stats[q.sec]) stats[q.sec] = { name: q.secName, wrong: 0, subject: q.subject };
      stats[q.sec].wrong += a.wrong;
    });
    const rows = Object.keys(stats).map(function (k) {
      return Object.assign({ id: k }, stats[k]);
    }).sort(function (a, b) { return b.wrong - a.wrong; }).slice(0, 5);
    if (!rows.length) {
      return '<div class="empty" style="padding:28px 12px"><p>还没有错题，先做几道试试。</p></div>';
    }
    return rows.map(function (r) {
      return (
        '<div class="bar-row"><span class="bar-label" title="' + App.esc(r.name) + '">' +
        App.esc(r.name) + "</span>" +
        '<div class="progress"><i style="width:' + Math.min(100, r.wrong * 12) + "%;background:" +
        App.subjectColor(r.subject) + '"></i></div>' +
        '<span class="bar-val">' + r.wrong + " 次</span></div>"
      );
    }).join("");
  }

  function activity() {
    const days = App.dailySeries(14);
    const max = Math.max.apply(null, days.map(function (d) { return d.seen; }).concat([1]));
    return (
      '<div class="day-bars">' + days.map(function (d) {
        const h = Math.max(3, Math.round((d.seen / max) * 100));
        return '<div class="day-col" title="' + d.key + " · " + d.seen + ' 题">' +
          '<i style="height:' + h + '%"></i><small>' + d.label + "</small></div>";
      }).join("") + "</div>"
    );
  }

  App.views.home = function () {
    const o = App.overall();
    const due = App.dueList().length;
    const streak = App.streak();
    const today = App.todaySeen();
    const goal = App.state.settings.dailyGoal || 20;
    const goalPct = App.clamp(Math.round((today / goal) * 100), 0, 100);
    const hasSession = !!App.session && !App.session.finished;
    const days = App.daysToExam();
    const examDate = App.state.settings.examDate;
    const countdown = days === null
      ? ""
      : '<div class="exam-countdown">' + App.icon("clock", 14) +
        "<span>距 " + App.esc(examDate) + " 考试</span><strong>" + (days >= 0 ? days : 0) + "</strong><span>天</span></div>";

    return (
      '<div class="page">' +
      '<div class="page-head"><div><div class="eyebrow">' + App.icon("spark", 14) + " 本地离线 · " +
      (App.bankMode === "politics" ? "考研政治" : "408 选择题") + "</div>" +
      "<h1>今天，先刷几题</h1><p>" + App.questions.length +
      (App.bankMode === "politics" ? " 道政治题，按科目与年份整理" : " 道真题，按考点整理") +
      "；错题、难度、复习都在本机完成。</p></div>" +
      '<div class="flex gap-8"><button class="btn" data-action="open-search">' + App.icon("search") +
      " 搜题</button>" +
      (hasSession ? '<button class="btn btn-primary" data-action="resume">继续上次</button>' : "") +
      "</div></div>" +

      '<section class="hero"><div class="hero-copy">' +
      '<div class="eyebrow">' + (due ? "今日有 " + due + " 道待复习" : "今日复习已清空") + "</div>" +
      "<h2>" + (today ? "已练 " + today + " 题，继续保持" : "从一道真题开始") + "</h2>" +
      "<p>今日目标 " + goal + " 题 · 连续打卡 " + streak + " 天 · 总正确率 " + (o.seen ? o.accuracy + "%" : "—") + "</p>" +
      '<div class="goal-wrap"><div class="goal-bar"><i style="width:' + goalPct + '%"></i></div>' +
      '<span class="goal-text">' + today + " / " + goal + "</span></div>" + countdown + "</div>" +
      '<div class="hero-actions">' +
      (due
        ? '<button class="btn btn-primary btn-lg" data-action="start-review">' + App.icon("review") + " 开始复习</button>"
        : '<button class="btn btn-primary btn-lg" data-action="quick-start">' + App.icon("play") + " 随机 20 题</button>") +
      '<button class="btn btn-lg" data-action="quick-start">' + App.icon("target") + " 随机练习</button>" +
      "</div></section>" +

      '<div class="kpi-grid">' +
      '<div class="kpi"><small>累计做题</small><strong>' + o.seen + "</strong><span>覆盖 " + o.attempted + " / " + o.total + " 题</span></div>" +
      '<div class="kpi"><small>总正确率</small><strong>' + (o.seen ? o.accuracy + "%" : "—") + "</strong><span>" + o.correct + " 次答对</span></div>" +
      '<div class="kpi"><small>待攻克错题</small><strong>' + o.wrong + "</strong><span>连续两次答对自动归档</span></div>" +
      '<div class="kpi"><small>连续打卡</small><strong>' + streak + "</strong><span>天</span></div>" +
      "</div>" +

      '<div class="grid grid-4 mt-16">' + subjectCards() + "</div>" +

      '<div class="quick-row">' +
      '<button class="quick-card" data-action="start-wrong"><span class="quick-ico warn">' + App.icon("wrong", 20) +
      "</span><span><strong>错题重练</strong><small>" + o.wrong + " 道待攻克</small></span></button>" +
      '<button class="quick-card" data-action="start-review"><span class="quick-ico success">' + App.icon("review", 20) +
      "</span><span><strong>间隔复习</strong><small>" + (due ? due + " 道今天到期" : "今天没有到期题") + "</small></span></button>" +
      '<button class="quick-card" data-action="open-exam"><span class="quick-ico">' + App.icon("exam", 20) +
      "</span><span><strong>模拟考试</strong><small>40 题 · 80 分 · 计时</small></span></button>" +
      '<button class="quick-card" data-action="smart-start"><span class="quick-ico brand">' + App.icon("target", 20) +
      "</span><span><strong>智能组卷</strong><small>弱项优先 · 20 题</small></span></button>" +
      "</div>" +

      '<div class="grid grid-2 mt-20">' +
      '<div class="card card-pad"><div class="card-head"><h3>错题最多的考点</h3><small>Top 5</small></div>' +
      wrongTopics() + "</div>" +
      '<div class="card card-pad"><div class="card-head"><h3>最近 14 天</h3><small>每日做题量</small></div>' +
      activity() + "</div></div>" +
      "</div>"
    );
  };
})();
