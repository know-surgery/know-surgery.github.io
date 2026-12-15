(() => {
  const locale=window.KSLocale;
  const {t}=locale;
  let KS=locale.data;
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const icon = id => `<svg class="ai" aria-hidden="true"><use href="#i-${id}"/></svg>`;

  all('[data-repo]').forEach(link => link.href = KS.github);
  $('[data-video-link]').href = KS.video;
  $('#a-license').href = KS.license;
  function researchFinding() {
    const panel = $('.a-finding');
    if (!panel) return;
    const bench = KS.benchmarks.zsre;
    const row = bench.rows.find(([method]) => method === 'IKE');
    const columns = window.KS.benchmarks.zsre.columns;
    const metrics = ['Portability','Locality'].map(name=>columns.indexOf(name));
    const methods = bench.rows.length;
    const edits = bench.context.split(' · ')[0];
    panel.innerHTML = `
      <p class="a-study">${bench.name} · ${edits}</p>
      <p>${t(
        `Of the ${methods} editors we tested on ${bench.model}, IKE scored highest on related reasoning questions. It also changed answers to unrelated questions most often.`,
        `我们在 ${bench.model} 上比较了 ${methods} 种编辑方法。IKE 在相关推理题上得分最高，也最常改变模型对无关问题的回答。`
      )}</p>
      <dl>${metrics.map(i=>`<div><dt>${bench.columns[i]}</dt><dd>${row[i]}%</dd></div>`).join('')}</dl>
      <a href="#benchmarks">${t('Compare all methods','查看完整对比')} ${icon('arrow')}</a>`;
    panel.querySelector('a').onclick = () => {
      const tab = $('#benchmarks [data-benchmark="zsre"]');
      if (tab?.getAttribute('aria-pressed') === 'false') tab.click();
    };
  }
  function information() {
    researchFinding();
    $('#a-coverage').textContent = t(
      `The workbench offers ${KS.datasetConfigs} dataset configurations across ${KS.stats[2][0]} benchmarks. Each operation pairs a model update with its own evaluation.`,
      `工作台为 ${KS.stats[2][0]} 个评测基准提供 ${KS.datasetConfigs} 套数据配置。每种知识更新操作都有对应的评测方法。`
    );
    $('.a-stats').innerHTML = KS.stats.map(([count, label]) =>
      `<div><dt>${label}</dt><dd>${count}</dd></div>`).join('');
    $('.a-paper-title').textContent = KS.title;
    $('#a-names').innerHTML = KS.authors.map(author =>
      `<span>${author}<sup>1,2</sup></span>`).join(' ');
    $('.a-institutes').innerHTML = KS.affiliations.map((line, i) =>
      `<div><sup>${i+1}</sup><span>${line}</span></div>`).join('');
    $('.a-emails span').innerHTML = `<a href="mailto:${KS.emails[0]}">${KS.emails[0]}</a> <span>${KS.emails[1]}</span>`;
    $('.a-group').href = t('https://nlpkeg.github.io/en/','https://nlpkeg.github.io/');
  }

  const menu = $('#a-menu-toggle');
  function setOpen(open) {
    menu.setAttribute('aria-expanded', String(open));
    menu.innerHTML = icon(open ? 'close' : 'menu');
    $('#a-menu').classList.toggle('open', open);
    if (open) $('#a-menu a').focus({preventScroll: true});
  }
  menu.addEventListener('click', event => {
    event.stopPropagation();
    setOpen(menu.getAttribute('aria-expanded') !== 'true');
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) && menu.getAttribute('aria-expanded') === 'true') setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      menu.focus();
    }
  });
  $('.a-nav').addEventListener('focusout', event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  });

  const consoleBox = $('.a-console');
  const overlay = $('#a-expanded');
  const expand = $('#a-expand');
  const slot = $('.console-slot');
  function expandLabel(open) {
    expand.title = open ? t('Close full view','退出全屏') : t('Expand console','放大控制台');
    expand.setAttribute('aria-label', expand.title);
    expand.innerHTML = icon(open ? 'close' : 'expand');
  }
  expand.addEventListener('click', () => {
    if (overlay.open) {
      overlay.close();
    } else {
      slot.style.minHeight = consoleBox.offsetHeight + 'px';
      overlay.append(consoleBox);
      expandLabel(true);
      overlay.showModal();
    }
  });
  overlay.addEventListener('click', event => {
    if (event.target === overlay) overlay.close();
  });
  overlay.addEventListener('close', () => {
    slot.prepend(consoleBox);
    slot.style.minHeight = '';
    expandLabel(false);
    expand.focus({preventScroll: true});
  });


  const route = item => locale.link('./workbench.html?op=' + item.op + '&recipe=' + item.id);
  const recipes = $('#a-recipes');
  const probes = $('#a-probes');
  const preview = $('#a-preview');
  const status = $('#a-status-text');
  const command = $('#a-command');
  let current, activeProbe=0, activeView=0;

  function selectProbe(index) {
    activeProbe=index;
    const probe = current.probes[index];
    const changed = probe.status === 'drift';
    const labels = {
      stable: t('Preserved','保持不变'),
      drift: t('Drift','发生偏移'),
      suppressed: t('Suppressed','已抑制'),
      target: current.op === 'inject' ? t('Acquired','已习得') : window.KS.cases[current.id].probes[index].label === 'Rephrase' ? t('Generalized','泛化成功') : t('Target met','达到目标')
    };
    const before = probe.before ?? t('N/A (not recorded)','N/A（未记录）');
    const longest = Math.max(before.length, probe.after.length);
    const comparison = $('.a-comparison');
    comparison.classList.toggle('a-warning', changed);
    comparison.dataset.length = longest > 52 ? 'long' : longest > 12 ? 'medium' : 'short';
    $('#a-prompt').textContent = probe.prompt;
    locale.gloss($('#a-gloss'),probe);
    $('#a-before').lang=probe.before?'en':document.documentElement.lang;
    $('#a-before').textContent = before;
    $('#a-after').textContent = probe.after;
    status.innerHTML = icon(changed ? 'drift' : 'check') + labels[probe.status];
    all('#a-probes button').forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === index));
    });
  }

  function showPreflight(show) {
    if (show) command.querySelector('pre code').textContent = current.preflight;
    command.hidden = !show;
    $('.a-results').hidden = show;
    preview.setAttribute('aria-expanded', String(show));
    preview.innerHTML = show ? icon('swap') + t('Before vs After','对比回答') : icon('terminal') + '--preflight';
  }

  function chooseCase(id, keepState=false) {
    const item = KS.cases[id];
    const operation = KS.operations.find(op=>op.id===item.op);
    if (keepState || current?.op !== item.op) {
      $('#a-definition').textContent = operation.definition;
      recipes.innerHTML = operation.recipes.map(recipe =>
        `<button data-recipe="${recipe}">${KS.cases[recipe].method}</button>`).join('');
      all('.a-cases button').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.operation === item.op));
      });
    }
    current = item;
    all('#a-recipes button').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.recipe === id));
    });
    $('#a-case-title').textContent = item.name;
    $('#a-model').textContent = item.model;
    $('#a-delta').textContent = item.delta;
    $('#a-open').setAttribute('href', route(item));
    probes.innerHTML = item.probes.map((probe, i) => {
      const drift = probe.status === 'drift';
      return `<button data-probe="${i}" class="${drift ? 'a-warning' : ''}">
        ${probe.label}${icon(drift ? 'drift' : 'check')}</button>`;
    }).join('');
    selectProbe(keepState ? activeProbe : (['counterfact','toy'].includes(id) ? 1 : 0));
    showPreflight(keepState && !command.hidden);
  }

  all('.a-cases [data-case]').forEach(button => button.addEventListener('click', () => chooseCase(button.dataset.case)));
  recipes.addEventListener('click', event => {
    const button = event.target.closest('button[data-recipe]');
    if (button) chooseCase(button.dataset.recipe);
  });
  probes.addEventListener('click', event => {
    const button = event.target.closest('button[data-probe]');
    if (button) selectProbe(Number(button.dataset.probe));
  });
  preview.addEventListener('click', () => showPreflight(command.hidden));
  command.querySelector('button').addEventListener('click', event => {
    KSUI.copy(event.currentTarget, current.preflight);
  });
  function operationCards() {
    $('#a-operations').innerHTML = KS.operations.map(op => {
      const item = KS.cases[op.recipes[0]];
      return `<article class="a-operation">
        <h3>${icon(op.id)}${op.name}</h3>
        <p><strong>${t('What it does','更新目标')}</strong>${op.definition}</p>
        <p><strong>${t('Before → After','更新前 → 更新后')}</strong>${item.probes[0].before} → ${item.probes[0].after}</p>
        <p><strong>${t('Side-effect check','副作用检查')}</strong>${op.check}</p>
        <p class="a-methods"><strong>${t('Text · Image–Text','文本 · 图文')} &nbsp;·&nbsp; ${op.count} ${t('algorithms','种算法')}</strong>${op.methods}</p>
        <div class="a-card-links">
          <a href="#console" data-example="${item.id}">${t('Try in console','在控制台试用')}</a>
          <a href="${route(item)}">${t('Open in Workbench','在工作台中打开')} ${icon('arrow')}</a>
        </div>
      </article>`;
    }).join('');
    all('[data-example]').forEach(link => link.addEventListener('click', () => {
      chooseCase(link.dataset.example);
      $('.a-cases [aria-pressed=true]').focus({preventScroll: true});
    }));

    $('.a-view-tabs').innerHTML = KS.views.map((view, i) =>
      `<button data-view="${i}">${view.name}</button>`).join('');

    all('[data-view]').forEach((tab,index)=>tab.addEventListener('click',()=>showView(index)));
  }

  function showView(index, reset=true) {
    activeView=index;
    const view = KS.views[index];
    const image = $('.a-view img');
    image.alt = view.name + ' · ' + view.caption;
    image.setAttribute('aria-label', t('Enlarge ' + view.name + ' view', '放大“' + view.name + '”截图'));
    if (reset) $('.a-shot').scrollTop = 0;
    if (image.getAttribute('src')!==view.image) image.src = view.image;
    $('#a-caption').textContent = view.caption;
    all('[data-view]').forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === index)));
  }
  function localize() {
    KS=locale.data;
    information();
    operationCards();
    chooseCase(current?.id || 'eiffel',Boolean(current));
    showView(activeView,false);
    expandLabel(overlay.open);
  }
  locale.onChange(localize);
  localize();
})();
