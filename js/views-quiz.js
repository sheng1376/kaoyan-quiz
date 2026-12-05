(function () {
  "use strict";
  const App = window.App;
  App.views = App.views || {};

  const CHOICES = ["A", "B", "C", "D"];
  const REASONS = ["概念不清", "计算失误", "审题错误", "遗忘", "技巧不足"];

  App.views.answerButtons = function (q, selected, submitted) {
    const hasOptions = q.options && typeof q.options === "object";
    const selSet = {};
    if (selected) String(selected).split("").forEach(function (c) { if (c) selSet[c] = 1; });
    const ansSet = {};
    if (q.answer) String(q.answer).split("").forEach(function (c) { if (c) ansSet[c] = 1; });
    return '<div class="answer-grid' + (hasOptions ? " is-text" : "") + '">' + CHOICES.map(function (c) {
      let cls = "answer-btn";
      if (submitted) {
        if (ansSet[c]) cls += " correct";
        else if (selSet[c]) cls += " wrong";
      } else if (selSet[c]) {
        cls += " selected";
      }
      const label = (hasOptions && q.options[c]) ? App.esc(q.options[c]) : "选项";
      return '<button class="' + cls + '" data-action="answer" data-choice="' + c + '"' +
        (submitted ? " disabled" : "") + "><strong>" + c + "</strong><small>" + label + "</small></button>";
    }).join("") + "</div>";
  };

  function typeName(q) {
    if (q.type === "multi") return "多选题";
    if (q.type === "single") return "单选题";
    return "";
  }

  function sourceLabel(q) {
    const qid = String(q.id || "");
    if (qid.indexOf("pol-x8-") === 0) return (q.source || q.secName || "肖八").replace("肖八冲刺卷", "肖八");
    if (qid.indexOf("pol-sz-") === 0) return (q.year || "") + " 时政第 " + q.index + " 题";
    if (qid.indexOf("pol-zhenti-") === 0) return (q.year || "") + " 真题第 " + q.index + " 题";
    return q.sec + " " + q.secName;
  }

  function metaChips(q, extra) {
    const sub = App.subjectMap.get(q.subject);
    const tn = typeName(q);
    let html = '<div class="q-meta">';
    if (tn) {
      html += '<span class="chip ' + (q.type === "multi" ? "warning" : "success") + '">' + tn + "</span>";
    }
    html += '<span class="chip brand">' + App.esc(sub ? sub.name : q.subject) + "</span>";
    if (q.topic) {
      html += '<span class="chip" title="' + App.esc(q.topic) + '">考点：' + App.esc(q.topic) + "</span>";
      html += '<span class="chip">' + App.esc(sourceLabel(q)) + "</span>";
    } else {
      html += '<span class="chip">' + App.esc(q.sec) + " " + App.esc(q.secName) + "</span>";
      html += '<span class="chip">' + q.year + " 年</span>";
    }
    html += '<span class="chip">' + App.stars(App.difficultyOf(q)) + "</span>";
    if (extra) html += extra;
    return html + "</div>";
  }

  App.views.metaChips = metaChips;
  App.views.typeName = typeName;

  App.views.questionImage = function (q) {
    if (!q.image) return "";
    return (
      '<div class="q-image-wrap"><img src="' + App.esc(q.image) + '" alt="' + App.esc(q.secName) +
      ' 第 ' + q.index + ' 题" loading="eager" data-action="zoom-image">' +
      '<div class="q-image-tools"><button class="icon-btn" data-action="zoom-image" aria-label="放大题目">' +
      App.icon("zoom", 17) + "</button></div></div>"
    );
  };

  function explainBlock(q) {
    if (!q.explain) return "";
    return (
      '<details class="explain" open><summary>解析</summary>' +
      '<div class="explain-body">' + App.esc(q.explain) + "</div></details>"
    );
  }

  App.views.feedback = function (q, s) {
    const att = App.attemptOf(q.id) || {};
    const selected = s.answers[q.id];
    const ok = selected === q.answer;
    if (ok) {
      const next = att.wrong > 0
        ? "这题你之前错过，连续答对 " + Math.min(2, att.streak || 1) + " / 2 次" + (att.mastered ? "，已归档为掌握。" : "，再对一次自动归档。")
        : "保持这个节奏。";
      return (
        '<div class="feedback ok"><div class="feedback-head">' + App.icon("check", 18) +
        " 回答正确</div><p>正确答案：" + q.answer + "。" + App.esc(next) + "</p>" +
        explainBlock(q) + "</div>"
      );
    }
    const hide = !ok && att.wrong > 0 && App.state.settings.hideWrongAnswer &&
      !(App.ui.revealAnswers || {})[q.id];
    if (hide) {
      return (
        '<div class="feedback bad"><div class="feedback-head">' + App.icon("x", 18) +
        " 回答错误</div><p>正确答案已隐藏，先自己再想一遍。这道题已加入错题本，并安排 1 天后复习。</p>" +
        '<button class="btn btn-sm mt-12" data-action="reveal-answer" data-id="' + q.id + '">显示正确答案</button></div>'
      );
    }
    return (
      '<div class="feedback bad"><div class="feedback-head">' + App.icon("x", 18) +
      " 回答错误</div><p>正确答案是 <strong>" + q.answer + "</strong>。这题已自动加入错题本，并安排 1 天后复习。</p>" +
      '<div class="reason-row"><span class="muted" style="font-size:11.5px;align-self:center">错因：</span>' +
      REASONS.map(function (r) {
        return '<button class="reason-chip ' + (att.errorReason === r ? "active" : "") +
          '" data-action="reason" data-reason="' + r + '">' + r + "</button>";
      }).join("") + "</div>" + explainBlock(q) + "</div>"
    );
  };

  function sidePanel(q, s) {
    const att = App.attemptOf(q.id) || App.ensureAttempt(q.id);
    const sub = App.subjectMap.get(q.subject);
    const submitted = !!s.submitted[q.id];
    const cards = s.ids.slice(0, 60).map(function (id, i) {
      const qq = App.qmap.get(id);
      if (!qq) return "";
      let cls = "ac-btn";
      if (s.answers[id]) cls += " answered";
      if ((App.state.attempts[id] || {}).flagged) cls += " flagged";
      if (submitted && s.answers[id]) cls += s.answers[id] === qq.answer ? " correct" : " wrong";
      if (i === s.idx) cls += " current";
      return '<button class="' + cls + '" data-action="jump" data-idx="' + i + '">' + (i + 1) + "</button>";
    }).join("");
    return (
      '<aside class="quiz-side">' +
      '<div class="card side-card"><h4>题目信息</h4>' +
      '<div class="meta-row"><span>考点</span><strong>' + App.esc(q.secName) + "</strong></div>" +
      '<div class="meta-row"><span>年份</span><strong>' + q.year + "</strong></div>" +
      '<div class="meta-row"><span>难度</span><strong>' + App.stars(App.difficultyOf(q)) +
      ' <button class="btn btn-sm btn-ghost" data-action="adjust-difficulty" style="padding:0 6px;min-height:24px">调整</button></strong></div>' +
      '<div class="meta-row"><span>我的记录</span><strong>' + (att.seen ? att.correct + " / " + att.seen + " 次正确" : "还没做过") + "</strong></div>" +
      '<div class="meta-row"><span>状态</span><strong>' +
      (att.mastered ? '<span class="chip success">已掌握</span>' :
        att.wrong > 0 ? '<span class="chip danger">错题</span>' :
          att.seen ? '<span class="chip">做过</span>' : '<span class="chip">新题</span>') + "</strong></div>" +
      "</div>" +
      '<div class="card side-card"><h4>答题卡 · ' + s.ids.length + ' 题</h4>' +
      '<div class="answer-card">' + cards + (s.ids.length > 60 ? '<span class="muted" style="font-size:11px">前 60 题</span>' : "") + "</div></div>" +
      '<div class="card side-card"><h4>我的笔记</h4>' +
      '<textarea class="note-input" data-note="' + q.id + '" placeholder="记下易错点、公式或思路…">' +
      App.esc(att.note || "") + "</textarea>" +
      '<div class="side-actions mt-12">' +
      '<button class="btn btn-sm ' + (att.bookmark ? "active" : "") + '" data-action="bookmark">' +
      App.icon("bookmark", 15) + (att.bookmark ? " 已收藏" : " 收藏") + "</button>" +
      '<button class="btn btn-sm" data-action="exit-session">退出</button>' +
      "</div></div></aside>"
    );
  }

  function completion() {
    const s = App.session;
    const answered = Object.keys(s.submitted).length;
    let correct = 0;
    s.ids.forEach(function (id) {
      const q = App.qmap.get(id);
      if (q && s.submitted[id] && s.answers[id] === q.answer) correct += 1;
    });
    const acc = answered ? Math.round((correct / answered) * 100) : 0;
    const used = Math.round((Date.now() - s.startAt) / 1000);
    return (
      '<div class="page"><div class="page-head"><div><div class="eyebrow">' + App.icon("check", 14) +
      " 完成</div><h1>这一组刷完了</h1><p>" + App.esc(s.title) + "</p></div></div>" +
      '<div class="card card-pad" style="max-width:720px">' +
      '<div class="exam-result-score"><strong>' + acc + '%</strong><span>正确率</span></div>' +
      '<div class="stat-grid mt-20" style="grid-template-columns:repeat(3,minmax(0,1fr))">' +
      '<div class="stat-box"><small>作答</small><strong>' + answered + "</strong><em>/ " + s.ids.length + " 题</em></div>" +
      '<div class="stat-box"><small>答对</small><strong>' + correct + "</strong><em>题</em></div>" +
      '<div class="stat-box"><small>用时</small><strong>' + App.fmtDuration(used) + "</strong><em>分:秒</em></div>" +
      "</div>" +
      '<div class="flex gap-8 mt-20" style="flex-wrap:wrap">' +
      '<button class="btn btn-primary" data-action="repeat-session">' + App.icon("refresh") + " 再来一组</button>" +
      '<button class="btn" data-action="open-wrong">查看错题本</button>' +
      '<button class="btn" data-action="go-home">返回首页</button>' +
      "</div></div></div>"
    );
  }

  App.views.quiz = function () {
    const s = App.session;
    if (!s) {
      return '<div class="page">' + App.empty("还没有开始练习", "从题库选一个考点，或直接随机 20 题。",
        '<button class="btn btn-primary" data-action="quick-start">随机 20 题</button>') + "</div>";
    }
    if (s.exam) return App.views.exam();
    if (s.finished) return completion();

    const q = App.currentQ();
    if (!q) return completion();
    const submitted = !!s.submitted[q.id];
    const selected = s.answers[q.id];
    const att = App.attemptOf(q.id);
    const used = Math.round((Date.now() - s.startAt) / 1000);
    const pct = Math.round(((s.idx + 1) / s.ids.length) * 100);
    const last = s.idx === s.ids.length - 1;
    const canSubmit = !!selected && !submitted;

    return (
      '<div class="page">' +
      '<div class="quiz-top">' +
      '<button class="icon-btn" data-action="exit-session" aria-label="退出练习">' + App.icon("left") + "</button>" +
      '<div class="grow"><strong style="font-size:13px">' + App.esc(s.title) + "</strong>" +
      '<div class="q-progress"><div class="progress"><i style="width:' + pct + '%"></i></div></div></div>' +
      '<span class="chip">' + (s.idx + 1) + " / " + s.ids.length + "</span>" +
      '<span class="timer" data-session-timer>' + App.icon("clock", 15) + App.fmtDuration(used) + "</span>" +
      '<button class="icon-btn ' + (att && att.flagged ? "active" : "") + '" data-action="toggle-flag" aria-label="标记待定">' + App.icon("flag", 17) + "</button>" +
      '<button class="icon-btn" data-action="scratch" aria-label="打开草稿纸">' + App.icon("note", 17) + "</button>" +
      "</div>" +

      '<div class="quiz-layout">' +
      '<div class="quiz-main"><div class="card q-card">' +
      metaChips(q) +
      (q.text ? '<div class="q-stem">' + App.esc(q.text) + "</div>" : "") +
      App.views.questionImage(q) +
      App.views.answerButtons(q, selected, submitted) +
      '<div class="answer-hint">' + (submitted ? "已判分" : (q.type === "multi" ? "点选多个选项，再点提交答案" : "先在心里作答，再点 A-D")) + "</div>" +
      '<div class="flex gap-8 mt-16" style="align-items:center;flex-wrap:wrap">' +
      (submitted
        ? '<button class="btn btn-primary btn-lg" data-action="next">' +
          (last ? "完成练习" : "下一题") + " " + App.icon("right", 16) + "</button>"
        : '<button class="btn btn-primary btn-lg" data-action="submit" ' + (canSubmit ? "" : "disabled") + ">" +
          App.icon("check", 17) + " 提交答案</button>") +
      '<button class="btn btn-lg" data-action="prev" ' + (s.idx === 0 ? "disabled" : "") + ">" +
      App.icon("left", 16) + " 上一题</button>" +
      '<span class="spacer"></span>' +
      '<span class="muted" style="font-size:11.5px">键盘 A-D / 1-4 作答，Enter 提交</span>' +
      "</div>" +
      (submitted ? App.views.feedback(q, s) : "") +
      (submitted && att && att.wrong > 0 && !att.mastered
        ? '<div class="mt-12"><button class="btn btn-sm" data-action="mark-mastered">这题我已经掌握，移出错题本</button></div>' : "") +
      "</div></div>" +
      sidePanel(q, s) +
      "</div></div>"
    );
  };

  App.openDifficulty = function (q) {
    const current = App.difficultyOf(q);
    App.modal({
      title: "调整这道题的难度",
      body: "当前为 " + current + " 星。你的调整只影响自己的练习筛选。",
      html: '<div class="exam-option mt-16">' + [1, 2, 3, 4, 5].map(function (n) {
        return '<button class="radio-card ' + (n === current ? "active" : "") + '" data-modal-action="' + (n - 1) + '">' +
          "★".repeat(n) + "</button>";
      }).join("") + "</div>",
      actions: [1, 2, 3, 4, 5].map(function (n) {
        return {
          label: "设为 " + n + " 星",
          cls: n === current ? "btn-primary" : "",
          onClick: function () { App.setDifficulty(q.id, n); App.render(); }
        };
      }).concat([{ label: "取消", cls: "btn-ghost" }])
    });
  };
})();
