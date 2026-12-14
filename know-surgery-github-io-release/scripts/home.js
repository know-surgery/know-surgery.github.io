(() => {
  const { KS } = window;
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const icon = id => `<svg class="ai" aria-hidden="true"><use href="#i-${id}"/></svg>`;

  all('[data-repo]').forEach(link => link.href = KS.github);
  $('[data-video-link]').href = KS.video;
  $('#a-license').href = KS.license;
  $('#a-configs').textContent = KS.datasetConfigs;
  $('#a-bench-count').textContent = KS.stats[2][0];
  $('.a-stats').innerHTML = KS.stats.map(([count, label]) =>
    `<div><dt>${label}</dt><dd>${count}</dd></div>`).join('');
  $('.a-authors').innerHTML = KS.authors.map(author => `<span>${author}</span>`).join(', ');
  $('.a-team').innerHTML = `
    <h3>${KS.title}</h3>
    <p>${KS.authors.map(author => `<span>${author}<sup>1,2</sup></span>`).join(', ')}</p>
    ${KS.affiliations.map((line, index) => `<p><sup>${index + 1}</sup> ${line}</p>`).join('')}
    <p><a href="mailto:${KS.emails[0]}">${KS.emails[0]}</a> &nbsp; ${KS.emails[1]}</p>`;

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
    expand.title = open ? 'Close full view' : 'Expand console';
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

  const operations = new Map(KS.operations.map(operation => [operation.id, operation]));
  const route = item => './workbench.html?op=' + item.op + '&recipe=' + item.id;
  const recipes = $('#a-recipes');
  const probes = $('#a-probes');
  const preview = $('#a-preview');
  const status = $('#a-status-text');
  const command = $('#a-command');
  let current;

  function selectProbe(index) {
    const probe = current.probes[index];
    const changed = probe.status === 'drift';
    const labels = {
      stable: 'Preserved',
      drift: 'Drift',
      suppressed: 'Suppressed',
      target: current.op === 'inject' ? 'Acquired' : probe.label === 'Rephrase' ? 'Generalized' : 'Target met'
    };
    const before = probe.before ?? 'N/A (not recorded)';
    const longest = Math.max(before.length, probe.after.length);
    const comparison = $('.a-comparison');
    comparison.classList.toggle('a-warning', changed);
    comparison.dataset.length = longest > 52 ? 'long' : longest > 12 ? 'medium' : 'short';
    $('#a-prompt').textContent = probe.prompt;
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
    preview.innerHTML = show ? icon('swap') + 'Before vs After' : icon('terminal') + '--preflight';
  }

  function chooseCase(id) {
    const item = KS.cases[id];
    const operation = operations.get(item.op);
    if (current?.op !== item.op) {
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
    selectProbe(['counterfact','toy'].includes(id) ? 1 : 0);
    showPreflight(false);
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
  chooseCase('eiffel');

  $('#a-operations').innerHTML = KS.operations.map(op => {
    const item = KS.cases[op.recipes[0]];
    return `<article class="a-operation">
      <h3>${icon(op.id)}${op.name}</h3>
      <p><strong>What it does</strong>${op.definition}</p>
      <p><strong>Before → After</strong>${item.probes[0].before} → ${item.probes[0].after}</p>
      <p><strong>Side-effect check</strong>${op.check}</p>
      <p class="a-methods"><strong>Text &nbsp;·&nbsp; Image–Text &nbsp;·&nbsp; ${op.count} algorithms</strong>${op.methods}</p>
      <div class="a-card-links">
        <a href="#console" data-example="${item.id}">Try in console</a>
        <a href="${route(item)}">Open in Workbench ${icon('arrow')}</a>
      </div>
    </article>`;
  }).join('');
  all('[data-example]').forEach(link => link.addEventListener('click', () => {
    chooseCase(link.dataset.example);
    $('.a-cases [aria-pressed=true]').focus({preventScroll: true});
  }));

  $('.a-view-tabs').innerHTML = KS.views.map((view, i) =>
    `<button data-view="${i}">${view.name}</button>`).join('');
  function showView(index) {
    const view = KS.views[index];
    const image = $('.a-view img');
    image.alt = view.name + ' · ' + view.caption;
    image.setAttribute('aria-label', 'Enlarge ' + view.name + ' view');
    $('.a-shot').scrollTop = 0;
    image.src = view.image;
    $('#a-caption').textContent = view.caption;
    all('[data-view]').forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === index)));
  }
  all('[data-view]').forEach((tab, index) => tab.addEventListener('click', () => showView(index)));
  showView(0);
})();
