(function () {
  "use strict";

  const App = window.App;
  const STATE_KEY = "quiz408_state_v1";
  const SESSION_KEY = "quiz408_session_v1";
  const DAY = 24 * 60 * 60 * 1000;

  App.banks = {
    cs408: window.BANK || { subjects: [], questions: [] },
    politics: window.BANK_POLITICS || { subjects: [], questions: [] }
  };
  App.bankMode = "cs408";

  App.storageOK = (function () {
    try {
      const key = "__quiz408_test__";
      localStorage.setItem(key, "1");
      localStorage.removeItem(key);
      return true;
    } catch (e) {
      return false;
    }
  })();

  App.loadBank = function (mode) {
    mode = App.banks[mode] ? mode : "cs408";
    App.bankMode = mode;
    const BANK = App.banks[mode];
    App.BANK = BANK;
    App.questions = BANK.questions || [];
    App.subjects = BANK.subjects || [];
    App.qmap = new Map(App.questions.map(function (q) { return [q.id, q]; }));
    App.subjectMap = new Map(App.subjects.map(function (s) { return [s.key, s]; }));
  };
  App.loadBank("cs408");

  App.switchMode = function (mode) {
    if (!App.banks[mode] || mode === App.bankMode) return;
    App.state.settings.mode = mode;
    App.saveState();
    App.loadBank(mode);
    App.session = null;
    App.saveSession();
    if (App.ui) {
      App.ui.revealAnswers = {};
      App.ui.bankSubject = App.subjects[0] ? App.subjects[0].key : "";
      App.ui.bankYear = "all";
      App.ui.bankStatus = "all";
      App.ui.wrongSubject = "all";
    }
    App.toast("已切换到" + (mode === "politics" ? "考研政治" : "408 计算机"));
    if (typeof App.go === "function") App.go("home");
    else location.hash = "#/home";
  };

  function blankState() {
    return {
      version: 1,
      createdAt: Date.now(),
      attempts: {},
      reviews: {},
      daily: {},
      exams: [],
      scratch: {},
      scratchMeta: {},
      settings: {
        dark: false,
        mode: "cs408",
        dailyGoal: 20,
        lastBackup: 0,
        ai: {
          preset: "deepseek",
          baseUrl: "https://api.deepseek.com/v1",
          model: "deepseek-chat",
          key: ""
        },
        scratch: { penSize: 2.4, eraseSize: 16, paper: "blank" },
        sync: { url: "", token: "408", lastAt: 0 },
        cloud: { token: "", gistId: "", auto: false, lastAt: 0 },
        examDate: "2026-12-26",
        hideWrongAnswer: true
      }
    };
  }

  App.state = (function () {
    try {
      const raw = localStorage.getItem(STATE_KEY);
      if (!raw) return blankState();
      const data = JSON.parse(raw);
      const base = blankState();
      const settings = data.settings || {};
      let daily = data.daily || {};
      // 兼容旧版扁平 daily：迁移为按模式分组
      if (Object.keys(daily).some(function (k) { return /^\d{4}-\d{2}-\d{2}$/.test(k); })) {
        daily = { cs408: daily, politics: {} };
      }
      daily = { cs408: daily.cs408 || {}, politics: daily.politics || {} };
      return Object.assign(base, data, {
        settings: Object.assign(base.settings, settings, {
          ai: Object.assign({}, base.settings.ai, settings.ai || {}),
          scratch: Object.assign({}, base.settings.scratch, settings.scratch || {}),
          sync: Object.assign({}, base.settings.sync, settings.sync || {}),
          cloud: Object.assign({}, base.settings.cloud, settings.cloud || {})
        }),
        scratchMeta: data.scratchMeta || {},
        attempts: data.attempts || {},
        reviews: data.reviews || {},
        daily: daily,
        exams: data.exams || [],
        scratch: data.scratch || {}
      });
    } catch (e) {
      return blankState();
    }
  })();
  // 按本机保存的模式加载对应题库（此时 App.session 尚未恢复，会用正确的 qmap 过滤）
  App.loadBank(App.state.settings.mode || "cs408");

  App.saveState = function () {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(App.state));
      return true;
    } catch (e) {
      App.toast("本地存储不可用或空间不足，请及时导出备份");
      return false;
    }
  };

  // 每日数据按当前模式（408 / 政治）独立保存
  App.dailyMap = function () {
    if (!App.state.daily) App.state.daily = { cs408: {}, politics: {} };
    if (!App.state.daily[App.bankMode]) App.state.daily[App.bankMode] = {};
    return App.state.daily[App.bankMode];
  };
  App.dailyRow = function (key, create) {
    const map = App.dailyMap();
    if (create && !map[key]) map[key] = { seen: 0, correct: 0 };
    return map[key];
  };
  App.examList = function () {
    return (App.state.exams || []).filter(function (e) {
      return (e.mode || "cs408") === App.bankMode;
    });
  };

  App.ensureAttempt = function (qid) {
    let att = App.state.attempts[qid];
    if (!att) {
      att = {
        seen: 0, correct: 0, wrong: 0, streak: 0, mastered: false,
        lastAt: 0, lastChoice: "", note: "", bookmark: false, flagged: false,
        errorReason: "", difficultyOverride: 0, history: []
      };
      App.state.attempts[qid] = att;
    }
    if (!Array.isArray(att.history)) att.history = [];
    return att;
  };

  App.attemptOf = function (qid) {
    return App.state.attempts[qid] || null;
  };

  App.recordAnswer = function (q, choice, opts) {
    opts = opts || {};
    const att = App.ensureAttempt(q.id);
    const ok = choice === q.answer;
    att.seen += 1;
    att.correct += ok ? 1 : 0;
    att.wrong += ok ? 0 : 1;
    att.lastAt = Date.now();
    att.lastChoice = choice;
    att.streak = ok ? att.streak + 1 : 0;
    att.history.push({
      t: att.lastAt,
      c: choice,
      ok: ok,
      d: Math.round(opts.duration || 0)
    });
    if (att.history.length > 30) att.history.splice(0, att.history.length - 30);

    const day = App.dayKey(att.lastAt);
    const d = App.dailyRow(day, true);
    d.seen += 1;
    d.correct += ok ? 1 : 0;

    if (!ok) {
      att.mastered = false;
      App.scheduleWrong(q.id);
    } else {
      if (opts.mode === "review") App.advanceReview(q.id);
      if (att.wrong > 0 && att.streak >= 2) att.mastered = true;
    }
    App.saveState();
    return { ok: ok, att: att };
  };

  App.scheduleWrong = function (qid) {
    const old = App.state.reviews[qid] || {};
    App.state.reviews[qid] = {
      due: Date.now() + DAY,
      interval: 1,
      ease: old.ease || 2.3,
      reps: 0,
      lapses: (old.lapses || 0) + 1
    };
  };

  App.advanceReview = function (qid) {
    const r = App.state.reviews[qid] || { interval: 1, ease: 2.3, reps: 0, lapses: 0 };
    r.reps = (r.reps || 0) + 1;
    r.interval = r.reps <= 1 ? 1 : Math.max(1, Math.round((r.interval || 1) * (r.ease || 2.3)));
    r.due = Date.now() + r.interval * DAY;
    App.state.reviews[qid] = r;
    const att = App.ensureAttempt(qid);
    if (r.reps >= 2) att.mastered = true;
  };

  App.markMastered = function (qid, value) {
    const att = App.ensureAttempt(qid);
    att.mastered = !!value;
    if (value) att.streak = Math.max(2, att.streak);
    App.saveState();
  };

  App.setErrorReason = function (qid, reason) {
    const att = App.ensureAttempt(qid);
    att.errorReason = reason;
    App.saveState();
  };

  App.setNote = function (qid, note) {
    const att = App.ensureAttempt(qid);
    att.note = note;
    App.saveState();
  };

  App.getScratch = function (qid) {
    const list = App.state.scratch[qid];
    return Array.isArray(list) ? list.slice() : [];
  };

  App.saveScratch = function (qid, strokes) {
    if (strokes && strokes.length) App.state.scratch[qid] = strokes;
    else delete App.state.scratch[qid];
    App.state.scratchMeta = App.state.scratchMeta || {};
    App.state.scratchMeta[qid] = Date.now();
    return App.saveState();
  };

  App.scratchPrefs = function () {
    return App.state.settings.scratch;
  };

  App.saveScratchPrefs = function (patch) {
    Object.assign(App.state.settings.scratch, patch);
    App.saveState();
  };

  App.aiConfig = function () {
    return App.state.settings.ai;
  };

  App.saveAIConfig = function (patch) {
    Object.assign(App.state.settings.ai, patch);
    App.saveState();
  };

  App.aiReady = function () {
    const cfg = App.aiConfig();
    return !!(cfg && cfg.key && cfg.baseUrl && cfg.model);
  };

  App.aiChat = function (messages) {
    const cfg = App.aiConfig();
    if (!App.aiReady()) return Promise.reject(new Error("请先在设置里填写 AI 接口和 API Key"));
    if (typeof fetch !== "function") return Promise.reject(new Error("当前浏览器不支持网络请求"));
    const url = String(cfg.baseUrl).replace(/\/+$/, "") + "/chat/completions";
    return fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + cfg.key
      },
      body: JSON.stringify({
        model: cfg.model,
        messages: messages,
        temperature: 0.3,
        stream: false
      })
    }).then(function (res) {
      return res.text().then(function (body) {
        if (!res.ok) {
          throw new Error("接口返回 " + res.status + (body ? "：" + body.slice(0, 180) : ""));
        }
        let data;
        try { data = JSON.parse(body); } catch (e) { throw new Error("接口返回的不是 JSON"); }
        const msg = data && data.choices && data.choices[0] && data.choices[0].message;
        const content = msg && msg.content;
        if (!content) throw new Error("接口没有返回内容");
        return String(content).trim();
      });
    });
  };

  App.toggleBookmark = function (qid) {
    const att = App.ensureAttempt(qid);
    att.bookmark = !att.bookmark;
    App.saveState();
    return att.bookmark;
  };

  App.setDifficulty = function (qid, value) {
    const att = App.ensureAttempt(qid);
    att.difficultyOverride = value;
    App.saveState();
  };

  App.difficultyOf = function (q) {
    const att = App.state.attempts[q.id];
    return att && att.difficultyOverride ? att.difficultyOverride : q.difficulty;
  };

  App.overall = function () {
    let seen = 0, correct = 0, attempted = 0, wrong = 0, mastered = 0;
    Object.keys(App.state.attempts).forEach(function (qid) {
      if (!App.qmap.has(qid)) return;
      const a = App.state.attempts[qid];
      if (!a || !a.seen) return;
      attempted += 1;
      seen += a.seen;
      correct += a.correct;
      if (a.wrong > 0 && !a.mastered) wrong += 1;
      if (a.mastered) mastered += 1;
    });
    return {
      seen: seen,
      correct: correct,
      accuracy: seen ? Math.round((correct / seen) * 100) : 0,
      attempted: attempted,
      total: App.questions.length,
      wrong: wrong,
      mastered: mastered
    };
  };

  App.subjectStats = function (key) {
    let seen = 0, correct = 0, attempted = 0, total = 0;
    App.questions.forEach(function (q) {
      if (q.subject !== key) return;
      total += 1;
      const a = App.state.attempts[q.id];
      if (a && a.seen) {
        attempted += 1;
        seen += a.seen;
        correct += a.correct;
      }
    });
    return {
      total: total,
      attempted: attempted,
      seen: seen,
      correct: correct,
      accuracy: seen ? Math.round((correct / seen) * 100) : 0,
      progress: total ? Math.round((attempted / total) * 100) : 0
    };
  };

  App.sectionStats = function () {
    const map = {};
    function keyOf(q) { return q.subject + "|" + q.sec; }
    Object.keys(App.state.attempts).forEach(function (qid) {
      const q = App.qmap.get(qid);
      const a = App.state.attempts[qid];
      if (!q || !a || !a.seen) return;
      const k = keyOf(q);
      if (!map[k]) map[k] = { seen: 0, correct: 0, attempted: 0, total: 0 };
      map[k].seen += a.seen;
      map[k].correct += a.correct;
      map[k].attempted += 1;
    });
    App.questions.forEach(function (q) {
      const k = keyOf(q);
      if (!map[k]) map[k] = { seen: 0, correct: 0, attempted: 0, total: 0 };
      map[k].total += 1;
    });
    Object.keys(map).forEach(function (k) {
      const s = map[k];
      s.accuracy = s.seen ? Math.round((s.correct / s.seen) * 100) : 0;
      s.progress = s.total ? Math.round((s.attempted / s.total) * 100) : 0;
    });
    return map;
  };

  App.dueList = function () {
    const now = Date.now();
    return Object.keys(App.state.reviews)
      .map(function (qid) { return { qid: qid, review: App.state.reviews[qid], q: App.qmap.get(qid) }; })
      .filter(function (x) {
        return x.q && x.review && x.review.due <= now && !(App.state.attempts[x.qid] || {}).mastered;
      })
      .sort(function (a, b) { return a.review.due - b.review.due; });
  };

  App.wrongList = function (mastered) {
    return App.questions.filter(function (q) {
      const a = App.state.attempts[q.id];
      return a && a.wrong > 0 && !!a.mastered === !!mastered;
    }).sort(function (a, b) {
      const aa = App.state.attempts[a.id] || {};
      const bb = App.state.attempts[b.id] || {};
      return (bb.lastAt || 0) - (aa.lastAt || 0);
    });
  };

  App.bookmarkList = function () {
    return App.questions.filter(function (q) {
      const a = App.state.attempts[q.id];
      return a && a.bookmark;
    }).sort(function (a, b) {
      const aa = App.state.attempts[a.id] || {};
      const bb = App.state.attempts[b.id] || {};
      return (bb.lastAt || 0) - (aa.lastAt || 0);
    });
  };

  App.flaggedList = function () {
    return App.questions.filter(function (q) {
      const a = App.state.attempts[q.id];
      return a && a.flagged;
    }).sort(function (a, b) {
      const aa = App.state.attempts[a.id] || {};
      const bb = App.state.attempts[b.id] || {};
      return (bb.lastAt || 0) - (aa.lastAt || 0);
    });
  };

  App.toggleFlag = function (qid) {
    const att = App.ensureAttempt(qid);
    att.flagged = !att.flagged;
    App.saveState();
    return att.flagged;
  };

  App.daysToExam = function () {
    const raw = App.state.settings.examDate;
    if (!raw) return null;
    const target = new Date(raw + "T00:00:00");
    if (isNaN(target.getTime())) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.ceil((target.getTime() - today.getTime()) / DAY);
  };

  App.examYears = function () {
    const map = {};
    App.questions.forEach(function (q) {
      if (String(q.id).indexOf("pol-x8-") === 0) return;
      const y = String(q.year || "");
      if (!/^20\d{2}$/.test(y)) return;
      map[y] = (map[y] || 0) + 1;
    });
    return Object.keys(map).sort(function (a, b) { return Number(b) - Number(a); }).map(function (y) {
      return { year: y, count: map[y] };
    });
  };

  App.startYearExam = function (year, minutes) {
    const subOrder = {};
    App.subjects.forEach(function (s, i) { subOrder[s.key] = i; });
    const ids = App.questions.filter(function (q) { return String(q.year) === String(year); })
      .sort(function (a, b) {
        const sa = subOrder[a.subject] !== undefined ? subOrder[a.subject] : 9;
        const sb = subOrder[b.subject] !== undefined ? subOrder[b.subject] : 9;
        if (sa !== sb) return sa - sb;
        if (a.sec !== b.sec) return parseFloat(a.sec) - parseFloat(b.sec);
        return a.index - b.index;
      })
      .map(function (q) { return q.id; });
    if (!ids.length) { App.toast("这一年没有题目"); return false; }
    const now = Date.now();
    const mins = minutes || 45;
    return App.startSession(ids, "exam", year + " 年真题模考", {
      exam: true,
      mode: App.bankMode,
      year: Number(year),
      duration: mins * 60,
      deadline: now + mins * 60 * 1000,
      result: null,
      recorded: false
    });
  };

  App.recommendQuestions = function (n) {
    n = n || 20;
    const now = Date.now();
    const stats = App.sectionStats();
    const pool = App.questions.map(function (q) {
      const att = App.state.attempts[q.id];
      let score = 0;
      if (!att || !att.seen) {
        score += 45;
      } else {
        if (att.wrong > 0 && !att.mastered) score += 55;
        if (att.mastered) score -= 25;
        score += (1 - att.correct / Math.max(1, att.seen)) * 30;
        score += Math.min(30, (now - (att.lastAt || 0)) / DAY);
      }
      const sec = stats[q.subject + "|" + q.sec];
      score += sec && sec.seen ? (1 - sec.accuracy / 100) * 20 : 10;
      score += Math.random() * 6;
      return { q: q, score: score };
    }).sort(function (a, b) { return b.score - a.score; });

    const picked = [];
    const perSubject = {};
    const cap = Math.max(3, Math.ceil(n / 4) + 2);
    pool.forEach(function (item) {
      if (picked.length >= n) return;
      const key = item.q.subject;
      if ((perSubject[key] || 0) >= cap) return;
      perSubject[key] = (perSubject[key] || 0) + 1;
      picked.push(item.q.id);
    });
    if (picked.length < n) {
      pool.forEach(function (item) {
        if (picked.length >= n) return;
        if (picked.indexOf(item.q.id) === -1) picked.push(item.q.id);
      });
    }
    return picked;
  };

  App.downloadText = function (name, text, mime) {
    const blob = new Blob([text], { type: mime || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  };

  App.wrongExportRows = function () {
    return App.wrongList(false).map(function (q) {
      const att = App.state.attempts[q.id] || {};
      const sub = App.subjectMap.get(q.subject);
      return {
        q: q,
        subject: sub ? sub.name : q.subject,
        wrong: att.wrong || 0,
        reason: att.errorReason || "",
        note: att.note || ""
      };
    });
  };

  App.exportWrongMarkdown = function () {
    const rows = App.wrongExportRows();
    if (!rows.length) { App.toast("没有待攻克错题"); return; }
    const lines = ["# 408 错题整理", "", "导出时间：" + new Date().toLocaleString(), ""];
    rows.forEach(function (r, i) {
      const q = r.q;
      lines.push("## " + (i + 1) + ". " + r.subject + " · " + q.sec + " " + q.secName + " · " + q.year + " 年");
      lines.push("");
      lines.push("![题目](" + q.image + ")");
      lines.push("");
      lines.push("答案：**" + q.answer + "**" + (r.reason ? "　错因：" + r.reason : ""));
      if (r.note) lines.push("", "笔记：" + r.note);
      lines.push("");
    });
    App.downloadText("408错题-" + App.dayKey() + ".md", lines.join("\n"), "text/markdown;charset=utf-8");
    App.toast("已导出 Markdown");
  };

  App.exportWrongCSV = function () {
    const rows = App.wrongExportRows();
    if (!rows.length) { App.toast("没有待攻克错题"); return; }
    const cell = function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; };
    const lines = [["题号", "科目", "考点", "年份", "答案", "题干", "错因", "错次", "笔记"].join(",")];
    rows.forEach(function (r) {
      const q = r.q;
      lines.push([q.id, r.subject, q.sec + " " + q.secName, q.year, q.answer,
        String(q.text || "").replace(/\n+/g, " "), r.reason, r.wrong, r.note].map(cell).join(","));
    });
    App.downloadText("408错题-" + App.dayKey() + ".csv", "\ufeff" + lines.join("\n"), "text/csv;charset=utf-8");
    App.toast("已导出 CSV");
  };

  App.printWrong = function () {
    const rows = App.wrongExportRows();
    if (!rows.length) { App.toast("没有待攻克错题"); return; }
    const base = location.href.replace(/[^/]*$/, "");
    const html = rows.map(function (r, i) {
      const q = r.q;
      return '<section class="item"><h3>' + (i + 1) + ". " + App.esc(r.subject) + " · " +
        App.esc(q.sec) + " " + App.esc(q.secName) + " · " + App.esc(q.year) + " 年</h3>" +
        '<img src="' + App.esc(base + q.image) + '" alt="题目">' +
        '<p class="ans">答案：' + App.esc(q.answer) + (r.reason ? "　错因：" + App.esc(r.reason) : "") + "</p>" +
        (r.note ? '<p class="note">笔记：' + App.esc(r.note) + "</p>" : "") + "</section>";
    }).join("");
    const win = window.open("", "_blank");
    if (!win) { App.toast("浏览器拦截了打印窗口，请允许弹窗"); return; }
    win.document.write(
      '<!doctype html><html><head><meta charset="utf-8"><title>408 错题卷</title><style>' +
      'body{font-family:-apple-system,"PingFang SC",sans-serif;margin:24px;color:#111}' +
      'h1{font-size:20px}.item{page-break-inside:avoid;margin:0 0 22px;padding-bottom:16px;border-bottom:1px solid #ddd}' +
      'h3{font-size:14px;margin:0 0 8px}img{max-width:100%;height:auto;border:1px solid #eee}' +
      '.ans{margin:8px 0 0;font-weight:600;color:#b91c1c}.note{margin:4px 0 0;color:#555;font-size:13px}' +
      '@media print{body{margin:0}.item{page-break-inside:avoid}}' +
      "</style></head><body><h1>408 错题卷 · " + App.esc(new Date().toLocaleDateString()) + "</h1>" +
      html + "<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script></body></html>"
    );
    win.document.close();
  };

  App.streak = function () {
    let n = 0;
    const d = new Date();
    for (;;) {
      const key = App.dayKey(d.getTime());
      const row = App.dailyRow(key);
      if (row && row.seen > 0) {
        n += 1;
        d.setDate(d.getDate() - 1);
      } else {
        break;
      }
    }
    return n;
  };

  App.dailySeries = function (days) {
    const out = [];
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - days + 1);
    for (let i = 0; i < days; i++) {
      const key = App.dayKey(d.getTime());
      const row = App.dailyRow(key) || { seen: 0, correct: 0 };
      out.push({
        key: key,
        label: (d.getMonth() + 1) + "/" + d.getDate(),
        seen: row.seen,
        correct: row.correct
      });
      d.setDate(d.getDate() + 1);
    }
    return out;
  };

  App.reasonStats = function () {
    const map = {};
    Object.keys(App.state.attempts).forEach(function (qid) {
      if (!App.qmap.has(qid)) return;
      const a = App.state.attempts[qid];
      if (a && a.wrong > 0 && a.errorReason) {
        map[a.errorReason] = (map[a.errorReason] || 0) + 1;
      }
    });
    return map;
  };

  App.todaySeen = function () {
    const row = App.dailyRow(App.dayKey());
    return row ? row.seen : 0;
  };

  function matches(q, f) {
    if (f.subject && f.subject !== "all" && q.subject !== f.subject) return false;
    if (f.section && f.section !== "all" && q.sec !== f.section) return false;
    if (f.year && f.year !== "all" && String(q.year) !== String(f.year)) return false;
    if (f.difficulty && f.difficulty !== "all") {
      const d = App.difficultyOf(q);
      if (f.difficulty === "basic" && d > 2) return false;
      if (f.difficulty === "mid" && d !== 3) return false;
      if (f.difficulty === "hard" && d < 4) return false;
    }
    const att = App.state.attempts[q.id];
    if (f.status === "new" && att && att.seen) return false;
    if (f.status === "wrong" && !(att && att.wrong > 0 && !att.mastered)) return false;
    if (f.status === "mastered" && !(att && att.mastered)) return false;
    if (f.status === "bookmarked" && !(att && att.bookmark)) return false;
    return true;
  }

  App.pickQuestions = function (f) {
    f = f || {};
    let list = App.questions.filter(function (q) { return matches(q, f); });
    const sectionMap = App.sectionStats();
    if (f.order === "random" || f.order === "adaptive") list = App.shuffle(list);
    if (f.order === "adaptive") {
      list.sort(function (a, b) {
        const sa = sectionMap[a.subject + "|" + a.sec] ? sectionMap[a.subject + "|" + a.sec].accuracy : -1;
        const sb = sectionMap[b.subject + "|" + b.sec] ? sectionMap[b.subject + "|" + b.sec].accuracy : -1;
        if (sa !== sb) return sa - sb;
        return Math.abs(App.difficultyOf(a) - 3) - Math.abs(App.difficultyOf(b) - 3);
      });
    } else if (f.order === "weak") {
      list.sort(function (a, b) {
        const sa = sectionMap[a.subject + "|" + a.sec] ? sectionMap[a.subject + "|" + a.sec].accuracy : -1;
        const sb = sectionMap[b.subject + "|" + b.sec] ? sectionMap[b.subject + "|" + b.sec].accuracy : -1;
        return sa - sb;
      });
    } else if (f.order === "sequence") {
      const subOrder = { ds: 0, co: 1, os: 2, cn: 3 };
      list.sort(function (a, b) {
        if (a.subject !== b.subject) return (subOrder[a.subject] || 9) - (subOrder[b.subject] || 9);
        if (a.sec !== b.sec) return a.sec.localeCompare(b.sec, undefined, { numeric: true });
        return a.index - b.index;
      });
    }
    return f.limit && f.limit > 0 ? list.slice(0, f.limit) : list;
  };

  App.startSession = function (ids, mode, title, extra) {
    ids = Array.from(new Set(ids || []));
    if (!ids.length) {
      App.toast("当前筛选没有题目");
      return false;
    }
    if (App.ui) App.ui.revealAnswers = {};
    App.session = Object.assign({
      id: "s" + Date.now(),
      mode: mode || "practice",
      title: title || "练习",
      ids: ids,
      idx: 0,
      answers: {},
      submitted: {},
      startAt: Date.now(),
      qStart: Date.now(),
      finished: false
    }, extra || {});
    App.saveSession();
    App.go("quiz");
    return true;
  };

  App.saveSession = function () {
    try {
      if (App.session) localStorage.setItem(SESSION_KEY, JSON.stringify(App.session));
      else localStorage.removeItem(SESSION_KEY);
    } catch (e) {}
  };

  App.session = (function () {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (!s || !Array.isArray(s.ids)) return null;
      s.ids = s.ids.filter(function (id) { return App.qmap.has(id); });
      if (!s.ids.length) return null;
      s.idx = App.clamp(s.idx || 0, 0, s.ids.length - 1);
      return s;
    } catch (e) {
      return null;
    }
  })();

  App.currentQ = function () {
    if (!App.session) return null;
    return App.qmap.get(App.session.ids[App.session.idx]) || null;
  };

  App.sessionAnswer = function (qid) {
    return App.session ? App.session.answers[qid] : undefined;
  };

  App.chooseAnswer = function (choice) {
    const q = App.currentQ();
    if (!q || !App.session) return;
    if (App.session.submitted[q.id]) return;
    if (q.type === "multi") {
      const cur = App.session.answers[q.id] || "";
      const set = {};
      cur.split("").forEach(function (c) { if (c) set[c] = 1; });
      if (set[choice]) delete set[choice];
      else set[choice] = 1;
      App.session.answers[q.id] = Object.keys(set).sort().join("");
    } else {
      App.session.answers[q.id] = choice;
    }
    App.saveSession();
  };

  App.submitCurrent = function () {
    const q = App.currentQ();
    if (!q || !App.session) return null;
    const choice = App.session.answers[q.id];
    if (!choice) return null;
    if (App.session.submitted[q.id]) return null;
    const duration = (Date.now() - (App.session.qStart || Date.now())) / 1000;
    const result = App.recordAnswer(q, choice, {
      mode: App.session.mode,
      duration: duration
    });
    App.session.submitted[q.id] = true;
    App.session.qStart = Date.now();
    App.saveSession();
    return result;
  };

  App.nextQuestion = function () {
    if (!App.session) return;
    if (App.session.idx < App.session.ids.length - 1) {
      App.session.idx += 1;
      App.session.qStart = Date.now();
      App.saveSession();
      App.go("quiz");
    } else if (App.session.exam) {
      App.toast("已经是最后一题，请检查答题卡后交卷");
    } else {
      App.session.finished = true;
      App.saveSession();
      App.go("quiz");
    }
  };

  App.prevQuestion = function () {
    if (!App.session || App.session.idx <= 0) return;
    App.session.idx -= 1;
    App.session.qStart = Date.now();
    App.saveSession();
    App.go("quiz");
  };

  App.endSession = function () {
    App.session = null;
    App.saveSession();
  };

  App.examPoint = function (q, mode) {
    mode = mode || App.bankMode;
    if (mode === "politics") return q.type === "single" ? 1 : 2;
    return 2;
  };
  App.examMaxScore = function (e) {
    if (e && e.maxScore) return e.maxScore;
    return (e && e.mode === "politics") ? 50 : ((e && e.total) || 40) * 2;
  };

  App.startExam = function (durationMin) {
    let ids = [];
    if (App.bankMode === "politics") {
      // 严格按真实考研政治选择题结构抽题：单选 16（马原4/毛特2/习概3/史纲4/道法1/形策2）
      // 多选 17（马原5/毛特1/习概4/史纲3/道法2/形策2）
      const plan = [
        ["single", "marx", 4], ["single", "mao", 2], ["single", "xi", 3],
        ["single", "history", 4], ["single", "moral", 1], ["single", "shizheng", 2],
        ["multi", "marx", 5], ["multi", "mao", 1], ["multi", "xi", 4],
        ["multi", "history", 3], ["multi", "moral", 2], ["multi", "shizheng", 2]
      ];
      plan.forEach(function (item) {
        const pool = App.shuffle(App.questions.filter(function (q) {
          return q.type === item[0] && q.subject === item[1] && q.answer;
        }));
        ids = ids.concat(pool.slice(0, item[2]).map(function (q) { return q.id; }));
      });
      if (ids.length < 33) App.toast("题库题量不足，本次模考共 " + ids.length + " 题");
    } else {
      const dist = { ds: 11, co: 11, os: 10, cn: 8 };
      Object.keys(dist).forEach(function (key) {
        const pool = App.shuffle(App.questions.filter(function (q) { return q.subject === key; }));
        ids = ids.concat(pool.slice(0, dist[key]).map(function (q) { return q.id; }));
      });
    }
    ids = App.shuffle(ids);
    const now = Date.now();
    App.startSession(ids, "exam", "模拟考试", {
      exam: true,
      mode: App.bankMode,
      duration: durationMin * 60,
      deadline: now + durationMin * 60 * 1000,
      result: null,
      recorded: false
    });
  };

  App.examRemaining = function () {
    if (!App.session || !App.session.deadline) return 0;
    return Math.max(0, Math.ceil((App.session.deadline - Date.now()) / 1000));
  };

  App.finishExam = function (auto) {
    if (!App.session || !App.session.exam || App.session.finished) return;
    const s = App.session;
    const mode = s.mode || App.bankMode;
    const perSubject = {};
    let correct = 0;
    let score = 0;
    let maxScore = 0;
    s.ids.forEach(function (id) {
      const q = App.qmap.get(id);
      if (!q) return;
      const pts = App.examPoint(q, mode);
      maxScore += pts;
      if (!perSubject[q.subject]) perSubject[q.subject] = { total: 0, correct: 0 };
      perSubject[q.subject].total += 1;
      const choice = s.answers[id];
      if (choice) {
        const ok = choice === q.answer;
        if (ok) {
          correct += 1;
          score += pts;
          perSubject[q.subject].correct += 1;
        }
        if (!s.recorded) {
          App.recordAnswer(q, choice, { mode: "exam", duration: 0 });
        }
      }
    });
    s.recorded = true;
    s.result = {
      correct: correct,
      total: s.ids.length,
      score: score,
      maxScore: maxScore,
      used: Math.round((Date.now() - s.startAt) / 1000),
      perSubject: perSubject,
      auto: !!auto,
      year: s.year || 0,
      mode: mode,
      at: Date.now()
    };
    App.state.exams.unshift(s.result);
    App.state.exams = App.state.exams.slice(0, 30);
    App.saveState();
    s.finished = true;
    App.saveSession();
    App.go("exam");
  };

  App.exportState = function () {
    App.state.settings.lastBackup = Date.now();
    App.saveState();
    const blob = new Blob([JSON.stringify(App.state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "408刷题备份-" + App.dayKey() + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    App.toast("备份已导出");
  };

  App.shareState = function () {
    App.state.settings.lastBackup = Date.now();
    App.saveState();
    const name = "408刷题备份-" + App.dayKey() + ".json";
    const text = JSON.stringify(App.state, null, 2);
    if (typeof File === "undefined" || !navigator.share || !navigator.canShare) {
      App.downloadText(name, text, "application/json;charset=utf-8");
      App.toast("当前浏览器不支持直接分享，已导出文件");
      return;
    }
    const file = new File([text], name, { type: "application/json" });
    if (navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: "408刷题备份", text: "用另一台设备的“合并导入”打开这个文件" }).then(function () {
        App.toast("已发送备份");
      }).catch(function (err) {
        if (!err || err.name !== "AbortError") App.toast("分享失败，请改用导出");
      });
      return;
    }
    App.downloadText(name, text, "application/json;charset=utf-8");
    App.toast("浏览器不支持直接分享，已导出文件");
  };

  App.mergeAttempt = function (a, b) {
    if (!a) return b;
    if (!b) return a;
    const newer = (b.lastAt || 0) >= (a.lastAt || 0) ? b : a;
    const older = newer === a ? b : a;
    const seen = {};
    const history = [];
    (a.history || []).concat(b.history || []).forEach(function (h) {
      if (!h || !h.t) return;
      const key = h.t + "|" + h.c + "|" + (h.ok ? 1 : 0);
      if (seen[key]) return;
      seen[key] = true;
      history.push(h);
    });
    history.sort(function (x, y) { return x.t - y.t; });
    return {
      seen: Math.max(a.seen || 0, b.seen || 0),
      correct: Math.max(a.correct || 0, b.correct || 0),
      wrong: Math.max(a.wrong || 0, b.wrong || 0),
      streak: newer.streak || 0,
      mastered: !!newer.mastered,
      lastAt: Math.max(a.lastAt || 0, b.lastAt || 0),
      lastChoice: newer.lastChoice || older.lastChoice || "",
      note: newer.note || older.note || "",
      bookmark: !!(a.bookmark || b.bookmark),
      flagged: !!(a.flagged || b.flagged),
      errorReason: newer.errorReason || older.errorReason || "",
      difficultyOverride: Math.max(a.difficultyOverride || 0, b.difficultyOverride || 0),
      history: history.slice(-30)
    };
  };

  App.mergeStates = function (local, remote) {
    if (!remote || !remote.attempts) return local;
    local = local || {};
    remote = remote || {};
    const out = JSON.parse(JSON.stringify(local));
    out.createdAt = Math.min(local.createdAt || Date.now(), remote.createdAt || Date.now());

    const qids = {};
    Object.keys(local.attempts || {}).forEach(function (k) { qids[k] = 1; });
    Object.keys(remote.attempts || {}).forEach(function (k) { qids[k] = 1; });
    out.attempts = {};
    Object.keys(qids).forEach(function (qid) {
      out.attempts[qid] = App.mergeAttempt(local.attempts && local.attempts[qid],
        remote.attempts && remote.attempts[qid]);
    });

    function pickReview(a, b) {
      if (!a) return b;
      if (!b) return a;
      if ((b.reps || 0) !== (a.reps || 0)) return (b.reps || 0) > (a.reps || 0) ? b : a;
      return (b.due || 0) > (a.due || 0) ? b : a;
    }
    out.reviews = {};
    Object.keys(Object.assign({}, remote.reviews || {}, local.reviews || {})).forEach(function (qid) {
      out.reviews[qid] = pickReview(remote.reviews && remote.reviews[qid], local.reviews && local.reviews[qid]);
    });

    function normDaily(d) {
      d = d || {};
      if (Object.keys(d).some(function (k) { return /^\d{4}-\d{2}-\d{2}$/.test(k); })) {
        return { cs408: d, politics: {} };
      }
      return { cs408: d.cs408 || {}, politics: d.politics || {} };
    }
    const dl = normDaily(local.daily);
    const dr = normDaily(remote.daily);
    out.daily = { cs408: {}, politics: {} };
    ["cs408", "politics"].forEach(function (mode) {
      const a = dl[mode] || {};
      const b = dr[mode] || {};
      Object.keys(Object.assign({}, b, a)).forEach(function (day) {
        const x = a[day] || { seen: 0, correct: 0 };
        const y = b[day] || { seen: 0, correct: 0 };
        out.daily[mode][day] = { seen: Math.max(x.seen || 0, y.seen || 0), correct: Math.max(x.correct || 0, y.correct || 0) };
      });
    });

    const examMap = {};
    (local.exams || []).concat(remote.exams || []).forEach(function (e) {
      if (!e || !e.at) return;
      const key = (e.mode || "cs408") + "|" + String(e.at);
      if (!examMap[key] || (e.score || 0) > (examMap[key].score || 0)) examMap[key] = e;
    });
    out.exams = Object.keys(examMap).map(function (k) { return examMap[k]; })
      .sort(function (a, b) { return b.at - a.at; }).slice(0, 300);

    out.scratch = {};
    out.scratchMeta = {};
    const scids = {};
    Object.keys(local.scratch || {}).forEach(function (k) { scids[k] = 1; });
    Object.keys(remote.scratch || {}).forEach(function (k) { scids[k] = 1; });
    Object.keys(scids).forEach(function (qid) {
      const a = (local.scratch && local.scratch[qid]) || [];
      const b = (remote.scratch && remote.scratch[qid]) || [];
      const ma = (local.scratchMeta && local.scratchMeta[qid]) || 0;
      const mb = (remote.scratchMeta && remote.scratchMeta[qid]) || 0;
      let pick;
      if (ma || mb) pick = mb > ma ? b : a;
      else pick = b.length > a.length ? b : a;
      if (pick && pick.length) {
        out.scratch[qid] = pick;
        out.scratchMeta[qid] = Math.max(ma, mb);
      }
    });
    // 设置与当前会话保持本机，避免把 AI Key、外观偏好带到另一台设备
    out.settings = local.settings;
    return out;
  };

  App.syncPayload = function (state) {
    const copy = JSON.parse(JSON.stringify(state || {}));
    if (copy.settings && copy.settings.ai) copy.settings.ai.key = "";
    if (copy.settings && copy.settings.cloud) copy.settings.cloud.token = "";
    return copy;
  };

  App.readSyncFields = function () {
    const url = document.querySelector('[data-sync-field="url"]');
    const token = document.querySelector('[data-sync-field="token"]');
    if (!url && !token) return;
    const s = App.state.settings.sync || (App.state.settings.sync = { url: "", token: "408", lastAt: 0 });
    if (url) s.url = url.value.trim();
    if (token) s.token = token.value.trim();
    App.saveState();
  };

  App.syncConfig = function () {
    const cfg = App.state.settings.sync || (App.state.settings.sync = { url: "", token: "408", lastAt: 0 });
    let base = String(cfg.url || "").trim();
    if (!base && /^https?:$/.test(location.protocol)) base = location.origin;
    if (!base) throw new Error("请先填写电脑同步地址");
    base = base.replace(/\/+$/, "");
    if (!/^https?:\/\//i.test(base)) base = "http://" + base;
    const token = String(cfg.token || "408").trim() || "408";
    return { cfg: cfg, base: base, token: token, headers: { "X-Sync-Token": token } };
  };

  App.syncStatus = function (msg, ok) {
    const el = document.getElementById("syncStatus");
    if (!el) return;
    el.textContent = msg;
    el.style.color = ok === false ? "var(--danger)" : "";
  };

  App.syncTest = function () {
    App.readSyncFields();
    let c;
    try { c = App.syncConfig(); } catch (e) {
      App.syncStatus(String(e.message), false);
      return Promise.reject(e);
    }
    App.syncStatus("正在连接 " + c.base + " …");
    return fetch(c.base + "/sync/ping", { headers: c.headers, cache: "no-store" }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status + (res.status === 403 ? "（同步码不对）" : ""));
      return res.json();
    }).then(function (data) {
      const q = data && typeof data.questions === "number" ? data.questions : 0;
      App.syncStatus("连接成功：服务端" + (q ? "已有 " + q + " 道题的记录，可以点同步" : "暂无记录，点同步会上传本机记录"), true);
      return data;
    }).catch(function (err) {
      const msg = String(err && err.message || err);
      const hint = /Failed to fetch|NetworkError|Load failed/i.test(msg)
        ? "连不上 " + c.base + "。确认电脑窗口还开着、地址与窗口显示完全一致、两台设备在同一 WiFi，且 Windows 防火墙允许 Python。"
        : msg;
      App.syncStatus(hint, false);
      throw new Error(hint);
    });
  };

  App.syncNow = function () {
    App.readSyncFields();
    let c;
    try { c = App.syncConfig(); } catch (e) { return Promise.reject(e); }
    const cfg = c.cfg, base = c.base, headers = c.headers;
    return fetch(base + "/sync/pull", { headers: headers, cache: "no-store" }).then(function (res) {
      return res.text().then(function (body) {
        if (res.status === 404) return null;
        if (!res.ok) throw new Error("拉取失败：HTTP " + res.status);
        try { return JSON.parse(body); } catch (e) { throw new Error("同步服务返回的不是 JSON"); }
      });
    }).then(function (remote) {
      const hadRemote = !!(remote && remote.attempts);
      App.state = hadRemote ? App.mergeStates(App.state, remote) : App.state;
      cfg.lastAt = Date.now();
      App.saveState();
      return fetch(base + "/sync/push", {
        method: "POST",
        cache: "no-store",
        headers: Object.assign({ "Content-Type": "application/json" }, headers),
        body: JSON.stringify(App.syncPayload(App.state))
      }).then(function (res) {
        if (!res.ok) throw new Error("上传失败：HTTP " + res.status);
        return { remote: hadRemote, questions: Object.keys(App.state.attempts || {}).length };
      });
    }).catch(function (err) {
      const msg = String(err && err.message || err);
      if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) {
        const hint = "连不上 " + base + "。确认电脑窗口还开着、地址与窗口显示完全一致、两台设备在同一 WiFi，且 Windows 防火墙允许 Python。";
        App.syncStatus(hint, false);
        throw new Error(hint);
      }
      App.syncStatus(msg, false);
      throw err;
    });
  };

  const GIST_API = "https://api.github.com/gists";

  App.readCloudFields = function () {
    const token = document.querySelector('[data-cloud-field="token"]');
    const gist = document.querySelector('[data-cloud-field="gistId"]');
    if (!token && !gist) return;
    const c = App.state.settings.cloud || (App.state.settings.cloud = { token: "", gistId: "", auto: false, lastAt: 0 });
    if (token) c.token = token.value.trim();
    if (gist) c.gistId = gist.value.trim();
    App.saveState();
  };

  App.cloudConfig = function () {
    const c = App.state.settings.cloud || (App.state.settings.cloud = { token: "", gistId: "", auto: false, lastAt: 0 });
    let gistId = String(c.gistId || "").trim();
    const m = gistId.match(/gist\.github\.com\/[^/]+\/([a-f0-9]+)/i);
    if (m) { gistId = m[1]; c.gistId = gistId; }
    return { c: c, token: String(c.token || "").trim(), gistId: gistId };
  };

  App.cloudStatus = function (msg, ok) {
    const el = document.getElementById("cloudStatus");
    if (!el) return;
    el.textContent = msg;
    el.style.color = ok === false ? "var(--danger)" : "";
  };

  function cloudHeaders(token) {
    return {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer " + token,
      "Content-Type": "application/json"
    };
  }

  function cloudJson(res) {
    return res.text().then(function (body) {
      let data = null;
      try { data = body ? JSON.parse(body) : null; } catch (e) {}
      if (!res.ok) {
        let msg = "GitHub 返回 HTTP " + res.status;
        if (res.status === 401) msg = "Token 无效或已过期";
        else if (res.status === 403) msg = "Token 权限不足（需要 gist 权限）或 GitHub 限流";
        else if (res.status === 404) msg = "Gist 不存在，检查 Gist ID 和 Token";
        else if (res.status === 422) msg = "GitHub 拒绝了内容（可能文件过大）";
        if (data && data.message) msg += "：" + data.message;
        throw new Error(msg);
      }
      return data;
    });
  }

  function cloudHint(err) {
    const msg = String(err && err.message || err);
    return /Failed to fetch|NetworkError|Load failed/i.test(msg)
      ? "连不上 GitHub：检查网络后再试"
      : msg;
  }

  App.cloudFiles = function (state) {
    const text = JSON.stringify(App.syncPayload(state));
    const size = 200000;
    const chunks = [];
    for (let i = 0; i < text.length; i += size) chunks.push(text.slice(i, i + size));
    if (!chunks.length) chunks.push("{}");
    const files = {};
    files["408-state.json"] = { content: JSON.stringify({ v: 1, chunks: chunks.length, at: Date.now() }) };
    chunks.forEach(function (chunk, i) {
      files["408-state-" + i + ".json"] = { content: chunk };
    });
    return { files: files, chunks: chunks.length };
  };

  App.cloudDecode = function (gist) {
    const files = gist && gist.files || {};
    const manifest = files["408-state.json"];
    if (!manifest) throw new Error("云端存档缺少 408-state.json");
    let meta = {};
    try { meta = JSON.parse(manifest.content || "{}"); } catch (e) { throw new Error("云端清单损坏"); }
    if (meta && meta.chunks) {
      let text = "";
      for (let i = 0; i < meta.chunks; i++) {
        const f = files["408-state-" + i + ".json"];
        if (!f) throw new Error("云端记录缺少分片 " + i);
        text += f.content || "";
      }
      return JSON.parse(text);
    }
    return JSON.parse(manifest.content || "{}");
  };

  App.cloudTest = function () {
    App.readCloudFields();
    let cfg;
    try { cfg = App.cloudConfig(); } catch (e) { return Promise.reject(e); }
    if (!cfg.token) {
      App.cloudStatus("先填 GitHub Token", false);
      return Promise.reject(new Error("先填 GitHub Token"));
    }
    const url = cfg.gistId ? GIST_API + "/" + cfg.gistId : "https://api.github.com/user";
    App.cloudStatus("正在连接 GitHub …");
    return fetch(url, { headers: cloudHeaders(cfg.token), cache: "no-store" }).then(cloudJson).then(function (data) {
      if (cfg.gistId) {
        const files = data.files || {};
        let chunks = 1;
        try { chunks = JSON.parse((files["408-state.json"] || {}).content || "{}").chunks || 1; } catch (e) {}
        App.cloudStatus("连接成功：云端存档有 " + chunks + " 个分片，可以点同步", true);
      } else {
        App.cloudStatus("Token 有效，登录为 " + (data.login || "GitHub 用户") + "；还没有 Gist ID，点“创建云端存档”", true);
      }
      return data;
    }).catch(function (err) {
      const msg = cloudHint(err);
      App.cloudStatus(msg, false);
      throw new Error(msg);
    });
  };

  App.cloudCreate = function () {
    App.readCloudFields();
    const cfg = App.cloudConfig();
    if (!cfg.token) {
      App.cloudStatus("先填 GitHub Token", false);
      return Promise.reject(new Error("先填 GitHub Token"));
    }
    if (cfg.gistId) {
      App.cloudStatus("已经有 Gist ID；要新建请先清空这一栏", false);
      return Promise.reject(new Error("已经有 Gist ID"));
    }
    const built = App.cloudFiles(App.state);
    App.cloudStatus("正在创建云端存档 …");
    return fetch(GIST_API, {
      method: "POST",
      headers: cloudHeaders(cfg.token),
      body: JSON.stringify({ description: "408刷题学习记录（私密）", public: false, files: built.files })
    }).then(cloudJson).then(function (data) {
      cfg.c.gistId = data.id;
      cfg.c.lastAt = Date.now();
      App.saveState();
      App.cloudStatus("云端存档已创建，Gist ID：" + data.id + "。另一台设备填同一个 ID 和它自己的 Token", true);
      return data;
    }).catch(function (err) {
      let msg = cloudHint(err);
      if (/HTTP 404/.test(msg)) msg = "创建失败：Token 可能没有勾选 gist 权限";
      App.cloudStatus(msg, false);
      throw new Error(msg);
    });
  };

  App.cloudPull = function () {
    const cfg = App.cloudConfig();
    if (!cfg.token || !cfg.gistId) return Promise.reject(new Error("先填 Token 和 Gist ID"));
    return fetch(GIST_API + "/" + cfg.gistId, { headers: cloudHeaders(cfg.token), cache: "no-store" })
      .then(cloudJson).then(function (gist) {
        const remote = App.cloudDecode(gist);
        if (!remote || !remote.attempts) throw new Error("云端记录格式不对");
        App.state = App.mergeStates(App.state, remote);
        cfg.c.lastAt = Date.now();
        App.saveState();
        return { remote: true, questions: Object.keys(App.state.attempts || {}).length };
      });
  };

  App.cloudPush = function (state) {
    const cfg = App.cloudConfig();
    if (!cfg.token || !cfg.gistId) return Promise.reject(new Error("先填 Token 和 Gist ID"));
    const target = state || App.state;
    return fetch(GIST_API + "/" + cfg.gistId, { headers: cloudHeaders(cfg.token), cache: "no-store" })
      .then(cloudJson).then(function (gist) {
        if (!gist.files || !gist.files["408-state.json"]) throw new Error("这个 Gist 不是 408 刷题的存档");
        let merged = target;
        try { merged = App.mergeStates(target, App.cloudDecode(gist)); } catch (e) {}
        const built = App.cloudFiles(merged);
        let old = 0;
        try { old = JSON.parse((gist.files["408-state.json"] || {}).content || "{}").chunks || 0; } catch (e) {}
        for (let i = built.chunks; i < old; i++) built.files["408-state-" + i + ".json"] = null;
        return fetch(GIST_API + "/" + cfg.gistId, {
          method: "PATCH",
          headers: cloudHeaders(cfg.token),
          body: JSON.stringify({ files: built.files })
        }).then(cloudJson).then(function () {
          return { questions: Object.keys(merged.attempts || {}).length };
        });
      });
  };

  App.cloudSync = function (opts) {
    if (App.cloudBusy) return Promise.reject(new Error("正在同步，请稍候"));
    App.readCloudFields();
    const cfg = App.cloudConfig();
    if (!cfg.token || !cfg.gistId) {
      App.cloudStatus("先填 Token 和 Gist ID", false);
      return Promise.reject(new Error("先填 Token 和 Gist ID"));
    }
    App.cloudBusy = true;
    if (!(opts && opts.silent)) App.cloudStatus("正在同步云端记录 …");
    return App.cloudPull().then(function () {
      return App.cloudPush(App.state);
    }).then(function (r) {
      cfg.c.lastAt = Date.now();
      App.saveState();
      if (!(opts && opts.silent)) App.cloudStatus("同步成功：已合并云端记录，本机共 " + r.questions + " 道题有作答记录", true);
      return r;
    }).catch(function (err) {
      const msg = cloudHint(err);
      if (!(opts && opts.silent)) App.cloudStatus(msg, false);
      throw new Error(msg);
    }).then(function (r) {
      App.cloudBusy = false;
      return r;
    }, function (e) {
      App.cloudBusy = false;
      throw e;
    });
  };

  App.cloudCopy = function () {
    const cfg = App.cloudConfig();
    if (!cfg.gistId) { App.toast("还没有 Gist ID"); return; }
    const show = function () {
      App.modal({
        title: "Gist ID",
        body: '<div style="word-break:break-all;font-family:monospace;font-size:13px;line-height:1.7">' + App.esc(cfg.gistId) + '</div><p style="color:var(--muted);font-size:12.5px">长按上面的 ID 复制，填到另一台设备。</p>',
        actions: [{ label: "关闭" }]
      });
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(cfg.gistId).then(function () { App.toast("Gist ID 已复制"); }).catch(show);
    } else {
      show();
    }
  };

  App.importState = function (file, merge) {
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const data = JSON.parse(String(reader.result));
        if (!data || typeof data !== "object" || !data.attempts) throw new Error("bad");
        if (merge) {
          const localSync = App.state.settings.sync;
          App.state = App.mergeStates(App.state, data);
          App.state.settings.sync = localSync;
          App.saveState();
          App.applyTheme();
          App.toast("已合并备份");
          App.render();
          return;
        }
        const base = blankState();
        const settings = data.settings || {};
        App.state = Object.assign(base, data, {
          settings: Object.assign(base.settings, settings, {
            ai: Object.assign({}, base.settings.ai, settings.ai || {}),
            scratch: Object.assign({}, base.settings.scratch, settings.scratch || {}),
            sync: App.state.settings.sync || base.settings.sync,
            cloud: App.state.settings.cloud || base.settings.cloud
          }),
          scratchMeta: data.scratchMeta || {}
        });
        App.loadBank(App.state.settings.mode || "cs408");
        App.session = null;
        App.saveSession();
        App.saveState();
        App.applyTheme();
        App.toast("备份已恢复");
        App.go("home");
      } catch (e) {
        App.toast("备份文件无法识别");
      }
    };
    reader.readAsText(file);
  };

  App.resetState = function () {
    App.state = blankState();
    App.loadBank(App.state.settings.mode || "cs408");
    App.session = null;
    App.saveSession();
    App.saveState();
    App.applyTheme();
    App.toast("学习记录已清空");
    App.go("home");
  };

  App.applyTheme = function () {
    const dark = !!App.state.settings.dark;
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#080a0e" : "#111827");
  };

  App.applyTheme();
})();
