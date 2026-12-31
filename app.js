(function () {
  'use strict';

  var $ = function (selector, root) { return (root || document).querySelector(selector); };
  var $$ = function (selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); };
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var fmt = function (n) { return Number(n).toLocaleString('en-US'); };
  var pad2 = function (n) { return String(n).padStart(2, '0'); };
  function esc(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function focusEl(el) {
    if (!el || typeof el.focus !== 'function') return;
    try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) {} }
  }

  /* ============================================================
     Count-up numbers (replayed whenever a page becomes active)
     ============================================================ */
  function countFormat(el, value) {
    var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
    var useSep = el.getAttribute('data-sep') === '1';
    if (decimals > 0) {
      return useSep
        ? value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
        : value.toFixed(decimals);
    }
    return useSep ? Math.round(value).toLocaleString('en-US') : String(Math.round(value));
  }
  function setCountText(el, text) {
    for (var node = el.firstChild; node; node = node.nextSibling) {
      if (node.nodeType === 3 && node.nodeValue && node.nodeValue.trim() !== '') {
        node.nodeValue = text;
        return;
      }
    }
    el.textContent = text;
  }
  function animateCount(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    if (!isFinite(target)) return;
    if (reduceMotion || exportMode) {
      setCountText(el, countFormat(el, target));
      return;
    }
    if (el.__countRaf) window.cancelAnimationFrame(el.__countRaf);
    var duration = target >= 10000 ? 1280 : (target >= 100 ? 1080 : 880);
    var start = null;
    setCountText(el, countFormat(el, 0));
    function frame(now) {
      if (start === null) start = now;
      var p = Math.min(1, (now - start) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      if (p < 1) {
        setCountText(el, countFormat(el, target * eased));
        el.__countRaf = window.requestAnimationFrame(frame);
      } else {
        el.__countRaf = null;
        setCountText(el, countFormat(el, target));
      }
    }
    el.__countRaf = window.requestAnimationFrame(frame);
  }
  function animateCountersIn(root) {
    if (!root) return;
    $$('[data-count]', root).forEach(animateCount);
  }

  /* ============================================================
     Data
     ============================================================ */
  var CHAPTER_NAMES = {
    '01': '关于我们',
    '02': '年度数据概览',
    '03': '馆藏资源地图',
    '04': '流通数据仪表盘',
    '05': '年度最受欢迎图书',
    '06': '年度借阅之星',
    '07': '阅读推广活动矩阵',
    '08': '十二个主题月阅读活动',
    '09': '美育空间利用',
    '10': '美育读书会',
    '11': '年度服务亮点',
    '12': '年度荣誉',
    '13': '未来期冀'
  };

  var COLLECTION = {
    total: {
      key: 'total',
      label: '馆藏总量',
      total: 209951,
      centerLabel: '册·馆藏总量',
      facts: ['126,465种', '209,951册'],
      items: [
        { key: 'preschool', name: '幼儿部', count: 10415, pct: 4.96, color: '#e65b83' },
        { key: 'primary', name: '小学部', count: 54078, pct: 25.76, color: '#f2c347' },
        { key: 'middle', name: '初中部', count: 48343, pct: 23.03, color: '#5eb7a3' },
        { key: 'high', name: '高中部', count: 97115, pct: 46.26, color: '#3197d8' }
      ]
    },
    added: {
      key: 'added',
      label: '2025新增',
      total: 20003,
      centerLabel: '册·2025新增',
      facts: ['9,675种', '20,003册', '生均4.63册'],
      items: [
        { key: 'small', name: '小幼部', count: 4171, pct: 20.85, color: '#f2c347' },
        { key: 'middle', name: '初中部', count: 9428, pct: 47.13, color: '#5eb7a3' },
        { key: 'high', name: '高中部', count: 6404, pct: 32.02, color: '#3197d8' }
      ]
    }
  };

  var CIRC_MONTHS = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
  var CIRC = {
    borrow: [315, 743, 1883, 2290, 1975, 1455, 336, 377, 3054, 2148, 2199, 2534],
    return: [1455, 295, 1232, 1985, 1944, 2372, 967, 305, 1964, 1995, 1995, 2443]
  };

  var BOOK_RANKS = {
    total: [
      ['简·爱整本书阅读任务书', 77],
      ['不白吃漫画这就是大中华美食', 62],
      ['化学太好玩', 57],
      ['生物太好玩', 57],
      ['不白吃话山海经2', 52],
      ['钢铁是怎样炼成的整本书阅读任务书', 51],
      ['平凡的世界', 50],
      ['不白吃漫画这就是世界美食', 48],
      ['云边有个小卖部', 44],
      ['吃透中国史·明', 42]
    ],
    primary: [
      ['新疆寻宝记', 41],
      ['海南寻宝记', 39],
      ['江西寻宝记', 39],
      ['广东寻宝记', 38],
      ['澳门寻宝记', 32],
      ['福建寻宝记', 32],
      ['香港寻宝记', 31],
      ['北京寻宝记', 30],
      ['青海寻宝记', 30],
      ['浙江寻宝记', 29]
    ],
    high: [
      ['平凡的世界', 40],
      ['云边有个小卖部', 30],
      ['默读·大结局', 29],
      ['琅琊榜', 24],
      ['福尔摩斯探案全集', 24],
      ['明朝那些事儿·第1部', 24],
      ['鹿鼎记', 22],
      ['许三观卖血记', 22],
      ['默读·Ⅱ', 22],
      ['红楼梦', 21]
    ]
  };
  BOOK_RANKS.middle = BOOK_RANKS.total;

  var STARS = {
    primary: [
      { rank: 1, cls: '五年（4）班', name: '王雅妮', times: 142, books: 138 },
      { rank: 2, cls: '五年（4）班', name: '苏永程', times: 107, books: 105 },
      { rank: 3, cls: '五年（6）班', name: '饶顺', times: 75, books: 62 },
      { rank: 4, cls: '五年（5）班', name: '邓宇恒', times: 72, books: 66 },
      { rank: 5, cls: '四年（1）班', name: '王子宸', times: 66, books: 62 },
      { rank: 6, cls: '五年（6）班', name: '熊梓扬', times: 63, books: 50 },
      { rank: 7, cls: '五年（6）班', name: '叶安琪', times: 61, books: 57 },
      { rank: 8, cls: '五年（4）班', name: '谢一洢', times: 57, books: 56 },
      { rank: 9, cls: '四年（1）班', name: '简思创', times: 55, books: 55 },
      { rank: 10, cls: '三年（4）班', name: '顾一凡', times: 54, books: 51 }
    ],
    middle: [
      { rank: 1, cls: '六年（3）班', name: '徐嘉骐', times: 107, books: 96 },
      { rank: 2, cls: '六年（5）班', name: '蔡翊水', times: 67, books: 61 },
      { rank: 3, cls: '六年（6）班', name: '胡佳远', times: 62, books: 58 },
      { rank: 4, cls: '六年（9）班', name: '林博城', times: 56, books: 56 },
      { rank: 5, cls: '六年（7）班', name: '阮明泽', times: 55, books: 54 },
      { rank: 6, cls: '七年（5）班', name: '杨林鑫', times: 52, books: 37 },
      { rank: 7, cls: '六年（8）班', name: '郭嘉峯', times: 51, books: 51 },
      { rank: 8, cls: '六年（4）班', name: '杜炳乐', times: 48, books: 41 },
      { rank: 9, cls: '六年（7）班', name: '陈劲煜', times: 43, books: 30 },
      { rank: 10, cls: '七年（1）班', name: '王玦权', times: 43, books: 35 }
    ],
    high: [
      { rank: 1, cls: '高二（10）班', name: '宋好', times: 107, books: 96 },
      { rank: 2, cls: '高二（10）班', name: '林子茜', times: 67, books: 61 },
      { rank: 3, cls: '高二（11）班', name: '叶垟', times: 62, books: 58 },
      { rank: 4, cls: '高二（4）班', name: '黄瑜满', times: 56, books: 56 },
      { rank: 5, cls: '高二（10）班', name: '黄林逸翔', times: 55, books: 54 },
      { rank: 6, cls: '高二（5）班', name: '何云菲', times: 56, books: 54 },
      { rank: 7, cls: '高三（13）班', name: '刘开奇', times: 56, books: 47 },
      { rank: 8, cls: '高二（10）班', name: '胡印宸', times: 55, books: 35 },
      { rank: 9, cls: '高三（21）班', name: '陈俊昊', times: 49, books: 44 },
      { rank: 10, cls: '高二（10）班', name: '许雨萱', times: 48, books: 45, tie: true },
      { rank: 10, cls: '高二（10）班', name: '吴屿昕', times: 48, books: 45, tie: true }
    ]
  };

  var MONTH_KEYS = ['03', '04', '05', '06', '09', '10', '11', '12'];
  var MONTH_DATA = {
    '03': {
      month: '3月', theme: '环保月', title: '「植」此青绿 童享自然',
      desc: '3·12植树节主题课程，把春天种进书页里。',
      img: 'assets/month-03.webp', alt: '三月环保月·3·12植树节主题课程',
      tags: ['主题阅读课 8次·240人']
    },
    '04': {
      month: '4月', theme: '阅读月', title: '校长妈妈见面会',
      desc: '校长妈妈走进图书馆，和孩子们在书页间相遇。',
      img: 'assets/month-04.webp', alt: '四月阅读月·校长妈妈见面会',
      tags: ['校长妈妈见面会 50人', '书海寻宝 400人', '航天主题活动 1次·50人']
    },
    '05': {
      month: '5月', theme: '艺术月', title: '气味电影观影活动',
      desc: '当电影有了气味，阅读也有了新的感官入口。',
      img: 'assets/month-05.webp', alt: '五月艺术月·气味电影观影活动',
      tags: ['跨学科合作', '气味电影 8次·240人']
    },
    '06': {
      month: '6月', theme: '感恩月', title: '粽香书韵·艾传千年',
      desc: '端午主题阅读活动，在传统节日里闻到书香。',
      img: 'assets/month-06.webp', alt: '六月感恩月·端午主题阅读活动',
      tags: ['端午主题阅读课 7次·330人']
    },
    '09': {
      month: '9月', theme: '责任月', title: '新生入馆第一课',
      desc: '从认识图书馆开始，开启新学年的阅读地图。',
      img: 'assets/month-09.webp', alt: '九月责任月·新生入馆第一课',
      tags: ['新生入馆第一课 30次·1,200人', '“9·3大阅兵”主题观影 300人']
    },
    '10': {
      month: '10月', theme: '健康月', title: '跃动书香·阅燃活力',
      desc: '图书馆趣味文化运动会，让大脑和身体一起动起来。',
      img: 'assets/month-10.webp', alt: '十月健康月·图书馆趣味文化运动会',
      tags: ['图书馆趣味文化运动会 11次·440人']
    },
    '11': {
      month: '11月', theme: '探究月', title: '以书为舟·驶向星海',
      desc: '八大行星主题阅读活动，带着好奇心走向更远的地方。',
      img: 'assets/month-11.webp', alt: '十一月探究月·八大行星主题阅读活动',
      tags: ['八大行星主题阅读活动 8次·320人']
    },
    '12': {
      month: '12月', theme: '理想月', title: '阅读无界·英才共鸣',
      desc: '开放麦主题活动，让每一个声音被听见。',
      img: 'assets/month-12.webp', alt: '十二月理想月·开放麦主题活动',
      tags: ['开放麦主题活动 50人']
    }
  };

  /* ============================================================
     DOM & state
     ============================================================ */
  var fit = $('#fit');
  var stage = $('#stage');
  var track = $('#track');
  var deck = $('#deck');
  var slides = $$('.slide');
  var total = slides.length;
  var coverArt = $('.cover-art', slides[0]);
  var enteringButton = $('#enterBtn');
  var bgm = $('#bgm');
  var musicBtn = $('#musicBtn');
  var dock = $('#dock');
  var pageCount = $('#pageCount');
  var prevBtn = $('#prevBtn');
  var nextBtn = $('#nextBtn');
  var tocBtn = $('#tocBtn');
  var shareBtn = $('#shareBtn');
  var toast = $('#toast');
  var tocLayer = $('#tocLayer');
  var tocList = $('#tocList');
  var tocClose = $('#tocClose');
  var tocShareBtn = $('#tocShareBtn');
  var tocMeta = $('#tocMeta');
  var lightbox = $('#lightbox');
  var lightboxImg = $('#lightboxImg');
  var lightboxCaption = $('#lightboxCaption');
  var lightboxLink = $('#lightboxLink');
  var lightboxClose = $('#lightboxClose');
  var lightboxStage = $('#lightboxStage');
  var lightboxZoomIn = $('#lightboxZoomIn');
  var lightboxZoomOut = $('#lightboxZoomOut');
  var lightboxZoomLabel = $('#lightboxZoomLabel');
  var shareLayer = $('#shareLayer');
  var shareClose = $('#shareClose');
  var shareQr = $('#shareQr');
  var shareQrTitle = $('#shareQrTitle');
  var shareQrNote = $('#shareQrNote');
  var shareUrlInput = $('#shareUrlInput');
  var shareApplyBtn = $('#shareApplyBtn');
  var shareCopyBtn = $('#shareCopyBtn');
  var shareNativeBtn = $('#shareNativeBtn');
  var sharePosterBtn = $('#sharePosterBtn');
  var shareTip = $('#shareTip');
  var posterArea = $('#posterArea');
  var posterPreview = $('#posterPreview');
  var posterDownload = $('#posterDownload');
  var posterClose = $('#posterClose');

  var current = 0;
  var entered = false;
  var exportMode = false;
  var tocOpen = false;
  var shareOpen = false;
  var lightboxOpen = false;
  var transitioning = false;
  var transitionTimer = null;
  var stageScale = 1;
  var tocRows = [];
  var lastLightboxFocus = null;
  var lbView = { zoom: 1, tx: 0, ty: 0, pointers: {}, pinch: null, drag: null, lastTapTime: 0, lastTapX: 0, lastTapY: 0, maxZoom: 4 };
  var lastShareFocus = null;
  var shareUrl = '';
  var toastTimer = null;
  var dragState = null;
  var suppressClickUntil = 0;
  var wheelAccum = 0;
  var wheelLock = 0;
  var musicNoticeShown = false;
  var autoFadeDone = false;

  /* ============================================================
     Basic helpers
     ============================================================ */
  function setInert(el, value) {
    if (!el) return;
    if ('inert' in el) el.inert = !!value;
    if (value) el.setAttribute('inert', '');
    else el.removeAttribute('inert');
  }
  function showToast(message, duration) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toast.classList.remove('is-show'); }, duration || 2400);
  }
  function isHttp() {
    return location.protocol === 'http:' || location.protocol === 'https:';
  }
  function getCurrentUrl() {
    if (!isHttp()) return '';
    return location.href.split('#')[0];
  }
  function normalizeUrl(value) {
    var v = String(value || '').trim();
    if (!v) return '';
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(v)) v = 'https://' + v;
    try {
      var u = new URL(v);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
      return u.href;
    } catch (e) { return ''; }
  }
  function setSlideInert(index) {
    slides.forEach(function (s, i) {
      var active = i === index;
      s.classList.toggle('is-active', active);
      s.setAttribute('aria-hidden', active ? 'false' : 'true');
      setInert(s, !active);
    });
  }
  function refreshInert() {
    var modal = shareOpen || lightboxOpen;
    setInert(fit, modal);
    setInert(track, tocOpen && !modal);
    setInert(dock, tocOpen && !modal);
    if (!modal) {
      slides.forEach(function (s, i) { setInert(s, i !== current); });
    }
  }

  /* ============================================================
     Stage fit
     ============================================================ */
  function fitStage() {
    if (!fit) return;
    var cs = getComputedStyle(fit);
    var pl = parseFloat(cs.paddingLeft) || 0;
    var pr = parseFloat(cs.paddingRight) || 0;
    var pt = parseFloat(cs.paddingTop) || 0;
    var pb = parseFloat(cs.paddingBottom) || 0;
    var availW = fit.clientWidth - pl - pr;
    var availH = fit.clientHeight - pt - pb;
    var s = Math.min(availW / 375, availH / 666.6667);
    if (!isFinite(s) || s <= 0) s = 1;
    stageScale = s;
    document.documentElement.style.setProperty('--stage-scale', s.toFixed(5));
  }
  var fitRaf = 0;
  function scheduleFit() {
    if (fitRaf) return;
    fitRaf = window.requestAnimationFrame(function () {
      fitRaf = 0;
      fitStage();
    });
  }

  /* ============================================================
     Init slides / TOC
     ============================================================ */
  function setupSlides() {
    slides.forEach(function (slide, index) {
      slide.style.left = (index * 375) + 'px';
      slide.setAttribute('data-index', String(index));
      var img = $$('img', slide);
      img.forEach(function (im) { im.decoding = 'async'; });
      if (index === 0) return;
      var ch = slide.getAttribute('data-chapter');
      var top = $('.page-top', slide);
      if (!top) return;
      top.innerHTML =
        '<span class="page-label">' + esc(CHAPTER_NAMES[ch] || '') + '</span>' +
        '<span class="page-no">' + pad2(index + 1) + '</span>';
    });
    if (tocMeta) tocMeta.textContent = '共' + total + '页 · ' + Object.keys(CHAPTER_NAMES).length + '章';
  }

  function buildToc() {
    if (!tocList) return;
    var groups = [];
    slides.forEach(function (slide, index) {
      if (index === 0) return;
      var ch = slide.getAttribute('data-chapter');
      if (!groups.length || groups[groups.length - 1].ch !== ch) {
        groups.push({ ch: ch, start: index, end: index });
      } else {
        groups[groups.length - 1].end = index;
      }
    });
    var html = '<button class="toc-row cover-row" type="button" data-goto="0"><span class="toc-no">✦</span><span class="toc-title">封面</span><span class="toc-range">P.01</span></button>';
    groups.forEach(function (group) {
      var startLabel = 'P.' + pad2(group.start + 1);
      var range = group.end > group.start ? startLabel + '–' + pad2(group.end + 1) : startLabel;
      html += '<button class="toc-row" type="button" data-goto="' + group.start + '">' +
        '<span class="toc-no">' + group.ch + '</span>' +
        '<span class="toc-title">' + esc(CHAPTER_NAMES[group.ch] || '') + '</span>' +
        '<span class="toc-range">' + range + '</span>' +
        '</button>';
    });
    tocList.innerHTML = html;
    tocRows = $$('.toc-row', tocList);
  }
  function highlightToc() {
    if (!tocRows.length) return;
    var chapter = current > 0 ? slides[current].getAttribute('data-chapter') : '';
    tocRows.forEach(function (row) {
      var target = parseInt(row.getAttribute('data-goto'), 10);
      var active = current === 0 ? target === 0 : (target === current || (chapter && slides[target] && slides[target].getAttribute('data-chapter') === chapter && target !== 0));
      row.classList.toggle('is-current', !!active);
      if (active) row.setAttribute('aria-current', 'true');
      else row.removeAttribute('aria-current');
    });
  }

  function updatePageUI() {
    if (pageCount) pageCount.textContent = pad2(current + 1) + ' / ' + total;
    if (prevBtn) prevBtn.disabled = current <= 0;
    if (nextBtn) nextBtn.disabled = current >= total - 1;
    document.body.classList.toggle('cover-active', current === 0);
    highlightToc();
  }

  function goTo(index, animate) {
    index = Math.max(0, Math.min(total - 1, index | 0));
    var doAnimate = animate !== false && !reduceMotion;
    if (transitionTimer) { window.clearTimeout(transitionTimer); transitionTimer = null; }
    if (doAnimate) {
      transitioning = true;
      if (track) track.style.transition = 'transform .48s cubic-bezier(.22,.8,.25,1)';
      transitionTimer = window.setTimeout(function () {
        transitioning = false;
        transitionTimer = null;
      }, 520);
    } else {
      transitioning = false;
      if (track) track.style.transition = 'none';
    }
    current = index;
    if (track) track.style.transform = 'translate3d(' + (-index * 375) + 'px,0,0)';
    setSlideInert(index);
    updatePageUI();
    warmSlide(index);
    warmSlide(index + 1);
    warmSlide(index - 1);
    runSlideEntrance(index);
  }

  function warmSlide(index) {
    if (index < 0 || index >= total) return;
    $$('img', slides[index]).forEach(function (img) {
      if (img.getAttribute('loading') === 'lazy') img.setAttribute('loading', 'eager');
      if (img.decode) { try { img.decode().catch(function () {}); } catch (e) {} }
    });
  }

  /* ============================================================
     Music
     ============================================================ */
  function setMusicUI(on) {
    if (!musicBtn) return;
    musicBtn.classList.toggle('is-on', !!on);
    musicBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    musicBtn.setAttribute('aria-label', on ? '暂停背景轻音乐' : '播放背景轻音乐');
  }
  function startMusic() {
    if (!bgm) return;
    if (!bgm.paused) { setMusicUI(true); return; }
    try { bgm.volume = 0.92; bgm.muted = false; } catch (e) {}
    var promise = bgm.play();
    if (promise && typeof promise.catch === 'function') {
      promise.catch(function () {
        setMusicUI(false);
        showToast('轻音乐未能自动播放，请点击底部“音乐”按钮开启', 3200);
      });
    }
  }
  function toggleMusic() {
    if (!bgm) return;
    if (bgm.paused) startMusic(); else bgm.pause();
  }
  function initMusic() {
    if (!bgm) return;
    setMusicUI(false);
    bgm.addEventListener('play', function () {
      setMusicUI(true);
      if (!musicNoticeShown && entered) {
        musicNoticeShown = true;
        showToast('轻音乐《书页间的星光》已开启', 1900);
      }
    });
    bgm.addEventListener('pause', function () { setMusicUI(false); });
    bgm.addEventListener('error', function () { showToast('轻音乐加载失败，请稍后再试'); });
    window.addEventListener('pagehide', function () { if (!bgm.paused) bgm.pause(); });
  }

  /* ============================================================
     TOC overlay
     ============================================================ */
  function openToc() {
    if (tocOpen || !tocLayer) return;
    tocOpen = true;
    tocLayer.classList.add('is-open');
    tocLayer.setAttribute('aria-hidden', 'false');
    refreshInert();
    highlightToc();
    if (tocList) {
      var curRow = $('.toc-row.is-current', tocList);
      if (curRow) {
        var lr = tocList.getBoundingClientRect();
        var rr = curRow.getBoundingClientRect();
        tocList.scrollTop += (rr.top - lr.top) - (lr.height - rr.height) / 2;
      }
    }
    focusEl(tocClose);
  }
  function closeToc() {
    if (!tocOpen || !tocLayer) return;
    tocOpen = false;
    tocLayer.classList.remove('is-open');
    tocLayer.setAttribute('aria-hidden', 'true');
    refreshInert();
    focusEl(tocBtn);
  }

  /* ============================================================
     Lightbox
     ============================================================ */
  function lbBaseCenter() {
    if (!lightboxStage || !lightboxImg) return { x: 0, y: 0 };
    var sr = lightboxStage.getBoundingClientRect();
    return {
      x: sr.left + lightboxImg.offsetLeft + lightboxImg.offsetWidth / 2,
      y: sr.top + lightboxImg.offsetTop + lightboxImg.offsetHeight / 2
    };
  }
  function lbClampTranslation() {
    if (!lightboxStage || !lightboxImg) return;
    var maxTx = Math.max(0, (lightboxImg.offsetWidth * lbView.zoom - lightboxStage.clientWidth) / 2);
    var maxTy = Math.max(0, (lightboxImg.offsetHeight * lbView.zoom - lightboxStage.clientHeight) / 2);
    lbView.tx = Math.max(-maxTx, Math.min(maxTx, lbView.tx));
    lbView.ty = Math.max(-maxTy, Math.min(maxTy, lbView.ty));
  }
  function lbApplyTransform(animate) {
    if (!lightboxStage || !lightboxImg) return;
    lightboxImg.style.transition = animate ? '' : 'none';
    lightboxImg.style.transform = 'translate3d(' + lbView.tx.toFixed(2) + 'px,' + lbView.ty.toFixed(2) + 'px,0) scale(' + lbView.zoom.toFixed(3) + ')';
    var zoomed = lbView.zoom > 1.01;
    lightboxStage.classList.toggle('is-zoomed', zoomed);
    if (lightbox) lightbox.classList.toggle('is-zoomed', zoomed);
    if (lightboxZoomLabel) lightboxZoomLabel.textContent = Math.round(lbView.zoom * 100) + '%';
    if (lightboxZoomOut) lightboxZoomOut.disabled = lbView.zoom <= 1.001;
    if (lightboxZoomIn) lightboxZoomIn.disabled = lbView.zoom >= lbView.maxZoom - 0.001;
  }
  function lbResetView() {
    lbView.zoom = 1;
    lbView.tx = 0;
    lbView.ty = 0;
    lbView.pointers = {};
    lbView.pinch = null;
    lbView.drag = null;
    lbView.lastTapTime = 0;
    if (lightboxStage) lightboxStage.classList.remove('is-zoomed', 'is-gesturing', 'is-dragging');
    if (lightboxImg) {
      lightboxImg.style.transition = 'none';
      lightboxImg.style.transform = 'translate3d(0,0,0) scale(1)';
    }
    if (lightbox) lightbox.classList.remove('is-zoomed');
    lbApplyTransform(false);
    window.requestAnimationFrame(function () {
      if (lightboxImg) lightboxImg.style.transition = '';
    });
  }
  function lbSetZoom(nextZoom, clientX, clientY, animate) {
    if (!lightboxStage || !lightboxImg || !lightboxImg.complete || !lightboxImg.naturalWidth) return;
    var next = Math.max(1, Math.min(lbView.maxZoom, nextZoom));
    var sr = lightboxStage.getBoundingClientRect();
    var cx = typeof clientX === 'number' ? clientX : sr.left + sr.width / 2;
    var cy = typeof clientY === 'number' ? clientY : sr.top + sr.height / 2;
    if (next <= 1.001) {
      lbView.zoom = 1;
      lbView.tx = 0;
      lbView.ty = 0;
      lbApplyTransform(animate);
      return;
    }
    var base = lbBaseCenter();
    var imgX = (cx - base.x - lbView.tx) / lbView.zoom;
    var imgY = (cy - base.y - lbView.ty) / lbView.zoom;
    lbView.zoom = next;
    lbView.tx = cx - base.x - imgX * next;
    lbView.ty = cy - base.y - imgY * next;
    lbClampTranslation();
    lbApplyTransform(animate);
  }
  function lbPointerList() {
    return Object.keys(lbView.pointers).map(function (key) { return lbView.pointers[key]; });
  }
  function lbPointerDown(event) {
    if (!lightboxOpen || !lightboxStage) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    lbView.pointers[event.pointerId] = { id: event.pointerId, x: event.clientX, y: event.clientY, target: event.target };
    try { lightboxStage.setPointerCapture(event.pointerId); } catch (err) {}
    var list = lbPointerList();
    if (list.length === 2) {
      var a = list[0], b = list[1];
      var mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      var base = lbBaseCenter();
      lbView.pinch = {
        dist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
        zoom: lbView.zoom,
        imgX: (mid.x - base.x - lbView.tx) / lbView.zoom,
        imgY: (mid.y - base.y - lbView.ty) / lbView.zoom
      };
      lbView.drag = null;
      lightboxStage.classList.add('is-gesturing');
      if (event.cancelable) event.preventDefault();
      return;
    }
    if (list.length === 1) {
      lbView.drag = {
        id: event.pointerId, startX: event.clientX, startY: event.clientY,
        startTx: lbView.tx, startTy: lbView.ty, target: event.target, moved: false
      };
    }
  }
  function lbPointerMove(event) {
    if (!lightboxOpen || !lbView.pointers[event.pointerId]) return;
    lbView.pointers[event.pointerId].x = event.clientX;
    lbView.pointers[event.pointerId].y = event.clientY;
    var list = lbPointerList();
    if (list.length >= 2 && lbView.pinch) {
      var a = list[0], b = list[1];
      var mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      var dist = Math.hypot(a.x - b.x, a.y - b.y);
      var next = Math.max(1, Math.min(lbView.maxZoom, lbView.pinch.zoom * dist / lbView.pinch.dist));
      var base = lbBaseCenter();
      lbView.zoom = next;
      lbView.tx = mid.x - base.x - lbView.pinch.imgX * next;
      lbView.ty = mid.y - base.y - lbView.pinch.imgY * next;
      if (next <= 1.001) { lbView.tx = 0; lbView.ty = 0; }
      lbClampTranslation();
      lbApplyTransform(false);
      if (event.cancelable) event.preventDefault();
      return;
    }
    var drag = lbView.drag;
    if (!drag || drag.id !== event.pointerId) return;
    var dx = event.clientX - drag.startX;
    var dy = event.clientY - drag.startY;
    if (Math.hypot(dx, dy) > 4) drag.moved = true;
    if (lbView.zoom > 1.01) {
      lbView.tx = drag.startTx + dx;
      lbView.ty = drag.startTy + dy;
      lbClampTranslation();
      lbApplyTransform(false);
      lightboxStage.classList.add('is-dragging');
      if (event.cancelable) event.preventDefault();
    }
  }
  function lbPointerUp(event) {
    if (!lightboxOpen || !lightboxStage || !lbView.pointers[event.pointerId]) return;
    var wasPinch = !!lbView.pinch;
    var pointerTarget = lbView.pointers[event.pointerId].target;
    delete lbView.pointers[event.pointerId];
    var remaining = lbPointerList();
    if (wasPinch) {
      lbView.pinch = null;
      lightboxStage.classList.remove('is-gesturing');
      if (remaining.length === 1) {
        var rem = remaining[0];
        lbView.drag = {
          id: rem.id, startX: rem.x, startY: rem.y, startTx: lbView.tx, startTy: lbView.ty,
          target: rem.target, moved: true
        };
      } else {
        lbView.drag = null;
      }
      lightboxStage.classList.remove('is-dragging');
      lbApplyTransform(true);
      return;
    }
    var drag = lbView.drag;
    if (!drag || drag.id !== event.pointerId) return;
    lbView.drag = null;
    lightboxStage.classList.remove('is-dragging');
    if (drag.moved) return;
    if (pointerTarget === lightboxStage) {
      closeLightbox();
      return;
    }
    var now = Date.now();
    if (now - lbView.lastTapTime < 360 && Math.hypot(event.clientX - lbView.lastTapX, event.clientY - lbView.lastTapY) < 40) {
      lbView.lastTapTime = 0;
      lbSetZoom(lbView.zoom > 1.05 ? 1 : 2, event.clientX, event.clientY, true);
    } else {
      lbView.lastTapTime = now;
      lbView.lastTapX = event.clientX;
      lbView.lastTapY = event.clientY;
    }
  }
  function lbPointerCancel(event) {
    if (!lbView.pointers[event.pointerId]) return;
    delete lbView.pointers[event.pointerId];
    lbView.pinch = null;
    lbView.drag = null;
    if (lightboxStage) lightboxStage.classList.remove('is-gesturing', 'is-dragging');
  }
  function openLightbox(trigger) {
    if (!lightbox || shareOpen) return;
    var img = $('img', trigger);
    var src = trigger.getAttribute('data-src') || (img ? img.getAttribute('src') : '');
    if (!src) return;
    var caption = trigger.getAttribute('data-caption') || (img ? img.getAttribute('alt') : '') || '图片';
    lastLightboxFocus = trigger;
    if (lightboxImg) {
      lightboxImg.src = src;
      lightboxImg.alt = caption;
    }
    if (lightboxCaption) lightboxCaption.textContent = caption;
    if (lightboxLink) {
      var link = trigger.getAttribute('data-link');
      if (link) {
        lightboxLink.href = link;
        lightboxLink.textContent = trigger.getAttribute('data-link-label') || '打开链接';
        lightboxLink.hidden = false;
      } else {
        lightboxLink.hidden = true;
        lightboxLink.removeAttribute('href');
        lightboxLink.textContent = '';
      }
    }
    lightboxOpen = true;
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    refreshInert();
    focusEl(lightboxClose);
    lbResetView();
  }
  function closeLightbox() {
    if (!lightboxOpen || !lightbox) return;
    lightboxOpen = false;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    if (lightboxLink) lightboxLink.hidden = true;
    lbResetView();
    refreshInert();
    focusEl(lastLightboxFocus);
  }

  /* ============================================================
     Share overlay
     ============================================================ */
  function qrPlaceholder() {
    if (shareQr) shareQr.innerHTML = '<div class="qr-placeholder">本地文件<br>请先发布到 HTTPS<br>再生成二维码</div>';
    if (shareQrTitle) shareQrTitle.textContent = '扫码查看完整报告';
    if (shareQrNote) shareQrNote.textContent = isHttp() ? '使用当前页面地址生成二维码。' : '本地文件不能直接发朋友圈，请先发布到 HTTPS 网站。';
  }
  function renderShareQr(url) {
    if (!shareQr) return;
    if (!url || typeof qrcode !== 'function') {
      qrPlaceholder();
      return;
    }
    try {
      var qr = qrcode(0, 'M');
      qr.addData(url);
      qr.make();
      shareQr.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
      shareQr.setAttribute('aria-label', '报告分享二维码');
      if (shareQrTitle) shareQrTitle.textContent = '扫码查看完整报告';
      if (shareQrNote) shareQrNote.textContent = '微信扫一扫，翻开图书馆的2025。';
    } catch (e) {
      qrPlaceholder();
    }
  }
  function updateShareUi(currentUrl) {
    var u = currentUrl || '';
    if (shareUrlInput) shareUrlInput.value = u;
    if (shareUrl) {
      renderShareQr(shareUrl);
    } else {
      qrPlaceholder();
    }
    if (shareTip) {
      shareTip.classList.toggle('is-local', !isHttp());
      if (!isHttp()) {
        shareTip.textContent = '当前是本地文件，微信或其他手机浏览器通常无法直接打开。请先把“网站发布版”上传到学校网站或任意 HTTPS 静态空间，再用发布后的链接分享。';
      } else if (u && normalizeUrl(u) && u !== shareUrl) {
        shareTip.textContent = '当前为页面发布地址；也可以填写其他活动地址后点击“生成”。';
      } else {
        shareTip.textContent = '当前链接已就绪，可复制发送、生成二维码或海报；分享到朋友圈时使用微信右上角菜单。';
      }
    }
  }
  function openShare() {
    if (!shareLayer || shareOpen) return;
    if (tocOpen) closeToc();
    shareOpen = true;
    lastShareFocus = shareBtn;
    shareLayer.classList.add('is-open');
    shareLayer.setAttribute('aria-hidden', 'false');
    var currentUrl = shareUrl || getCurrentUrl();
    if (shareUrlInput) shareUrlInput.value = currentUrl;
    shareUrl = normalizeUrl(currentUrl) || '';
    updateShareUi(currentUrl);
    refreshInert();
    focusEl(shareClose);
  }
  function closeShare() {
    if (!shareOpen || !shareLayer) return;
    shareOpen = false;
    shareLayer.classList.remove('is-open');
    shareLayer.setAttribute('aria-hidden', 'true');
    refreshInert();
    focusEl(lastShareFocus || shareBtn);
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    document.body.appendChild(ta);
    try {
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) {
      document.body.removeChild(ta);
      return false;
    }
  }
  function useShareUrlFromInput() {
    var value = shareUrlInput ? normalizeUrl(shareUrlInput.value) : '';
    if (!value) {
      showToast('请先填写一个以 http:// 或 https:// 开头的发布链接', 3000);
      return '';
    }
    shareUrl = value;
    if (shareUrlInput) shareUrlInput.value = value;
    updateShareUi(value);
    if (posterArea) posterArea.hidden = true;
    return value;
  }
  function setPosterBusy(busy) {
    if (!sharePosterBtn) return;
    sharePosterBtn.disabled = !!busy;
    sharePosterBtn.textContent = busy ? '正在生成…' : '生成分享海报';
  }
  function loadImageForPoster(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('image load failed')); };
      img.src = src;
    });
  }
  function roundRect(ctx, x, y, w, h, r) {
    var radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }
  function drawPosterQr(ctx, qr, x, y, maxSize) {
    qr.make();
    var count = qr.getModuleCount();
    var quiet = 4;
    var totalModules = count + quiet * 2;
    var cell = Math.floor(maxSize / totalModules);
    if (cell < 1) cell = 1;
    var actual = cell * totalModules;
    var ox = x + (maxSize - actual) / 2;
    var oy = y + (maxSize - actual) / 2;
    ctx.save();
    roundRect(ctx, ox - 8, oy - 8, actual + 16, actual + 16, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.fillStyle = '#0b1735';
    for (var r = 0; r < count; r++) {
      for (var c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          ctx.fillRect(ox + (c + quiet) * cell, oy + (r + quiet) * cell, cell + 0.2, cell + 0.2);
        }
      }
    }
    ctx.restore();
    return actual;
  }
  function buildSharePoster(url) {
    return new Promise(function (resolve, reject) {
      if (typeof qrcode !== 'function') { reject(new Error('QR library unavailable')); return; }
      if (!coverArt) { reject(new Error('Cover not found')); return; }
      var source = coverArt;
      var load = (source.complete && source.naturalWidth) ? Promise.resolve(source) : loadImageForPoster(source.src);
      load.then(function (img) {
        var W = 1080, H = 1920;
        var canvas = document.createElement('canvas');
        canvas.width = W; canvas.height = H;
        var ctx = canvas.getContext('2d');
        var iw = img.naturalWidth || 750;
        var ih = img.naturalHeight || 1468;
        var scale = Math.max(W / iw, H / ih);
        var sw = W / scale;
        var sh = H / scale;
        var sx = (iw - sw) / 2;
        var sy = (ih - sh) * 0.30;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
        var grad = ctx.createLinearGradient(0, 860, 0, H);
        grad.addColorStop(0, 'rgba(6,13,31,0)');
        grad.addColorStop(0.38, 'rgba(6,13,31,0.70)');
        grad.addColorStop(0.7, 'rgba(5,11,27,0.93)');
        grad.addColorStop(1, 'rgba(4,9,23,0.985)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 860, W, H - 860);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = 'rgba(255,242,221,0.82)';
        ctx.font = '600 27px "Microsoft YaHei","PingFang SC",sans-serif';
        ctx.fillText('厦门英才学校 · 海阅智汇学习中心', 70, 1215);
        ctx.fillStyle = '#fff2dd';
        ctx.font = '800 64px "SimSun","Songti SC","STSong",serif';
        ctx.fillText('一组成长数字', 66, 1305);
        ctx.fillStyle = '#f2c347';
        ctx.font = '700 31px "Microsoft YaHei","PingFang SC",sans-serif';
        ctx.fillText('2025年度数据报告 · 书有光 读最美', 70, 1364);
        ctx.strokeStyle = 'rgba(242,195,71,0.52)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(70, 1405); ctx.lineTo(1010, 1405); ctx.stroke();
        var stats = [
          ['馆藏总量', '209,951', '册', 70, 1468],
          ['年度新增', '20,003', '册', 412, 1468],
          ['年度流通', '38,261', '册', 70, 1588],
          ['阅读课', '785', '节', 412, 1588]
        ];
        stats.forEach(function (s) {
          ctx.fillStyle = 'rgba(255,242,221,0.64)';
          ctx.font = '600 25px "Microsoft YaHei","PingFang SC",sans-serif';
          ctx.fillText(s[0], s[3], s[4]);
          ctx.fillStyle = '#fff2dd';
          ctx.font = '800 45px "Microsoft YaHei","PingFang SC",sans-serif';
          var unitWidth = ctx.measureText(s[2]).width;
          ctx.fillText(s[1], s[3], s[4] + 51);
          var valWidth = ctx.measureText(s[1]).width;
          ctx.fillStyle = 'rgba(255,242,221,0.7)';
          ctx.font = '600 23px "Microsoft YaHei","PingFang SC",sans-serif';
          ctx.fillText(s[2], s[3] + valWidth + 7, s[4] + 50);
        });
        var qr = qrcode(0, 'M');
        qr.addData(url);
        qr.make();
        drawPosterQr(ctx, qr, 800, 1452, 218);
        ctx.fillStyle = 'rgba(255,242,221,0.75)';
        ctx.font = '600 22px "Microsoft YaHei","PingFang SC",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('扫码阅读完整报告', 909, 1720);
        ctx.textAlign = 'left';
        ctx.fillStyle = 'rgba(255,242,221,0.38)';
        ctx.font = '500 21px "Microsoft YaHei","PingFang SC",sans-serif';
        ctx.fillText('海阅智汇学习中心 · 2025年度数据报告', 70, 1826);
        resolve(canvas.toDataURL('image/png'));
      }).catch(reject);
    });
  }
  function generatePoster() {
    var url = normalizeUrl(shareUrl);
    if (!url) {
      showToast('请先填写发布链接，才能生成分享海报', 2800);
      return;
    }
    setPosterBusy(true);
    buildSharePoster(url).then(function (dataUrl) {
      setPosterBusy(false);
      if (posterPreview) posterPreview.src = dataUrl;
      if (posterDownload) posterDownload.href = dataUrl;
      if (posterArea) {
        posterArea.hidden = false;
        posterArea.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
      }
      showToast('分享海报已生成，可长按图片保存', 2600);
    }).catch(function () {
      setPosterBusy(false);
      showToast('海报生成失败，请确认链接和网络后重试', 2800);
    });
  }
  function initShare() {
    if (!shareLayer) return;
    shareUrl = getCurrentUrl();
    if (shareUrlInput) shareUrlInput.value = shareUrl;
    if (shareUrl) renderShareQr(shareUrl); else qrPlaceholder();
    if (shareClose) shareClose.addEventListener('click', closeShare);
    var backdrop = $('.share-backdrop', shareLayer);
    if (backdrop) backdrop.addEventListener('click', closeShare);
    if (shareApplyBtn) shareApplyBtn.addEventListener('click', function () {
      if (useShareUrlFromInput()) showToast('二维码已更新', 1600);
    });
    if (shareUrlInput) shareUrlInput.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') { event.preventDefault(); if (useShareUrlFromInput()) showToast('二维码已更新', 1600); }
    });
    if (shareCopyBtn) shareCopyBtn.addEventListener('click', function () {
      var url = shareUrl || useShareUrlFromInput();
      if (!url) return;
      copyText(url).then(function (ok) {
        showToast(ok ? '链接已复制，可粘贴到微信分享' : '复制失败，请长按输入框手动复制', 2600);
      });
    });
    if (shareNativeBtn) shareNativeBtn.addEventListener('click', function () {
      var url = shareUrl || useShareUrlFromInput();
      if (!url) return;
      if (navigator.share) {
        navigator.share({
          title: '海阅智汇学习中心2025年度数据报告',
          text: '馆藏209,951册，年度流通38,261册，回望图书馆的2025。',
          url: url
        }).catch(function () {});
      } else {
        copyText(url).then(function (ok) {
          showToast(ok ? '当前浏览器不支持系统分享，链接已复制' : '请复制链接，在微信中分享', 2800);
        });
      }
    });
    if (sharePosterBtn) sharePosterBtn.addEventListener('click', generatePoster);
    if (posterClose) posterClose.addEventListener('click', function () { if (posterArea) posterArea.hidden = true; });
  }

  /* ============================================================
     Collection donut
     ============================================================ */
  var collectionKey = 'total';
  var collectionFocus = null;
  var collectionC = 2 * Math.PI * 69;
  var collectionChart = $('#collectionChart');
  var collectionLegend = $('#collectionLegend');
  var collectionFacts = $('#collectionFacts');
  var collectionHint = $('#collectionHint');
  var collectionTabs = $$('#collectionTabs [data-collection]');

  function collectionData() { return COLLECTION[collectionKey]; }
  function setCollectionCenter() {
    if (!collectionChart) return;
    var data = collectionData();
    var val = $('#donutValue', collectionChart);
    var label = $('#donutLabel', collectionChart);
    if (!val || !label) return;
    if (collectionFocus) {
      var item = data.items.filter(function (it) { return it.key === collectionFocus; })[0];
      if (item) {
        val.textContent = fmt(item.count);
        label.textContent = item.name + ' · ' + item.pct.toFixed(2) + '%';
        val.setAttribute('data-count', String(item.count));
        val.setAttribute('data-sep', '1');
        if (collectionHint) {
          collectionHint.textContent = '正在查看：' + item.name + ' · ' + fmt(item.count) + '册 · 占 ' + item.pct.toFixed(2) + '%';
          collectionHint.classList.add('is-active');
        }
        return;
      }
    }
    val.textContent = fmt(data.total);
    label.textContent = data.centerLabel;
    val.setAttribute('data-count', String(data.total));
    val.setAttribute('data-sep', '1');
    if (collectionHint) {
      collectionHint.textContent = '点击圆环或图例，查看各馆区明细';
      collectionHint.classList.remove('is-active');
    }
  }
  function toggleCollectionFocus(key) {
    if (!collectionChart || !collectionLegend) return;
    var data = collectionData();
    var item = data.items.filter(function (it) { return it.key === key; })[0];
    if (!item) return;
    collectionFocus = collectionFocus === key ? null : key;
    collectionChart.classList.toggle('has-focus', !!collectionFocus);
    $$('.donut-seg', collectionChart).forEach(function (seg) {
      seg.classList.toggle('is-focus', seg.getAttribute('data-key') === collectionFocus);
    });
    $$('.legend-item', collectionLegend).forEach(function (btn) {
      var on = btn.getAttribute('data-key') === collectionFocus;
      btn.classList.toggle('is-focus', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    setCollectionCenter();
  }
  function renderCollection() {
    if (!collectionChart || !collectionLegend || !collectionFacts) return;
    var data = collectionData();
    var C = collectionC;
    var gap = 3.0;
    var cumulative = 0;
    var animated = !reduceMotion && !exportMode;
    var segments = data.items.map(function (item, index) {
      var fraction = item.count / data.total;
      var length = C * fraction - gap;
      var rotation = cumulative * 360 - 90;
      cumulative += fraction;
      var dash = animated ? '0 ' + C.toFixed(1) : length.toFixed(2) + ' ' + (C - length).toFixed(2);
      return '<circle class="donut-seg" data-key="' + item.key + '" cx="100" cy="100" r="69" fill="none" stroke="' + item.color + '" stroke-width="27"' +
        ' stroke-dasharray="' + dash + '" data-dash="' + length.toFixed(2) + ' ' + (C - length).toFixed(2) + '" data-delay="' + (0.06 + index * 0.09).toFixed(2) + '" transform="rotate(' + rotation.toFixed(1) + ' 100 100)"></circle>';
    }).join('');
    collectionChart.innerHTML =
      '<svg viewBox="0 0 200 200" aria-hidden="true">' +
      '<circle class="donut-bg" cx="100" cy="100" r="69" stroke-width="27"></circle>' +
      segments +
      '</svg>' +
      '<div class="donut-center"><strong id="donutValue" data-count="' + data.total + '" data-sep="1">' + fmt(data.total) + '</strong><span id="donutLabel">' + esc(data.centerLabel) + '</span></div>';
    collectionChart.setAttribute('aria-label', data.label + '：' + data.items.map(function (it) { return it.name + fmt(it.count) + '册'; }).join('，'));
    collectionLegend.innerHTML = data.items.map(function (item) {
      return '<button class="legend-item" type="button" data-key="' + item.key + '" aria-pressed="false">' +
        '<span class="legend-dot" style="background:' + item.color + '"></span>' +
        '<span class="legend-name">' + esc(item.name) + '</span>' +
        '<span class="legend-count" data-count="' + item.count + '" data-sep="1">' + fmt(item.count) + '<small>册</small></span>' +
        '<span class="legend-pct">' + item.pct.toFixed(2) + '%</span>' +
        '</button>';
    }).join('');
    collectionFacts.innerHTML = data.facts.map(function (fact) { return '<span class="fact-chip">' + esc(fact) + '</span>'; }).join('');
    collectionFocus = null;
    collectionChart.classList.remove('has-focus');
    $$('.legend-item', collectionLegend).forEach(function (btn) {
      btn.addEventListener('click', function () { toggleCollectionFocus(btn.getAttribute('data-key')); });
    });
    setCollectionCenter();
  }
  function playDonut() {
    if (!collectionChart || reduceMotion || exportMode) return;
    var segments = $$('.donut-seg', collectionChart);
    segments.forEach(function (seg) {
      seg.style.transition = 'none';
      seg.style.strokeDasharray = '0 ' + collectionC.toFixed(1);
    });
    void collectionChart.offsetWidth;
    window.requestAnimationFrame(function () {
      segments.forEach(function (seg) {
        seg.style.transition = 'stroke-dasharray .95s cubic-bezier(.2,.72,.2,1) ' + (seg.getAttribute('data-delay') || '0') + 's, opacity .25s ease, filter .25s ease';
        seg.style.strokeDasharray = seg.getAttribute('data-dash');
      });
    });
  }
  function initCollection() {
    if (!collectionChart) return;
    collectionChart.setAttribute('data-no-swipe', '');
    collectionChart.addEventListener('click', function (event) {
      var hit = event.target && event.target.closest ? event.target.closest('.donut-seg') : null;
      var key = hit ? hit.getAttribute('data-key') : null;
      if (!key) {
        var svg = $('svg', collectionChart);
        if (!svg) return;
        var box = svg.getBoundingClientRect();
        var x = event.clientX - box.left - box.width / 2;
        var y = event.clientY - box.top - box.height / 2;
        if (Math.sqrt(x * x + y * y) > box.width / 2) return;
        var angle = (Math.atan2(y, x) * 180 / Math.PI + 450) % 360;
        var cursor = 0;
        collectionData().items.some(function (item) {
          cursor += item.count / collectionData().total * 360;
          if (angle <= cursor) {
            key = item.key;
            return true;
          }
          return false;
        });
        if (!key) key = collectionData().items[collectionData().items.length - 1].key;
      }
      toggleCollectionFocus(key);
    });
    collectionTabs.forEach(function (btn) {
      btn.addEventListener('click', function () {
        collectionKey = btn.getAttribute('data-collection');
        collectionTabs.forEach(function (other) {
          var active = other === btn;
          other.classList.toggle('is-active', active);
          other.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        renderCollection();
        var slide = collectionChart.closest ? collectionChart.closest('.slide') : null;
        if (slide && !reduceMotion && !exportMode) {
          animateCountersIn(slide);
          playDonut();
        }
      });
    });
    renderCollection();
  }

  /* ============================================================
     Circulation line chart
     ============================================================ */
  var circChart = null;
  var circLines = [];
  var circDots = [];
  function prepareCirculation() {
    if (!circChart) return;
    var instant = reduceMotion || exportMode;
    circLines.forEach(function (line) {
      var length = line.getTotalLength();
      line.style.transition = 'none';
      line.style.strokeDasharray = String(length);
      line.style.strokeDashoffset = instant ? '0' : String(length);
    });
    circDots.forEach(function (dot) {
      dot.style.transition = 'none';
      dot.style.opacity = instant ? '1' : '0';
    });
  }
  function playCirculation() {
    if (!circChart || reduceMotion || exportMode) return;
    prepareCirculation();
    void circChart.offsetWidth;
    window.requestAnimationFrame(function () {
      circLines.forEach(function (line) {
        line.style.transition = 'stroke-dashoffset 1.35s cubic-bezier(.25,.72,.2,1)';
        line.style.strokeDashoffset = '0';
      });
      circDots.forEach(function (dot, index) {
        dot.style.transition = 'opacity .35s ease ' + (0.38 + index * 0.024).toFixed(3) + 's';
        dot.style.opacity = '1';
      });
    });
  }
  function initCirculation() {
    var chart = $('#circulationChart');
    if (!chart) return;
    chart.setAttribute('data-no-swipe', '');
    var W = 360, H = 232, x0 = 34, x1 = 348, yTop = 18, yBot = 190, yMax = 3200;
    var xStep = (x1 - x0) / 11;
    function X(i) { return x0 + i * xStep; }
    function Y(v) { return yBot - (v / yMax) * (yBot - yTop); }
    function pathFor(values) {
      return values.map(function (value, i) { return (i === 0 ? 'M' : 'L') + X(i).toFixed(1) + ' ' + Y(value).toFixed(1); }).join(' ');
    }
    var ticks = [0, 1000, 2000, 3000];
    var grid = ticks.map(function (tick) {
      var y = Y(tick).toFixed(1);
      return '<line x1="' + x0 + '" y1="' + y + '" x2="' + x1 + '" y2="' + y + '" stroke="rgba(31,50,100,' + (tick === 0 ? '.16' : '.11') + ')" stroke-width="1"/>' +
        '<text x="' + (x0 - 6) + '" y="' + (Number(y) + 3).toFixed(1) + '" text-anchor="end" font-size="9" fill="rgba(31,50,100,.55)">' + fmt(tick) + '</text>';
    }).join('');
    var xLabels = CIRC_MONTHS.map(function (label, i) {
      return '<text x="' + X(i).toFixed(1) + '" y="' + (yBot + 25) + '" text-anchor="middle" font-size="9.5" fill="rgba(31,50,100,.55)">' + label + '</text>';
    }).join('');
    var borrowDots = CIRC.borrow.map(function (value, i) {
      return '<circle class="circ-dot" data-series="borrow" cx="' + X(i).toFixed(1) + '" cy="' + Y(value).toFixed(1) + '" r="2.5" fill="#fce5cf" stroke="#dd6146" stroke-width="1.4"/>';
    }).join('');
    var returnDots = CIRC.return.map(function (value, i) {
      return '<circle class="circ-dot" data-series="return" cx="' + X(i).toFixed(1) + '" cy="' + Y(value).toFixed(1) + '" r="2.5" fill="#fce5cf" stroke="#2e8fcf" stroke-width="1.4"/>';
    }).join('');
    var svgHtml =
      '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="2025年月度借出与还回折线图">' +
      '<title>2025年月度借出与还回折线图</title>' +
      grid + xLabels +
      '<path class="circ-line" data-series="borrow" d="' + pathFor(CIRC.borrow) + '" fill="none" stroke="#dd6146" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path class="circ-line" data-series="return" d="' + pathFor(CIRC.return) + '" fill="none" stroke="#2e8fcf" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      borrowDots + returnDots +
      '<line class="circ-guide" x1="' + x0 + '" y1="' + yTop + '" x2="' + x0 + '" y2="' + yBot + '" stroke="rgba(31,50,100,.32)" stroke-width="1" stroke-dasharray="2 3" opacity="0" pointer-events="none"/>' +
      '<circle class="circ-focus" data-series="borrow" cx="' + x0 + '" cy="' + yBot + '" r="3.2" fill="#fff6eb" stroke="#dd6146" stroke-width="2" opacity="0" pointer-events="none"/>' +
      '<circle class="circ-focus" data-series="return" cx="' + x0 + '" cy="' + yBot + '" r="3.2" fill="#fff6eb" stroke="#2e8fcf" stroke-width="2" opacity="0" pointer-events="none"/>' +
      '</svg>';
    var tableRows = CIRC_MONTHS.map(function (label, i) {
      return '<tr><td>' + label + '</td><td>' + fmt(CIRC.borrow[i]) + '</td><td>' + fmt(CIRC.return[i]) + '</td></tr>';
    }).join('');
    var tableHtml = '<div class="sr-only"><table><caption>2025年月度借出与还回数据（根据报告图表还原，并按年度总量校准，为近似值）</caption><thead><tr><th>月份</th><th>借出（册）</th><th>还回（册）</th></tr></thead><tbody>' + tableRows + '</tbody></table></div>';
    chart.innerHTML = svgHtml + tableHtml;
    circChart = chart;
    circLines = $$('.circ-line', chart);
    circDots = $$('.circ-dot', chart);
    prepareCirculation();
    var svg = $('svg', chart);
    var tip = document.createElement('div');
    tip.className = 'chart-tip';
    tip.setAttribute('aria-hidden', 'true');
    chart.appendChild(tip);
    var guide = $('.circ-guide', chart);
    var focusDots = $$('.circ-focus', chart);
    var hideTimer = null;
    function showTip(clientX) {
      var rect = svg.getBoundingClientRect();
      if (!rect.width) return;
      var rel = (clientX - rect.left) / rect.width * W;
      var idx = Math.round((rel - x0) / xStep);
      idx = Math.max(0, Math.min(CIRC_MONTHS.length - 1, idx));
      if (guide) {
        guide.setAttribute('x1', X(idx).toFixed(1));
        guide.setAttribute('x2', X(idx).toFixed(1));
        guide.style.opacity = '1';
      }
      focusDots.forEach(function (dot) {
        var series = dot.getAttribute('data-series');
        var value = series === 'return' ? CIRC.return[idx] : CIRC.borrow[idx];
        dot.setAttribute('cx', X(idx).toFixed(1));
        dot.setAttribute('cy', Y(value).toFixed(1));
        dot.style.opacity = '1';
      });
      tip.innerHTML = '<b>2025年' + CIRC_MONTHS[idx] + '·单位：册</b>' +
        '<div class="row"><i class="dot" style="background:#dd6146"></i><span>借出</span><span class="v">' + fmt(CIRC.borrow[idx]) + '</span></div>' +
        '<div class="row"><i class="dot" style="background:#2e8fcf"></i><span>还回</span><span class="v">' + fmt(CIRC.return[idx]) + '</span></div>';
      var cw = chart.clientWidth;
      var tw = tip.offsetWidth;
      var center = (X(idx) / W) * rect.width;
      var minCenter = tw / 2 + 5;
      var maxCenter = cw - tw / 2 - 5;
      center = maxCenter > minCenter ? Math.max(minCenter, Math.min(maxCenter, center)) : cw / 2;
      tip.style.left = center.toFixed(1) + 'px';
      tip.style.opacity = '1';
    }
    function hideTip() {
      if (guide) guide.style.opacity = '0';
      focusDots.forEach(function (dot) { dot.style.opacity = '0'; });
      tip.style.opacity = '0';
    }
    chart.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      showTip(e.clientX);
    });
    chart.addEventListener('pointerdown', function (e) { showTip(e.clientX); });
    chart.addEventListener('pointerup', function (e) {
      if (e.pointerType === 'touch') {
        window.clearTimeout(hideTimer);
        hideTimer = window.setTimeout(hideTip, 1800);
      }
    });
    chart.addEventListener('pointerleave', hideTip);
    chart.addEventListener('pointercancel', hideTip);
  }

  /* ============================================================
     Book ranks / stars
     ============================================================ */
  var bookRankTabs = $$('#bookRankTabs [data-book-rank]');
  var bookRankList = $('#bookRankList');
  function renderBookRank(key) {
    if (!bookRankList) return;
    var rows = BOOK_RANKS[key] || BOOK_RANKS.total;
    bookRankList.innerHTML = rows.map(function (row, i) {
      return '<li class="rank-row"><span class="rank-no">' + (i + 1) + '</span><span class="rank-title">' + esc(row[0]) + '</span><span class="rank-count" data-count="' + row[1] + '">' + row[1] + '<small>次</small></span></li>';
    }).join('');
  }
  function initBookRanks() {
    bookRankTabs.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-book-rank');
        bookRankTabs.forEach(function (other) {
          var active = other === btn;
          other.classList.toggle('is-active', active);
          other.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        renderBookRank(key);
        var rankSlide = bookRankList.closest ? bookRankList.closest('.slide') : null;
        if (rankSlide && !reduceMotion && !exportMode) animateCountersIn(rankSlide);
      });
    });
    renderBookRank('total');
  }

  var starTabs = $$('#starTabs [data-star]');
  var starPanel = $('#starPanel');
  function renderStars(key) {
    if (!starPanel) return;
    var list = STARS[key] || STARS.primary;
    var label = key === 'middle' ? '初中部' : (key === 'high' ? '高中部' : '小学部');
    starPanel.innerHTML =
      '<p class="star-banner">年度借阅之星 · <b>' + label + '</b></p>' +
      '<div class="star-head"><span>排名</span><span>姓名 / 班级</span><span>借阅次数</span><span>借阅册数</span></div>' +
      '<div class="star-list">' + list.map(function (student) {
        var top = student.rank <= 3 ? ' top' + student.rank : '';
        var tie = student.tie ? '<span class="star-tie">并列</span>' : '';
        return '<div class="star-row' + top + '">' +
          '<span class="star-rank">' + student.rank + '</span>' +
          '<span class="star-person"><span class="star-name">' + esc(student.name) + tie + '</span><span class="star-class">' + esc(student.cls) + '</span></span>' +
          '<span class="star-metric primary" data-count="' + student.times + '">' + student.times + '</span>' +
          '<span class="star-metric" data-count="' + student.books + '">' + student.books + '</span>' +
          '</div>';
      }).join('') + '</div>';
  }
  function initStars() {
    starTabs.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-star');
        starTabs.forEach(function (other) {
          var active = other === btn;
          other.classList.toggle('is-active', active);
          other.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        renderStars(key);
        var starSlide = starPanel.closest ? starPanel.closest('.slide') : null;
        if (starSlide && !reduceMotion && !exportMode) animateCountersIn(starSlide);
      });
    });
    renderStars('primary');
  }

  /* ============================================================
     Monthly theme calendar
     ============================================================ */
  var monthKeys = MONTH_KEYS;
  var monthIndex = 0;
  var monthKey = '03';
  var monthTimer = null;
  function setMonth(key, animate) {
    var item = MONTH_DATA[key];
    if (!item) return;
    monthKey = key;
    monthIndex = monthKeys.indexOf(key);
    var chips = $$('#monthChips [data-month]');
    chips.forEach(function (chip) {
      var active = chip.getAttribute('data-month') === key;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    var badge = $('#monthBadge');
    var title = $('#monthTitle');
    var desc = $('#monthDesc');
    var tags = $('#monthTags');
    var image = $('#monthImage');
    var frame = $('#monthFrame');
    if (badge) badge.textContent = key + '·' + item.theme;
    if (title) title.textContent = item.title;
    if (desc) desc.textContent = item.desc;
    if (tags) tags.innerHTML = item.tags.map(function (tag) { return '<span class="month-tag">' + esc(tag) + '</span>'; }).join('');
    if (!image || !frame) return;
    function applyImage() {
      image.src = item.img;
      image.alt = item.alt;
      image.setAttribute('data-month', key);
      frame.classList.remove('is-changing');
    }
    if (!animate || reduceMotion) {
      if (monthTimer) window.clearTimeout(monthTimer);
      applyImage();
      return;
    }
    frame.classList.add('is-changing');
    if (monthTimer) window.clearTimeout(monthTimer);
    monthTimer = window.setTimeout(applyImage, 160);
  }
  function initMonths() {
    var chips = $$('#monthChips [data-month]');
    if (!chips.length) return;
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () { setMonth(chip.getAttribute('data-month'), true); });
    });
    var prev = $('#monthPrev');
    var next = $('#monthNext');
    if (prev) prev.addEventListener('click', function () { setMonth(monthKeys[(monthIndex - 1 + monthKeys.length) % monthKeys.length], true); });
    if (next) next.addEventListener('click', function () { setMonth(monthKeys[(monthIndex + 1) % monthKeys.length], true); });
    monthKeys.forEach(function (key) { var tmp = new Image(); tmp.src = MONTH_DATA[key].img; tmp.decode && tmp.decode().catch(function () {}); });
    setMonth('03', false);
  }

  /* ============================================================
     Pager: swipe / wheel / keyboard
     ============================================================ */
  function animatePeriodBars(slide) {
    var bars = $$('.period-bar', slide);
    if (!bars.length) return;
    bars.forEach(function (bar) {
      bar.style.transition = 'none';
      bar.style.transform = 'scaleY(0)';
    });
    void slide.offsetWidth;
    bars.forEach(function (bar, index) {
      bar.style.transition = 'transform .92s cubic-bezier(.2,.72,.2,1) ' + (0.06 + index * 0.1).toFixed(2) + 's';
      bar.style.transform = 'scaleY(1)';
    });
  }
  function runSlideEntrance(index) {
    var slide = slides[index];
    if (!slide || exportMode || reduceMotion) return;
    animateCountersIn(slide);
    if ($('.period-chart', slide)) animatePeriodBars(slide);
    if ($('#collectionChart', slide)) playDonut();
    if ($('#circulationChart', slide)) playCirculation();
  }
  function initStaggerIndexes() {
    var selector = '.hero-photo, .feature-photo, .closing-photo, .closing-art, .snap, .mini-photo, .book-tile, .fair-card, .class-pic, .pb-pic, .club-card, .jump-tile, .activity-card, .award-card, .month-frame';
    $$(selector).forEach(function (el) {
      var parent = el.parentNode;
      var index = parent ? Array.prototype.indexOf.call(parent.children, el) : 0;
      el.style.setProperty('--i', String(Math.max(0, Math.min(index, 9))));
    });
  }
  function beginEnter() {
    if (!entered) {
      entered = true;
      document.body.classList.remove('pre-entry');
    }
    startMusic();
    goTo(1, true);
  }
  function onEnter(event) {
    if (event) event.preventDefault();
    beginEnter();
  }
  function canSwipe() {
    return entered && !tocOpen && !shareOpen && !lightboxOpen && !transitioning;
  }
  function pointerDown(event) {
    if (!canSwipe()) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    var target = event.target;
    if (!target || !target.closest) return;
    if (target.closest('.dock, .toc-layer, [data-no-swipe], input, textarea, select')) return;
    dragState = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      dx: 0,
      dy: 0,
      index: current,
      horizontal: false,
      decided: false
    };
  }
  function pointerMove(event) {
    if (!dragState || event.pointerId !== dragState.id) return;
    var dx = event.clientX - dragState.x;
    var dy = event.clientY - dragState.y;
    dragState.dx = dx;
    dragState.dy = dy;
    if (!dragState.decided) {
      if (Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(dy)) {
        dragState.decided = true;
        dragState.horizontal = true;
        if (track) track.style.transition = 'none';
      } else if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        dragState = null;
        return;
      } else {
        return;
      }
    }
    if (!dragState || !dragState.horizontal) return;
    if (event.cancelable) event.preventDefault();
    if (Math.abs(dx) > 8) suppressClickUntil = Date.now() + 260;
    var s = stageScale || 1;
    var offset = dx / s;
    if ((dragState.index === 0 && offset > 0) || (dragState.index === total - 1 && offset < 0)) offset *= 0.28;
    if (track) track.style.transform = 'translate3d(' + (-dragState.index * 375 + offset) + 'px,0,0)';
  }
  function finishPointer(event) {
    if (!dragState || event.pointerId !== dragState.id) return;
    var state = dragState;
    dragState = null;
    if (!state.horizontal) {
      if (track) track.style.transition = 'transform .48s cubic-bezier(.22,.8,.25,1)';
      return;
    }
    var dx = (event.clientX - state.x) / (stageScale || 1);
    var target = state.index;
    if (dx < -40 && state.index < total - 1) target = state.index + 1;
    else if (dx > 40 && state.index > 0) target = state.index - 1;
    goTo(target, true);
  }
  function onWheel(event) {
    if (!entered || tocOpen || shareOpen || lightboxOpen) return;
    if (event.ctrlKey) return;
    var now = Date.now();
    if (now < wheelLock) { event.preventDefault(); return; }
    var delta = Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    if (!delta) return;
    event.preventDefault();
    wheelAccum += delta;
    if (Math.abs(wheelAccum) > 42) {
      var dir = wheelAccum > 0 ? 1 : -1;
      wheelAccum = 0;
      wheelLock = now + 520;
      goTo(current + dir, true);
    }
  }
  function onKeydown(event) {
    if (event.key === 'Escape' || event.key === 'Esc') {
      if (lightboxOpen) { closeLightbox(); return; }
      if (shareOpen) { closeShare(); return; }
      if (tocOpen) { closeToc(); return; }
    }
    if (lightboxOpen) {
      var sr = lightboxStage ? lightboxStage.getBoundingClientRect() : null;
      var cx = sr ? sr.left + sr.width / 2 : undefined;
      var cy = sr ? sr.top + sr.height / 2 : undefined;
      if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        lbSetZoom(lbView.zoom * 1.25, cx, cy, true);
      } else if (event.key === '-' || event.key === '_') {
        event.preventDefault();
        lbSetZoom(lbView.zoom / 1.25, cx, cy, true);
      } else if (event.key === '0') {
        event.preventDefault();
        lbSetZoom(1, cx, cy, true);
      }
      return;
    }
    if (tocOpen || shareOpen || lightboxOpen) return;
    var target = event.target;
    if (target && target.closest && target.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (!entered) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown' || event.key === 'PageDown') {
      event.preventDefault();
      goTo(current + 1, true);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp' || event.key === 'PageUp') {
      event.preventDefault();
      goTo(current - 1, true);
    } else if (event.key === 'Home') {
      event.preventDefault();
      goTo(0, true);
    } else if (event.key === 'End') {
      event.preventDefault();
      goTo(total - 1, true);
    }
  }

  /* ============================================================
     Init
     ============================================================ */
  function init() {
    window.H5Deck = {
      jump: function (i) { goTo(i, false); },
      goTo: function (i) { goTo(i, true); },
      current: function () { return current; },
      total: total
    };
    var params = new URLSearchParams(location.search);
    exportMode = params.get('export') === '1';
    setupSlides();
    buildToc();
    if (pageCount) pageCount.textContent = '01 / ' + total;
    initMusic();
    initCollection();
    initCirculation();
    initBookRanks();
    initStars();
    initMonths();
    initShare();
    initLightboxEvents();
    initGlobalEvents();
    initStaggerIndexes();
    if (exportMode) {
      entered = true;
      document.body.classList.add('exporting');
      document.body.classList.remove('pre-entry');
      var page = parseInt(params.get('page') || '0', 10);
      if (!isFinite(page)) page = 0;
      page = Math.max(0, Math.min(total - 1, page));
      fitStage();
      goTo(page, false);
      if (page === 0) document.body.classList.add('cover-active');
    } else {
      document.body.classList.add('pre-entry');
      fitStage();
      goTo(0, false);
      // Warm the first two content pages shortly after the cover appears.
      window.setTimeout(function () { warmSlide(1); warmSlide(2); }, 700);
    }
    scheduleFit();
  }

  function initLightboxEvents() {
    if (!lightbox) return;
    if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
    var backdrop = $('.lightbox-backdrop', lightbox);
    if (backdrop) backdrop.addEventListener('click', closeLightbox);
    if (lightboxImg) lightboxImg.addEventListener('dragstart', function (event) { event.preventDefault(); });
    if (lightboxZoomIn) {
      lightboxZoomIn.addEventListener('click', function () {
        if (!lightboxStage) return;
        var r = lightboxStage.getBoundingClientRect();
        lbSetZoom(lbView.zoom * 1.35, r.left + r.width / 2, r.top + r.height / 2, true);
      });
    }
    if (lightboxZoomOut) {
      lightboxZoomOut.addEventListener('click', function () {
        if (!lightboxStage) return;
        var r = lightboxStage.getBoundingClientRect();
        lbSetZoom(lbView.zoom / 1.35, r.left + r.width / 2, r.top + r.height / 2, true);
      });
    }
    if (lightboxStage) {
      lightboxStage.addEventListener('pointerdown', lbPointerDown);
      lightboxStage.addEventListener('pointermove', lbPointerMove);
      lightboxStage.addEventListener('pointerup', lbPointerUp);
      lightboxStage.addEventListener('pointercancel', lbPointerCancel);
      lightboxStage.addEventListener('wheel', function (event) {
        if (!lightboxOpen) return;
        event.preventDefault();
        var factor = event.deltaY < 0 ? 1.16 : 1 / 1.16;
        lbSetZoom(lbView.zoom * factor, event.clientX, event.clientY, true);
      }, { passive: false });
    }
  }

  function initGlobalEvents() {
    if (enteringButton) enteringButton.addEventListener('click', onEnter);
    if (prevBtn) prevBtn.addEventListener('click', function () { goTo(current - 1, true); });
    if (nextBtn) nextBtn.addEventListener('click', function () { goTo(current + 1, true); });
    if (tocBtn) tocBtn.addEventListener('click', openToc);
    if (shareBtn) shareBtn.addEventListener('click', openShare);
    if (tocClose) tocClose.addEventListener('click', closeToc);
    if (tocShareBtn) tocShareBtn.addEventListener('click', function () { closeToc(); openShare(); });
    if (tocList) {
      tocList.addEventListener('click', function (event) {
        var row = event.target.closest && event.target.closest('.toc-row');
        if (!row) return;
        var idx = parseInt(row.getAttribute('data-goto'), 10);
        closeToc();
        goTo(idx, true);
      });
    }
    if (musicBtn) musicBtn.addEventListener('click', toggleMusic);
    if (stage) {
      stage.addEventListener('pointerdown', pointerDown, { passive: true });
      stage.addEventListener('wheel', onWheel, { passive: false });
    }
    window.addEventListener('pointermove', pointerMove, { passive: false });
    window.addEventListener('pointerup', finishPointer);
    window.addEventListener('pointercancel', finishPointer);
    document.addEventListener('keydown', onKeydown);
    document.addEventListener('click', function (event) {
      if (Date.now() <= suppressClickUntil) {
        event.preventDefault();
        event.stopPropagation();
      }
    }, true);
    document.addEventListener('click', function (event) {
      var target = event.target;
      if (!target || !target.closest) return;
      var trigger = target.closest('[data-lightbox]');
      if (trigger) {
        if (shareOpen) return;
        openLightbox(trigger);
      }
    });
    document.addEventListener('click', function (event) {
      var target = event.target;
      if (!target || !target.closest) return;
      var jump = target.closest('[data-jump-chapter]');
      if (!jump) return;
      var chapter = jump.getAttribute('data-jump-chapter');
      if (!chapter) return;
      var idx = slides.findIndex(function (slide) { return slide.getAttribute('data-chapter') === chapter; });
      if (idx >= 0) goTo(idx, true);
    });
    window.addEventListener('resize', scheduleFit);
    window.addEventListener('orientationchange', function () { window.setTimeout(scheduleFit, 180); });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', scheduleFit);
    window.addEventListener('load', function () { scheduleFit(); });
    if (window.ResizeObserver) {
      try { new ResizeObserver(scheduleFit).observe(fit); } catch (e) {}
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
