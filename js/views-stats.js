(function () {
  "use strict";
  const App = window.App;
  App.views = App.views || {};

  App.ui = Object.assign({ statsSubject: "ds", search: "" }, App.ui || {});

  function subjectBars() {
    return App.subjects.map(function (s) {
      const st = App.subjectStats(s.key);
      return '<div class="bar-row"><span class="bar-label">' + App.esc(s.name) + "</span>" +
        '<div class="progress"><i style="width:' + st.progress + "%;background:" + App.subjectColor(s.key) + '"></i></div>' +
        '<span class="bar-val">' + (st.seen ? st.accuracy + "%" : "—") + "</span></div>";
    }).join("");
  }

  function activity() {
    const days = App.dailySeries(14);
    const max = Math.max.apply(null, days.map(function (d) { return d.seen; }).concat([1]));
    return '<div class="day-bars">' + days.map(function (d) {
      return '<div class="day-col" title="' + d.key + " · " + d.seen + ' 题"><i style="height:' +
        Math.max(3, Math.round((d.seen / max) * 100)) + '%"></i><small>' + d.label + "</small></div>";
    }).join("") + "</div>";
  }

  function chapterMastery() {
    const subject = App.ui.statsSubject;
    const info = App.subjectMap.get(subject);
    if (!info) return "";
    const stats = App.sectionStats();
    const groups = {};
    info.sections.forEach(function (sec) {
      const ch = sec.chapter || "全部";
      if (!groups[ch]) groups[ch] = [];
      groups[ch].push(sec);
    });
    const tabs = App.subjects.map(function (s) {
      return '<button class="tab ' + (s.key === subject ? "active" : "") + '" data-action="stats-subject" data-subject="' +
        s.key + '">' + App.esc(s.name) + "</button>";
    }).join("");
    const rows = Object.keys(groups).map(function (chapter) {
      const secs = groups[chapter];
      return '<div class="mt-16"><div class="muted mb-12" style="font-size:12px;font-weight:600">' +
        App.esc(chapter) + "</div>" + secs.map(function (sec) {
          const s = stats[subject + "|" + sec.id] || { accuracy: 0, seen: 0, progress: 0 };
          return '<div class="chapter-stat"><span class="chapter-label" title="' + App.esc(sec.name) + '">' +
            App.esc(sec.name) + '</span><div class="progress"><i style="width:' + s.progress +
            '%"></i></div><span class="chapter-val">' + (s.seen ? s.accuracy + "%" : "未做") + "</span></div>";
        }).join("") + "</div>";
    }).join("");
    return '<div class="tabs">' + tabs + "</div>" + rows;
  }

  function difficultyStats() {
    const rows = [1, 2, 3, 4, 5].map(function (level) {
      let seen = 0, correct = 0, attempted = 0, total = 0;
      App.questions.forEach(function (q) {
        if (App.difficultyOf(q) !== level) return;
        total += 1;
        const a = App.state.attempts[q.id];
        if (a && a.seen) {
          attempted += 1;
          seen += a.seen;
          correct += a.correct;
        }
      });
      const acc = seen ? Math.round((correct / seen) * 100) : 0;
      return '<div class="bar-row"><span class="bar-label">' + "★".repeat(level) + "</span>" +
        '<div class="progress"><i style="width:' + acc + '%"></i></div>' +
        '<span class="bar-val">' + (seen ? acc + "%" : "—") + "</span></div>";
    }).join("");
    return rows;
  }

  function reasons() {
    const map = App.reasonStats();
    const keys = Object.keys(map).sort(function (a, b) { return map[b] - map[a]; });
    if (!keys.length) return '<div class="muted" style="font-size:12px">做错后可以在答题页标注错因。</div>';
    const max = Math.max.apply(null, keys.map(function (k) { return map[k]; }));
    return keys.map(function (k) {
      return '<div class="bar-row"><span class="bar-label">' + App.esc(k) + "</span>" +
        '<div class="progress"><i style="width:' + Math.round((map[k] / max) * 100) + '%"></i></div>' +
        '<span class="bar-val">' + map[k] + " 次</span></div>";
    }).join("");
  }

  function examHistory() {
    const list = App.examList().slice(0, 10);
    if (!list.length) return '<div class="muted" style="font-size:12px">还没有模考记录。</div>';
    return list.map(function (e) {
      return '<div class="meta-row"><span>' + App.fmtDate(e.at) + " · " + App.fmtDuration(e.used) + "</span>" +
        "<strong>" + e.score + " / " + ((e.total || 40) * 2) + " 分</strong></div>";
    }).join("");
  }

  App.views.stats = function () {
    const o = App.overall();
    return (
      '<div class="page">' +
      '<div class="page-head"><div><div class="eyebrow">' + App.icon("stats", 14) + " 学习统计</div>" +
      "<h1>掌握度与节奏</h1><p>所有统计来自本机作答记录；换设备前记得导出备份。</p></div></div>" +
      '<div class="stat-grid">' +
      '<div class="stat-box"><small>覆盖题目</small><strong>' + o.attempted + "</strong><em>/ " + o.total + " 题</em></div>" +
      '<div class="stat-box"><small>总正确率</small><strong>' + (o.seen ? o.accuracy + "%" : "—") + "</strong><em>" + o.seen + " 次作答</em></div>" +
      '<div class="stat-box"><small>待攻克错题</small><strong>' + o.wrong + "</strong><em>道</em></div>" +
      '<div class="stat-box"><small>已掌握</small><strong>' + o.mastered + "</strong><em>道</em></div></div>" +

      '<div class="grid grid-2 mt-16">' +
      '<div class="card card-pad"><div class="card-head"><h3>分科进度</h3><small>覆盖率 / 正确率</small></div>' +
      subjectBars() + "</div>" +
      '<div class="card card-pad"><div class="card-head"><h3>最近 14 天</h3><small>每日做题量</small></div>' +
      activity() + "</div></div>" +

      '<div class="card card-pad mt-16"><div class="card-head"><h3>章节掌握度</h3><small>按考点</small></div>' +
      chapterMastery() + "</div>" +

      '<div class="grid grid-2 mt-16">' +
      '<div class="card card-pad"><div class="card-head"><h3>难度分层正确率</h3><small>系统初评</small></div>' +
      difficultyStats() + "</div>" +
      '<div class="card card-pad"><div class="card-head"><h3>错因分布</h3><small>手动标注</small></div>' +
      reasons() + "</div></div>" +

      '<div class="card card-pad mt-16"><div class="card-head"><h3>模考记录</h3><small>最近 10 次</small></div>' +
      examHistory() + "</div></div>"
    );
  };

  App.views.search = function () {
    return (
      '<div class="page">' +
      '<div class="page-head"><div><div class="eyebrow">' + App.icon("search", 14) + " 搜题</div>" +
      "<h1>搜索题库</h1><p>按题干关键词、考点名或年份查找；点结果直接练这一题。</p></div></div>" +
      '<div class="search-box">' + App.icon("search") +
      '<input id="searchInput" type="search" placeholder="输入关键词，例如：二叉树、Dijkstra、2023" value="' +
      App.esc(App.ui.search || "") + '" autocomplete="off"></div>' +
      '<div class="card mt-16" id="searchResults">' + App.views.searchResults() + "</div></div>"
    );
  };

  App.views.searchResults = function () {
    const q = (App.ui.search || "").trim().toLowerCase();
    if (!q) {
      return '<div class="empty" style="padding:36px 16px"><p>输入关键词开始搜索。也可以按考点编号搜，例如 “6.4”。</p></div>';
    }
    const list = App.questions.filter(function (x) {
      return (x.text || "").toLowerCase().indexOf(q) >= 0 ||
        x.secName.toLowerCase().indexOf(q) >= 0 ||
        String(x.year).indexOf(q) >= 0 ||
        x.sec.indexOf(q) >= 0;
    }).slice(0, 60);
    if (!list.length) return App.empty("没有找到", "换个关键词试试，或到题库里按章节浏览。");
    return list.map(function (x) {
      return '<div class="search-result"><div class="sr-main"><h4>' + App.esc(x.secName) + " · 第 " + x.index + " 题</h4>" +
        "<p>" + x.year + " 年 · " + App.esc(x.sec) + " · " + (x.text || "").replace(/\s+/g, " ").slice(0, 70) + "</p></div>" +
        '<button class="btn btn-sm" data-action="redo-one" data-id="' + x.id + '">练这题</button></div>';
    }).join("");
  };

  App.views.settings = function () {
    const s = App.state.settings;
    const lastBackup = s.lastBackup ? App.relative(s.lastBackup) : "还没有导出过";
    return (
      '<div class="page">' +
      '<div class="page-head"><div><div class="eyebrow">' + App.icon("settings", 14) + " 设置</div>" +
      "<h1>本地数据与偏好</h1><p>默认离线；学习记录存在本机，可用局域网同步合并到另一台设备。</p></div></div>" +

      '<div class="grid grid-2">' +
      '<div class="card card-pad"><div class="card-head"><h3>外观与目标</h3></div>' +
      '<div class="setting-row"><div class="setting-copy"><strong>深色模式</strong><small>夜间刷题更护眼</small></div>' +
      '<button class="switch ' + (s.dark ? "on" : "") + '" data-action="toggle-dark" aria-label="切换深色模式"></button></div>' +
      '<div class="setting-row"><div class="setting-copy"><strong>每日目标</strong><small>首页进度条按这个计算</small></div>' +
      '<select class="select" data-filter="daily-goal">' + [10, 20, 30, 50, 80].map(function (n) {
        return '<option value="' + n + '"' + (Number(s.dailyGoal) === n ? " selected" : "") + ">" + n + " 题</option>";
      }).join("") + "</select></div>" +
      '<div class="setting-row"><div class="setting-copy"><strong>题目显示</strong><small>原图切题，公式和代码不会失真</small></div>' +
      '<span class="chip">原图模式</span></div>' +
      '<div class="setting-row"><div class="setting-copy"><strong>考试倒计时</strong><small>首页显示距离该日期还有多少天</small></div>' +
      '<input class="ai-input" type="date" data-setting="exam-date" value="' + App.esc(s.examDate || "") + '"></div>' +
      '<div class="setting-row"><div class="setting-copy"><strong>错题重做隐藏答案</strong><small>答错后先隐藏正确答案，想好再点显示</small></div>' +
      '<button class="switch ' + (s.hideWrongAnswer ? "on" : "") + '" data-action="toggle-hide-answer" aria-label="错题重做隐藏答案"></button></div></div>' +

      '<div class="card card-pad"><div class="card-head"><h3>数据备份</h3><small>建议每周一次</small></div>' +
      '<div class="setting-row"><div class="setting-copy"><strong>导出学习记录</strong><small>最近备份：' + App.esc(lastBackup) + "</small></div>" +
      '<button class="btn" data-action="export">' + App.icon("download", 16) + " 导出</button></div>" +
      '<div class="setting-row"><div class="setting-copy"><strong>分享到另一台</strong><small>没有电脑时，用微信 / QQ / 快传发送</small></div>' +
      '<button class="btn" data-action="share">' + App.icon("upload", 16) + " 分享备份</button></div>" +
      '<div class="setting-row"><div class="setting-copy"><strong>恢复备份</strong><small>会覆盖当前学习记录</small></div>' +
      '<button class="btn" data-action="import">' + App.icon("upload", 16) + " 选择文件</button>" +
      '<input id="importFile" type="file" accept="application/json,.json" class="hidden"></div>' +
      '<div class="setting-row"><div class="setting-copy"><strong>合并备份</strong><small>保留两台设备各自的记录</small></div>' +
      '<button class="btn" data-action="import-merge">' + App.icon("upload", 16) + " 合并导入</button>" +
      '<input id="importMergeFile" type="file" accept="application/json,.json" class="hidden"></div>' +
      '<div class="setting-row"><div class="setting-copy"><strong>清空记录</strong><small>不可撤销，题库不受影响</small></div>' +
      '<button class="btn btn-danger" data-action="reset">清空</button></div></div></div>' +

      (function () {
        const cloud = s.cloud || {};
        const lastCloud = cloud.lastAt ? App.relative(cloud.lastAt) : "还没有同步过";
        return '<div class="card card-pad mt-16"><div class="card-head"><h3>云端同步</h3><small>GitHub 私密 Gist</small></div>' +
          '<div class="setting-row"><div class="setting-copy"><strong>GitHub Token</strong><small>只需 gist 权限，只保存在本机</small></div>' +
          '<input class="ai-input" type="password" data-cloud-field="token" value="' + App.esc(cloud.token || "") + '" placeholder="ghp_... 或 github_pat_..."></div>' +
          '<div class="setting-row"><div class="setting-copy"><strong>Gist ID</strong><small>创建后自动填入，两台设备填同一个</small></div>' +
          '<input class="ai-input" data-cloud-field="gistId" value="' + App.esc(cloud.gistId || "") + '" placeholder="创建后自动填入"></div>' +
          '<div class="setting-row"><div class="setting-copy"><strong>云端存档</strong><small>最近同步：' + App.esc(lastCloud) + "</small></div>" +
          '<button class="btn" data-action="cloud-create">创建</button></div>' +
          '<div class="setting-row"><div class="setting-copy"><strong>立即同步</strong><small>拉取云端并合并，再上传本机</small></div>' +
          '<button class="btn btn-primary" data-action="cloud-sync">同步</button></div>' +
          '<div class="setting-row"><div class="setting-copy"><strong>连接测试 / 复制 ID</strong><small>另一台设备填同一个 Gist ID</small></div>' +
          '<button class="btn" data-action="cloud-test">测试</button> <button class="btn" data-action="cloud-copy">复制 ID</button></div>' +
          '<div class="setting-row"><div class="setting-copy"><strong>打开应用时自动同步</strong><small>连网时自动拉取合并</small></div>' +
          '<button class="switch ' + (cloud.auto ? "on" : "") + '" data-action="cloud-auto" aria-label="打开应用时自动同步"></button></div>' +
          '<div class="ai-note" id="cloudStatus">Token 创建：<a href="https://github.com/settings/tokens/new?scopes=gist" target="_blank" rel="noopener">github.com/settings/tokens/new?scopes=gist</a>（勾选 gist）。Token 只保存在本机；两台设备各建一个，填同一个 Gist ID。私密 Gist 不公开列出，但拿到链接的人仍可查看，不要放敏感内容。</div></div>';
      })() +

      (function () {
        const sync = s.sync || {};
        const last = sync.lastAt ? App.relative(sync.lastAt) : "还没有同步过";
        const syncHint = location.protocol === "file:"
          ? "当前是本地文件打开。先点“测试连接”；若失败，改用电脑窗口里的 http://电脑IP:8765 打开应用再同步。"
          : "地址填电脑窗口里“手机/平板”那一行，不要照抄示例。";
        return '<div class="card card-pad mt-16"><div class="card-head"><h3>手机 / 平板同步</h3><small>局域网</small></div>' +
          '<div class="setting-row"><div class="setting-copy"><strong>电脑同步地址</strong><small>以同步服务窗口显示为准</small></div>' +
          '<input class="ai-input" data-sync-field="url" value="' + App.esc(sync.url || "") + '" placeholder="http://192.168.x.x:8765"></div>' +
          '<div class="setting-row"><div class="setting-copy"><strong>同步码</strong><small>两台设备填一致，默认 408</small></div>' +
          '<input class="ai-input" data-sync-field="token" value="' + App.esc(sync.token || "408") + '" placeholder="408" style="max-width:120px"></div>' +
          '<div class="setting-row"><div class="setting-copy"><strong>立即同步</strong><small>最近同步：' + App.esc(last) + "</small></div>" +
          '<button class="btn btn-primary" data-action="sync-now">同步</button></div>' +
          '<div class="setting-row"><div class="setting-copy"><strong>连接测试</strong><small>先确认手机能连到电脑</small></div>' +
          '<button class="btn" data-action="sync-test">测试连接</button></div>' +
          '<div class="ai-note" id="syncStatus">' + App.esc(syncHint) + '</div>' +
          '<div class="ai-note">没有电脑：用上方“分享备份”发到另一台，再点“合并导入”；两边各做一次即可合并。安卓手机也可安装 Termux，运行 sync_server.py 当同步服务。</div>' +
          '<div class="ai-note">两台设备连同一 WiFi。同步会合并 408 与政治两套题库的错题、笔记、收藏、草稿和模考记录；两套题库的统计各自独立。AI Key、外观等本机设置不会同步。</div></div>';
      })() +

      '<div class="card card-pad mt-16"><div class="card-head"><h3>AI 答疑（可选）</h3><small>OpenAI 兼容接口</small></div>' +
      '<div class="setting-row"><div class="setting-copy"><strong>服务预设</strong><small>选择后自动填入接口地址和模型</small></div>' +
      '<select class="select" data-ai-preset>' + Object.keys(App.aiPresets).map(function (key) {
        const p = App.aiPresets[key];
        return '<option value="' + key + '"' + (s.ai.preset === key ? " selected" : "") + ">" + App.esc(p.name) + "</option>";
      }).join("") + "</select></div>" +
      '<div class="setting-row"><div class="setting-copy"><strong>接口地址</strong><small>OpenAI 兼容地址，通常以 /v1 结尾</small></div>' +
      '<input class="ai-input" data-ai-field="baseUrl" value="' + App.esc(s.ai.baseUrl) + '" placeholder="https://api.deepseek.com/v1"></div>' +
      '<div class="setting-row"><div class="setting-copy"><strong>模型名称</strong><small>按服务商文档填写</small></div>' +
      '<input class="ai-input" data-ai-field="model" value="' + App.esc(s.ai.model) + '" placeholder="deepseek-chat"></div>' +
      '<div class="setting-row"><div class="setting-copy"><strong>API Key</strong><small>只保存在本机浏览器，不会上传到别处</small></div>' +
      '<input class="ai-input" type="password" data-ai-field="key" value="' + App.esc(s.ai.key) + '" placeholder="sk-..."></div>' +
      '<div class="setting-row"><div class="setting-copy"><strong>连接测试</strong><small>保存后发一条测试消息</small></div>' +
      '<button class="btn" data-action="ai-test">测试连接</button></div>' +
      '<div class="ai-note">浏览器会直接请求你填写的接口。若服务商不允许跨域，可改用支持 CORS 的代理地址；公用设备不建议保存 Key。答题页右下角的 AI 按钮可随时提问。</div></div>' +

      '<div class="card card-pad mt-16"><div class="card-head"><h3>使用说明</h3><small>vivo Pad2 离线使用</small></div>' +
      '<div class="setting-copy" style="line-height:1.9;font-size:12.5px;color:var(--muted)">' +
      "<p style=\"margin:0\">1. 把整个“408刷题”文件夹复制到平板（U 盘、文件管理器或电脑传输均可）。</p>" +
      "<p style=\"margin:6px 0 0\">2. 用 Chrome 或 Edge 打开文件夹里的 index.html，不要用微信内置浏览器。</p>" +
      "<p style=\"margin:6px 0 0\">3. 浏览器菜单里选“添加到主屏幕”，以后像 App 一样打开。</p>" +
      "<p style=\"margin:6px 0 0\">4. 首次使用建议先做几题，再导出一次备份，确认存储正常。</p>" +
      "<p style=\"margin:6px 0 0\">5. 清除浏览器数据会丢失学习记录；换设备前先导出，在新设备导入。</p>" +
      "</div></div>" +

      '<div class="card card-pad mt-16"><div class="card-head"><h3>题库信息</h3></div>' +
      '<div class="meta-row"><span>题目总数</span><strong>' + App.questions.length + " 题</strong></div>" +
      '<div class="meta-row"><span>科目</span><strong>数据结构 · 计组 · 操作系统 · 计网</strong></div>' +
      '<div class="meta-row"><span>题型</span><strong>单项选择题</strong></div>' +
      '<div class="meta-row"><span>数据版本</span><strong>v' + (App.BANK.version || 1) + " · " + (App.BANK.generated || "") + "</strong></div>" +
      '<div class="meta-row"><span>版权说明</span><strong>仅个人学习使用，请勿传播</strong></div></div>' +
      "</div>"
    );
  };
})();
