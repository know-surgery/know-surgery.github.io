(() => {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const locale = window.KSLocale;
  const {t} = locale;
  let {cases, operations, startup} = locale.data;
  const {copy, httpUrl} = window.KSUI;
  const config = window.KS_SITE_CONFIG;
  const operation = id => operations.find(op=>op.id===id);
  const state = {recipe:null, approved:false, probe:0, startup:0};
  const previewHint = $('#context').textContent;
  const previewTitle = document.title;
  const statusText = {
    target:['Target Met','达到目标'], stable:['Preserved','保持不变'],
    drift:['Side-Effect Drift','出现副作用'], suppressed:['Suppressed','已抑制']
  };

  function text(tag, value) {
    const el = document.createElement(tag);
    el.textContent = value;
    return el;
  }
  function statusIcon(status) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('aria-hidden','true');
    const use = document.createElementNS(svg.namespaceURI,'use');
    use.setAttribute('href',status==='drift'?'#i-drift':'#i-check');
    svg.append(use);
    return svg;
  }
  function pressed(button, value) {
    button.setAttribute('aria-pressed',String(value));
  }
  function choose(key,value) {
    all('[data-'+key+']').forEach(b=>pressed(b,b.dataset[key]===value));
  }
  function getRecipe() {
    const query = new URLSearchParams(location.search);
    const key = query.get('recipe');
    const item = Object.hasOwn(cases,key) ? cases[key] : null;
    const op = operation(query.get('op')) || operation(item?.op) || operation('edit');
    return item?.op === op.id ? item : cases[op.recipes[0]];
  }
  function reflectRecipe() {
    // Browsers may disallow rewriting a file URL. The preview itself stays usable.
    if (location.protocol === 'file:') return;
    const url = new URL(location.href);
    url.searchParams.set('op',state.recipe.op);
    url.searchParams.set('recipe',state.recipe.id);
    history.replaceState(null,'',url);
  }

  function phase(results) {
    const showAudit = state.approved && results;
    $('#phase-results').disabled = !state.approved;
    pressed($('#phase-review'),!showAudit);
    pressed($('#phase-results'),showAudit);
    $('#preflight').hidden = showAudit;
    $('#audit').hidden = !showAudit;
  }
  function makeRecipes(op) {
    $('#definition').textContent = op.definition;
    $('#mechanism').textContent = op.mechanism;
    $('#recipes').replaceChildren(...op.recipes.map(key=>{
      const item = cases[key];
      const button = document.createElement('button');
      button.dataset.recipe = key;
      button.append(text('span',item.name),text('strong',item.method));
      button.setAttribute('aria-label',item.name+' · '+item.method);
      button.onclick = ()=>selectRecipe(item);
      return button;
    }));
  }
  function selectRecipe(item, writeUrl=true) {
    if (item === state.recipe) return;
    if (item.op !== state.recipe?.op) makeRecipes(operation(item.op));
    state.recipe = item;
    state.approved = false;
    state.probe = 0;
    if (writeUrl) reflectRecipe();
    $('#commands').open = false;
    phase(false);
    renderRecipe();
  }
  function renderRecipe() {
    const item = state.recipe;
    choose('operation',item.op);
    choose('recipe',item.id);
    $('#model').textContent = item.model;
    $('#dataset').textContent = item.dataset;
    $('#target').textContent = item.target;
    $('#probe-list').replaceChildren(...item.probes.flatMap(p=>{
      const question = text('span',p.prompt);
      question.lang = 'en';
      const details = document.createElement('dd');
      details.append(question);
      if (p.gloss) {
        const gloss = text('div',p.gloss);
        gloss.className = 'ks-gloss';
        details.append(gloss);
      }
      return [text('dt',p.label),details];
    }));
    setPreflight(item.preflight);
    setReproduction(item.reproduce);
    $('#repro-note').textContent = t('Use the matching model and dataset.','请使用与示例一致的模型和数据集。')+
      (item.id==='toy'?t(' WISE runs the full zsRE suite, which includes case #00907.','WISE 会运行完整的 zsRE 评测集，包含第 00907 号样例。'):'');
    if (state.approved) renderResults();
  }
  all('[data-operation]').forEach(b=>b.onclick=()=>{
    const op = operation(b.dataset.operation);
    if (op.id!==state.recipe.op) selectRecipe(cases[op.recipes[0]]);
  });

  function showProbe(index) {
    state.probe = index;
    const p = state.recipe.probes[index];
    all('[data-probe]').forEach(b=>pressed(b,Number(b.dataset.probe)===index));
    $('#prompt').textContent = p.prompt;
    locale.gloss($('#gloss'),p);
    $('#before').lang = p.before===null ? document.documentElement.lang : 'en';
    $('#before').textContent = p.before ?? t('N/A (not recorded)','N/A（未记录）');
    $('#after').textContent = p.after;
    const length = Math.max(p.before?.length ?? 0,p.after.length);
    $('.compare').classList.toggle('short',length<=20);
    $('.compare').classList.toggle('long',length>36);
    $('#before').classList.toggle('missing',p.before===null);
    $('#answers').dataset.status = p.status;
    $('#verdict').replaceChildren(statusIcon(p.status),t(...statusText[p.status]));
  }
  function renderResults() {
    const item = state.recipe;
    $('#probe-buttons').replaceChildren(...item.probes.map((p,i)=>{
      const button = document.createElement('button');
      button.dataset.probe = i;
      button.dataset.status = p.status;
      button.append(p.label,statusIcon(p.status));
      button.setAttribute('aria-label',p.label+' · '+t(...statusText[p.status]));
      button.onclick = ()=>showProbe(i);
      return button;
    }));
    $('#delta').textContent = item.delta;
    showProbe(state.probe);
  }
  function replay() {
    state.approved = true;
    renderResults();
    phase(true);
    $('#phase-results').focus({preventScroll:true});
    if ($('#review').getBoundingClientRect().top < 0) $('#review').scrollIntoView();
  }
  $('#phase-review').onclick = ()=>phase(false);
  $('#phase-results').onclick = ()=>phase(true);
  $('#approve').onclick = replay;

  // Tie copy feedback to one command. A different recipe always gets a fresh button.
  function command(control, code) {
    const template = $(control).cloneNode(true);
    const source = $(code);
    return value=>{
      source.textContent=value;
      const button=template.cloneNode(true);
      if (control==='#copy-repro') {
        button.lastChild.data=t('Copy reproduction command','复制复现命令');
      } else {
        button.lastChild.data=t('Copy','复制');
        button.setAttribute('aria-label',t(template.getAttribute('aria-label'),
          control==='#copy-startup'?'复制启动命令':'复制预检命令'));
      }
      $(control).replaceWith(button);
      button.onclick=async()=>{
        if (await copy(button,value) || !button.isConnected) return;
        if (code==='#repro-code') $('#commands').open=true;
        const range = document.createRange();
        range.selectNodeContents(source);
        const selection=window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      };
    };
  }
  const setPreflight=command('#copy-preflight','#preflight-code');
  const setReproduction=command('#copy-repro','#repro-code');
  const setStartup=command('#copy-startup','#startup-code');

  // Connect only on a deliberate submit. The static site makes no backend requests.
  const address = $('#gui-url');
  const local = config.defaultLocalUrl;
  const hosted = httpUrl(config.liveWorkbenchUrl);
  $('#repo').href = locale.data.github;
  if (hosted) {
    $('#hosted').href=hosted;
    $('#hosted').hidden=false;
  }
  function validateAddress(showError) {
    const url = httpUrl(address.value);
    const invalid = !url && showError;
    $('#local-address').hidden = address.value===local;
    address.setAttribute('aria-invalid',String(invalid));
    $('#url-error').textContent = invalid?t('Enter a full http:// or https:// address with a host and no credentials.',
      '请输入以 http:// 或 https:// 开头的完整地址，包含主机名或 IP 地址，请勿填写用户名或密码。'):'';
    return url;
  }
  function resetAddress() {
    address.value=local;
    validateAddress(false);
  }
  $('#local-address').onclick = ()=>{ resetAddress();address.focus(); };
  address.oninput = ()=>validateAddress(address.getAttribute('aria-invalid')==='true');
  $('#connection form').onsubmit = e=>{
    e.preventDefault();
    const url = validateAddress(true);
    if (!url) { address.focus(); return; }
    window.open(url,'_blank','noopener,noreferrer');
  };
  resetAddress();

  function startupChoice(index) {
    state.startup=index;
    all('[data-startup]').forEach(b=>pressed(b,Number(b.dataset.startup)===index));
    setStartup(startup[index][1]);
    $('#startup-hint').textContent=index===0
      ?t('You’ll need uv, Python 3.11+ and npm. Once the server starts, open the local address above.',
         '请先安装 uv、Python 3.11 或更高版本和 npm。服务启动后，打开上方的本机地址。')
      :t('Start Docker, then build and run the WebUI with this command. Open the local address once the server starts.',
         '启动 Docker，执行此命令构建并运行工作台。服务启动后，打开上方的本机地址。');
  }
  function renderStartup() {
    $('#startup-choices').replaceChildren(...startup.map(([label],i)=>{
      const b=text('button',label);
      b.dataset.startup=i;
      b.onclick=()=>startupChoice(i);
      return b;
    }));
    startupChoice(state.startup);
  }

  function mode() {
    const connect=location.hash==='#connect';
    all('[data-mode]').forEach(link=>{
      if ((link.dataset.mode==='connect')===connect) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
    $('#recordings').hidden=connect;
    $('#connection').hidden=!connect;
    $('#context').textContent=connect
      ?t('Open your local or remote Know-Surgery WebUI in a new tab to edit live model weights.',
         '在新标签页中打开本机或远程 Know-Surgery 工作台，即可更新实际模型的权重。')
      :t(previewHint,'这里回放的是实际硬件上的实验记录。要更新模型权重，请连接本机或远程工作台。');
    document.title=connect?t('Connect Live GUI · Know-Surgery','连接真实工作台 · Know-Surgery')
      :t(previewTitle,'工作台交互预览 · Know-Surgery');
  }
  window.addEventListener('hashchange',mode);
  window.addEventListener('popstate',()=>{
    if (location.protocol!=='file:') selectRecipe(getRecipe(),false);
  });
  selectRecipe(getRecipe(),false);
  renderStartup();
  mode();
  locale.onChange(()=>{
    ({cases,operations,startup}=locale.data);
    state.recipe=cases[state.recipe.id];
    makeRecipes(operation(state.recipe.op));
    renderRecipe();
    renderStartup();
    validateAddress(address.getAttribute('aria-invalid')==='true');
    mode();
  });
})();
