/* ============ PhoneBoss AI 进销存 ============ */
(function () {
  'use strict';

  var STORE_KEY = 'phoneboss_data_v1';
  var AI_KEY = 'phoneboss_aikey';

  /* ---------- 数据 ---------- */
  var db = { goods: [], inLogs: [], outLogs: [] };

  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        var d = JSON.parse(raw);
        db.goods = d.goods || [];
        db.inLogs = d.inLogs || [];
        db.outLogs = d.outLogs || [];
      }
    } catch (e) { console.warn('读取失败', e); }
  }

  function save() {
    localStorage.setItem(STORE_KEY, JSON.stringify(db));
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function today() {
    var d = new Date();
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }

  function money(n) {
    return '¥' + (Number(n) || 0).toFixed(2);
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------- 业务计算 ---------- */
  function stockOf(id) {
    var g = db.goods.find(function (x) { return x.id === id; });
    return g ? g.stock : 0;
  }

  function calcStats() {
    var t = today();
    var cost = 0, income = 0, qty = 0;
    var todayIncome = 0, todayQty = 0;

    db.outLogs.forEach(function (l) {
      var g = db.goods.find(function (x) { return x.id === l.gid; });
      var c = g ? g.cost : 0;
      income += l.price * l.qty;
      cost += c * l.qty;
      qty += l.qty;
      if (l.date === t) { todayIncome += l.price * l.qty; todayQty += l.qty; }
    });

    var stockCost = 0, stockQty = 0;
    db.goods.forEach(function (g) {
      stockCost += g.cost * g.stock;
      stockQty += g.stock;
    });

    return {
      income: income, cost: cost, profit: income - cost,
      rate: income > 0 ? ((income - cost) / income * 100) : 0,
      qty: qty, stockCost: stockCost, stockQty: stockQty,
      todayIncome: todayIncome, todayQty: todayQty
    };
  }

  /* ---------- 样式 ---------- */
  function injectCSS() {
    if (document.getElementById('pb-css')) return;
    var css = [
      '*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}',
      'body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;',
      'background:#0f172a;color:#e2e8f0;padding-bottom:70px}',
      '.pb-hd{position:sticky;top:0;z-index:20;background:#1e293b;padding:14px 16px;',
      'display:flex;justify-content:space-between;align-items:center;box-shadow:0 2px 10px rgba(0,0,0,.3)}',
      '.pb-hd h1{margin:0;font-size:17px;font-weight:600}',
      '.pb-hd .dt{font-size:11px;color:#94a3b8}',
      '.pb-wrap{padding:12px}',
      '.pb-card{background:#1e293b;border-radius:14px;padding:14px;margin-bottom:12px}',
      '.pb-ttl{font-size:14px;font-weight:600;margin:0 0 10px;color:#f1f5f9;',
      'display:flex;justify-content:space-between;align-items:center}',
      '.pb-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
      '.pb-kpi{background:#0f172a;border-radius:12px;padding:12px}',
      '.pb-kpi .k{font-size:11px;color:#94a3b8}',
      '.pb-kpi .v{font-size:19px;font-weight:700;margin-top:4px;color:#38bdf8}',
      '.pb-kpi.g .v{color:#4ade80}.pb-kpi.r .v{color:#f87171}.pb-kpi.y .v{color:#facc15}',
      'input,select,textarea{width:100%;padding:11px;border-radius:10px;border:1px solid #334155;',
      'background:#0f172a;color:#e2e8f0;font-size:15px;margin-bottom:10px}',
      'input:focus,select:focus{outline:none;border-color:#38bdf8}',
      'label{font-size:12px;color:#94a3b8;display:block;margin-bottom:4px}',
      '.pb-btn{width:100%;padding:13px;border:none;border-radius:12px;font-size:15px;',
      'font-weight:600;background:#38bdf8;color:#0f172a}',
      '.pb-btn.g{background:#4ade80}.pb-btn.r{background:#f87171;color:#fff}',
      '.pb-btn.s{background:#334155;color:#e2e8f0}.pb-btn.y{background:#facc15}',
      '.pb-btn:active{transform:scale(.98)}',
      '.pb-row{display:flex;justify-content:space-between;align-items:center;',
      'padding:11px 0;border-bottom:1px solid #293548}',
      '.pb-row:last-child{border:none}',
      '.pb-row .nm{font-size:14px;font-weight:500}',
      '.pb-row .sb{font-size:11px;color:#94a3b8;margin-top:2px}',
      '.pb-tag{font-size:10px;padding:2px 7px;border-radius:20px;background:#334155;margin-left:6px}',
      '.pb-tag.warn{background:#f87171;color:#fff}',
      '.pb-tag.ok{background:#166534}',
      '.pb-nav{position:fixed;bottom:0;left:0;right:0;z-index:30;background:#1e293b;',
      'display:flex;border-top:1px solid #334155;padding-bottom:env(safe-area-inset-bottom)}',
      '.pb-nav button{flex:1;background:none;border:none;color:#94a3b8;padding:9px 0;',
      'font-size:11px;display:flex;flex-direction:column;align-items:center;gap:2px}',
      '.pb-nav button.on{color:#38bdf8}',
      '.pb-nav button .ic{font-size:19px}',
      '.pb-page{display:none}.pb-page.on{display:block}',
      '.pb-empty{text-align:center;color:#64748b;padding:30px 0;font-size:13px}',
      '.pb-ai{background:#0f172a;border-radius:12px;padding:12px;font-size:13px;',
      'line-height:1.8;white-space:pre-wrap;max-height:340px;overflow:auto}',
      '.pb-fab{position:fixed;right:16px;bottom:80px;width:52px;height:52px;border-radius:50%;',
      'background:#38bdf8;color:#0f172a;font-size:26px;border:none;box-shadow:0 4px 14px rgba(0,0,0,.4);z-index:25}',
      '.pb-mask{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:40;display:none;',
      'align-items:flex-end}',
      '.pb-mask.on{display:flex}',
      '.pb-sh{background:#1e293b;width:100%;border-radius:18px 18px 0 0;padding:18px;',
      'max-height:88vh;overflow:auto}',
      '.pb-sh h3{margin:0 0 14px;font-size:16px}',
      '.pb-x{float:right;background:none;border:none;color:#94a3b8;font-size:22px;padding:0 6px}',
      '.pb-toast{position:fixed;top:70px;left:50%;transform:translateX(-50%);z-index:99;',
      'background:#334155;color:#fff;padding:10px 18px;border-radius:24px;font-size:13px;display:none}'
    ].join('\n');
    var s = document.createElement('style');
    s.id = 'pb-css'; s.textContent = css;
    document.head.appendChild(s);
  }

  /* ---------- 界面骨架 ---------- */
  function renderShell() {
    var app = document.getElementById('app') || document.body;
    app.innerHTML = [
      '<div class="pb-hd"><div><h1>📱 PhoneBoss AI</h1>',
      '<div class="dt" id="pb-date"></div></div>',
      '<button class="pb-btn s" style="width:auto;padding:7px 12px;font-size:12px" onclick="PB.exportData()">备份</button></div>',
      '<div class="pb-wrap">',
      '<div class="pb-page on" id="pg-home"></div>',
      '<div class="pb-page" id="pg-goods"></div>',
      '<div class="pb-page" id="pg-in"></div>',
      '<div class="pb-page" id="pg-out"></div>',
      '<div class="pb-page" id="pg-ai"></div>',
      '</div>',
      '<button class="pb-fab" onclick="PB.quickAdd()">＋</button>',
      '<nav class="pb-nav">',
      '<button data-p="home" class="on"><span class="ic">📊</span>概览</button>',
      '<button data-p="goods"><span class="ic">📦</span>商品</button>',
      '<button data-p="in"><span class="ic">📥</span>进货</button>',
      '<button data-p="out"><span class="ic">📤</span>销售</button>',
      '<button data-p="ai"><span class="ic">🤖</span>AI</button>',
      '</nav>',
      '<div class="pb-mask" id="pb-mask"><div class="pb-sh" id="pb-sheet"></div></div>',
      '<div class="pb-toast" id="pb-toast"></div>'
    ].join('');

    document.getElementById('pb-date').textContent = today();

    document.querySelectorAll('.pb-nav button').forEach(function (b) {
      b.onclick = function () {
        document.querySelectorAll('.pb-nav button').forEach(function (x) { x.classList.remove('on'); });
        document.querySelectorAll('.pb-page').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        document.getElementById('pg-' + b.dataset.p).classList.add('on');
        renderPage(b.dataset.p);
      };
    });
  }

  function toast(msg) {
    var t = document.getElementById('pb-toast');
    t.textContent = msg; t.style.display = 'block';
    clearTimeout(t._t);
    t._t = setTimeout(function () { t.style.display = 'none'; }, 1800);
  }

  function openSheet(html) {
    document.getElementById('pb-sheet').innerHTML = html;
    document.getElementById('pb-mask').classList.add('on');
  }
  function closeSheet() {
    document.getElementById('pb-mask').classList.remove('on');
  }

  /* ---------- 各页面 ---------- */
  function renderPage(p) {
    if (p === 'home') renderHome();
    if (p === 'goods') renderGoods();
    if (p === 'in') renderIn();
    if (p === 'out') renderOut();
    if (p === 'ai') renderAI();
  }

  /* 概览 */
  function renderHome() {
    var s = calcStats();
    var low = db.goods.filter(function (g) { return g.stock <= (g.warn || 5); });
    document.getElementById('pg-home').innerHTML = [
      '<div class="pb-card"><div class="pb-ttl">今日经营</div><div class="pb-grid">',
      '<div class="pb-kpi g"><div class="k">今日营收</div><div class="v">' + money(s.todayIncome) + '</div></div>',
      '<div class="pb-kpi"><div class="k">今日销量</div><div class="v">' + s.todayQty + ' 件</div></div>',
      '</div></div>',
      '<div class="pb-card"><div class="pb-ttl">累计统计</div><div class="pb-grid">',
      '<div class="pb-kpi"><div class="k">总营收</div><div class="v">' + money(s.income) + '</div></div>',
      '<div class="pb-kpi y"><div class="k">总利润</div><div class="v">' + money(s.profit) + '</div></div>',
      '<div class="pb-kpi ' + (s.rate >= 20 ? 'g' : 'r') + '"><div class="k">利润率</div><div class="v">' + s.rate.toFixed(1) + '%</div></div>',
      '<div class="pb-kpi"><div class="k">总销量</div><div class="v">' + s.qty + ' 件</div></div>',
      '</div></div>',
      '<div class="pb-card"><div class="pb-ttl">库存状况</div><div class="pb-grid">',
      '<div class="pb-kpi"><div class="k">库存件数</div><div class="v">' + s.stockQty + '</div></div>',
      '<div class="pb-kpi"><div class="k">库存成本</div><div class="v">' + money(s.stockCost) + '</div></div>',
      '</div></div>',
      low.length ? ('<div class="pb-card"><div class="pb-ttl">⚠️ 库存预警 (' + low.length + ')</div>' +
        low.map(function (g) {
          return '<div class="pb-row"><div><div class="nm">' + esc(g.name) + '</div>',
            '<div class="sb">剩余 ' + g.stock + ' 件</div></div>',
            '<span class="pb-tag warn">补货</span></div>';
        }).join('') + '</div>') : ''
    ].join('');
  }

  /* 商品 */
  function renderGoods(kw) {
    var list = db.goods.filter(function (g) {
      return !kw || g.name.toLowerCase().indexOf(kw.toLowerCase()) >= 0;
    });
    document.getElementById('pg-goods').innerHTML = [
      '<div class="pb-card">',
      '<input placeholder="🔍 搜索商品..." id="pb-search" value="' + esc(kw || '') + '">',
      '<button class="pb-btn" onclick="PB.editGoods()">＋ 添加商品</button>',
      '</div>',
      '<div class="pb-card"><div class="pb-ttl">商品列表 (' + list.length + ')</div>',
      list.length ? list.map(function (g) {
        var warn = g.stock <= (g.warn || 5);
        return '<div class="pb-row"><div><div class="nm">' + esc(g.name) +
          (warn ? '<span class="pb-tag warn">缺货</span>' : '<span class="pb-tag ok">正常</span>') +
          '</div><div class="sb">成本 ' + money(g.cost) + ' · 售价 ' + money(g.price) +
          ' · 库存 ' + g.stock + '</div></div>',
          '<div><button class="pb-btn s" style="width:auto;padding:6px 10px;font-size:12px" onclick="PB.editGoods(\'' + g.id + '\')">改</button> ',
          '<button class="pb-btn r" style="width:auto;padding:6px 10px;font-size:12px" onclick="PB.delGoods(\'' + g.id + '\')">删</button></div></div>';
      }).join('') : '<div class="pb-empty">还没有商品，点上面添加</div>',
      '</div>'
    ].join('');
    document.getElementById('pb-search').oninput = function () { renderGoods(this.value); };
  }

  /* 进货记录 */
  function renderIn() {
    var logs = db.inLogs.slice().reverse();
    document.getElementById('pg-in').innerHTML = [
      '<div class="pb-card"><div class="pb-ttl">📥 录入进货</div>',
      goodsSelect('in-gid'),
      '<label>数量</label><input type="number" id="in-qty" placeholder="0" inputmode="numeric">',
      '<label>进货单价（成本）</label><input type="number" id="in-cost" placeholder="0.00" step="0.01" inputmode="decimal">',
      '<label>日期</label><input type="date" id="in-date" value="' + today() + '">',
      '<button class="pb-btn g" onclick="PB.addIn()">确认进货</button></div>',
      '<div class="pb-card"><div class="pb-ttl">进货记录 (' + logs.length + ')</div>',
      logs.length ? logs.slice(0, 30).map(function (l) {
        var g = db.goods.find(function (x) { return x.id === l.gid; });
        return '<div class="pb-row"><div><div class="nm">' + esc(g ? g.name : '已删除') + '</div>',
          '<div class="sb">' + l.date + ' · ' + l.qty + ' 件 · ' + money(l.cost * l.qty) + '</div></div></div>';
      }).join('') : '<div class="pb-empty">暂无记录</div>',
      '</div>'
    ].join('');
  }

  /* 销售记录 */
  function renderOut() {
    var logs = db.outLogs.slice().reverse();
    document.getElementById('pg-out').innerHTML = [
      '<div class="pb-card"><div class="pb-ttl">📤 录入销售</div>',
      goodsSelect('out-gid'),
      '<label>数量</label><input type="number" id="out-qty" placeholder="0" inputmode="numeric">',
      '<label>成交单价</label><input type="number" id="out-price" placeholder="0.00" step="0.01" inputmode="decimal">',
      '<label>日期</label><input type="date" id="out-date" value="' + today() + '">',
      '<button class="pb-btn" onclick="PB.addOut()">确认销售</button></div>',
      '<div class="pb-card"><div class="pb-ttl">销售记录 (' + logs.length + ')</div>',
      logs.length ? logs.slice(0, 30).map(function (l) {
        var g = db.goods.find(function (x) { return x.id === l.gid; });
        var c = g ? g.cost : 0;
        return '<div class="pb-row"><div><div class="nm">' + esc(g ? g.name : '已删除') + '</div>',
          '<div class="sb">' + l.date + ' · ' + l.qty + ' 件 · 营收 ' + money(l.price * l.qty) +
          ' · 利润 ' + money((l.price - c) * l.qty) + '</div></div></div>';
      }).join('') : '<div class="pb-empty">暂无记录</div>',
      '</div>'
    ].join('');
  }

  function goodsSelect(id) {
    var opts = db.goods.map(function (g) {
      return '<option value="' + g.id + '">' + esc(g.name) + '（库存' + g.stock + '）</option>';
    }).join('');
    return '<label>选择商品</label><select id="' + id + '">' +
      (opts || '<option value="">请先添加商品</option>') + '</select>';
  }

  /* ---------- 商品增删改 ---------- */
  function editGoods(id) {
    var g = id ? db.goods.find(function (x) { return x.id === id; }) : null;
    openSheet([
      '<button class="pb-x" onclick="PB.close()">×</button>',
      '<h3>' + (g ? '编辑商品' : '添加商品') + '</h3>',
      '<label>商品名称 *</label><input id="f-name" value="' + esc(g ? g.name : '') + '" placeholder="如：iPhone 15 手机壳">',
      '<label>分类</label><input id="f-cat" value="' + esc(g ? g.cat : '') + '" placeholder="如：手机壳 / 数据线">',
      '<label>进货成本 *</label><input type="number" id="f-cost" step="0.01" inputmode="decimal" value="' + (g ? g.cost : '') + '" placeholder="0.00">',
      '<label>销售价 *</label><input type="number" id="f-price" step="0.01" inputmode="decimal" value="' + (g ? g.price : '') + '" placeholder="0.00">',
      '<label>当前库存</label><input type="number" id="f-stock" inputmode="numeric" value="' + (g ? g.stock : 0) + '">',
      '<label>预警库存（低于此数提醒）</label><input type="number" id="f-warn" inputmode="numeric" value="' + (g ? g.warn : 5) + '">',
      '<label>备注</label><textarea id="f-note" rows="2">' + esc(g ? g.note : '') + '</textarea>',
      '<button class="pb-btn g" onclick="PB.saveGoods(\'' + (id || '') + '\')">保存</button>'
    ].join(''));
  }

  function saveGoods(id) {
    var name = document.getElementById('f-name').value.trim();
    var cost = parseFloat(document.getElementById('f-cost').value) || 0;
    var price = parseFloat(document.getElementById('f-price').value) || 0;
    if (!name) return toast('请填写商品名称');
    if (price <= 0) return toast('请填写销售价');

    var data = {
      name: name,
      cat: document.getElementById('f-cat').value.trim(),
      cost: cost, price: price,
      stock: parseInt(document.getElementById('f-stock').value) || 0,
      warn: parseInt(document.getElementById('f-warn').value) || 5,
      note: document.getElementById('f-note').value.trim()
    };

    if (id) {
      var g = db.goods.find(function (x) { return x.id === id; });
      Object.assign(g, data);
      toast('已修改');
    } else {
      data.id = uid();
      data.created = today();
      db.goods.push(data);
      toast('已添加');
    }
    save(); closeSheet(); renderGoods();
  }

  function delGoods(id) {
    if (!confirm('确定删除这个商品？相关记录会保留但无法显示名称。')) return;
    db.goods = db.goods.filter(function (x) { return x.id !== id; });
    save(); renderGoods(); toast('已删除');
  }

  /* ---------- 进货 / 销售 ---------- */
  function addIn() {
    var gid = document.getElementById('in-gid').value;
    var qty = parseInt(document.getElementById('in-qty').value) || 0;
    var cost = parseFloat(document.getElementById('in-cost').value) || 0;
    var date = document.getElementById('in-date').value || today();
    if (!gid) return toast('请先添加商品');
    if (qty <= 0) return toast('请填写数量');

    var g = db.goods.find(function (x) { return x.id === gid; });
    if (cost > 0) g.cost = cost;
    g.stock += qty;
    db.inLogs.push({ id: uid(), gid: gid, qty: qty, cost: g.cost, date: date });
    save(); renderIn(); toast('进货成功，库存 +' + qty);
  }

  function addOut() {
    var gid = document.getElementById('out-gid').value;
    var qty = parseInt(document.getElementById('out-qty').value) || 0;
    var price = parseFloat(document.getElementById('out-price').value) || 0;
    var date = document.getElementById('out-date').value || today();
    if (!gid) return toast('请先添加商品');
    if (qty <= 0) return toast('请填写数量');
    if (price <= 0) return toast('请填写成交价');

    var g = db.goods.find(function (x) { return x.id === gid; });
    if (g.stock < qty) {
      if (!confirm('库存只有 ' + g.stock + ' 件，仍要记录吗？')) return;
    }
    g.stock = Math.max(0, g.stock - qty);
    db.outLogs.push({ id: uid(), gid: gid, qty: qty, price: price, date: date });
    save(); renderOut(); toast('销售成功，利润 ' + money((price - g.cost) * qty));
  }

  /* ---------- 快捷添加 ---------- */
  function quickAdd() {
    var p = document.querySelector('.pb-nav button.on').dataset.p;
    if (p === 'goods') editGoods();
    else if (p === 'in') document.getElementById('in-qty').focus();
    else if (p === 'out') document.getElementById('out-qty').focus();
    else editGoods();
  }

  /* ---------- AI 分析 ---------- */
  function renderAI() {
    var key = localStorage.getItem(AI_KEY) || '';
    document.getElementById('pg-ai').innerHTML = [
      '<div class="pb-card"><div class="pb-ttl">🤖 AI 经营分析</div>',
      '<label>API Key（DeepSeek / 通义 / OpenAI 兼容接口）</label>',
      '<input type="password" id="ai-key" value="' + esc(key) + '" placeholder="sk-...">',
      '<label>接口地址</label>',
      '<input id="ai-url" value="' + esc(localStorage.getItem('phoneboss_aiurl') || 'https://api.deepseek.com/chat/completions') + '">',
      '<label>模型</label>',
      '<input id="ai-model" value="' + esc(localStorage.getItem('phoneboss_aimodel') || 'deepseek-chat') + '">',
      '<button class="pb-btn y" onclick="PB.runAI()">🚀 生成经营分析</button>',
      '</div>',
      '<div class="pb-card"><div class="pb-ttl">分析结果</div>',
      '<div class="pb-ai" id="ai-out">点击上面按钮，AI 会根据你的库存、销量、利润给出建议。</div></div>',
      '<div class="pb-card"><div class="pb-ttl">数据管理</div>',
      '<button class="pb-btn s" onclick="PB.exportData()">📤 导出备份</button>',
      '<div style="height:8px"></div>',
      '<button class="pb-btn s" onclick="document.getElementById(\'imp\').click()">📥 导入备份</button>',
      '<input type="file" id="imp" accept=".json" style="display:none" onchange="PB.importData(this)">',
      '<div style="height:8px"></div>',
      '<button class="pb-btn r" onclick="PB.resetAll()">🗑 清空所有数据</button></div>'
    ].join('');
  }

  function buildPrompt() {
    var s = calcStats();
    var lines = db.goods.map(function (g) {
      var sold = db.outLogs.filter(function (l) { return l.gid === g.id; })
        .reduce(function (a, l) { return a + l.qty; }, 0);
      return '- ' + g.name + '｜成本' + g.cost + '｜售价' + g.price +
        '｜库存' + g.stock + '｜累计售出' + sold + '件';
    }).join('\n');

    return '我经营一家手机配件店，请根据以下数据给出经营建议：\n\n' +
      '【整体数据】\n' +
      '总营收：' + s.income.toFixed(2) + '元\n' +
      '总成本：' + s.cost.toFixed(2) + '元\n' +
      '总利润：' + s.profit.toFixed(2) + '元\n' +
      '利润率：' + s.rate.toFixed(1) + '%\n' +
      '库存件数：' + s.stockQty + '件，占用资金' + s.stockCost.toFixed(2) + '元\n' +
      '今日营收：' + s.todayIncome.toFixed(2) + '元\n\n' +
      '【商品明细】\n' + lines + '\n\n' +
      '请用中文，分点回答，包含：\n' +
      '1. 哪些商品该补货，建议补多少\n' +
      '2. 哪些商品滞销，如何处理\n' +
      '3. 定价是否合理，如何调整\n' +
      '4. 资金占用问题\n' +
      '5. 下一步经营重点\n' +
      '要求具体、可执行，不要空话。';
  }

  function runAI() {
    var key = document.getElementById('ai-key').value.trim();
    var url = document.getElementById('ai-url').value.trim();
    var model = document.getElementById('ai-model').value.trim();
    var out = document.getElementById('ai-out');

    if (!key) { toast('请填写 API Key'); return; }
    localStorage.setItem(AI_KEY, key);
    localStorage.setItem('phoneboss_aiurl', url);
    localStorage.setItem('phoneboss_aimodel', model);

    out.textContent = '⏳ 正在分析，请稍候...';

    fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + key
      },
      body: JSON.stringify({
        model: model,
        messages: [
          { role: 'system', content: '你是一位经验丰富的手机配件零售店经营顾问，擅长进销存管理和利润优化。回答要具体、可执行。' },
          { role: 'user', content: buildPrompt() }
        ],
        temperature: 0.7
      })
    })
      .then(function (r) {
        if (!r.ok) return r.text().then(function (t) { throw new Error('HTTP ' + r.status + ' ' + t.slice(0, 200)); });
        return r.json();
      })
      .then(function (d) {
        var txt = d.choices && d.choices[0] && d.choices[0].message
          ? d.choices[0].message.content : JSON.stringify(d);
        out.textContent = txt;
      })
      .catch(function (e) {
        out.textContent = '❌ 请求失败：' + e.message + '\n\n请检查 API Key 和接口地址是否正确。';
      });
  }

  /* ---------- 备份 ---------- */
  function exportData() {
    var blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'PhoneBoss备份_' + today() + '.json';
    a.click();
    toast('已导出');
  }

  function importData(input) {
    var f = input.files[0];
    if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var d = JSON.parse(r.result);
        db.goods = d.goods || [];
        db.inLogs = d.inLogs || [];
        db.outLogs = d.outLogs || [];
        save(); renderHome(); toast('导入成功');
      } catch (e) { toast('文件格式错误'); }
    };
    r.readAsText(f);
  }

  function resetAll() {
    if (!confirm('确定清空所有数据？此操作不可恢复，建议先导出备份！')) return;
    if (!confirm('再次确认：真的要全部删除吗？')) return;
    db = { goods: [], inLogs: [], outLogs: [] };
    save(); renderHome(); toast('已清空');
  }

  /* ---------- 启动 ---------- */
  function init() {
    injectCSS();
    load();
    renderShell();
    renderHome();

    document.getElementById('pb-mask').addEventListener('click', function (e) {
      if (e.target === this) closeSheet();
    });

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    }
  }

  window.PB = {
    editGoods: editGoods, saveGoods: saveGoods, delGoods: delGoods,
    addIn: addIn, addOut: addOut, quickAdd: quickAdd,
    runAI: runAI, exportData: exportData, importData: importData,
    resetAll: resetAll, close: closeSheet
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else { init(); }
})();
