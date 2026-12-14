(() => {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const {cases, operations, startup, github} = window.KS;
  const {copy, httpUrl} = window.KSUI;
  const config = window.KS_SITE_CONFIG;
  const operation = id => operations.find(op=>op.id===id);
  const state = {recipe:null, approved:false};
  const previewHint = $('#context').textContent;
  const previewTitle = document.title;
  const statusText = {target:'Target Met', stable:'Preserved', drift:'Side-Effect Drift', suppressed:'Suppressed'};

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
    choose('operation',item.op);
    choose('recipe',item.id);
    if (writeUrl) reflectRecipe();
    $('#model').textContent = item.model;
    $('#dataset').textContent = item.dataset;
    $('#target').textContent = item.target;
    $('#probe-list').replaceChildren(...item.probes.flatMap(p=>[text('dt',p.label),text('dd',p.prompt)]));
    setPreflight(item.preflight);
    setReproduction(item.reproduce);
    $('#repro-note').textContent = 'Use the matching model and dataset.'+
      (item.id==='toy'?' WISE runs the full zsRE suite, which includes case #00907.':'');
    $('#commands').open = false;
    phase(false);
  }
  all('[data-operation]').forEach(b=>b.onclick=()=>{
    const op = operation(b.dataset.operation);
    if (op.id!==state.recipe.op) selectRecipe(cases[op.recipes[0]]);
  });

  function showProbe(index) {
    const p = state.recipe.probes[index];
    all('[data-probe]').forEach(b=>pressed(b,Number(b.dataset.probe)===index));
    $('#prompt').textContent = p.prompt;
    $('#before').textContent = p.before ?? 'N/A (not recorded)';
    $('#after').textContent = p.after;
    const length = Math.max(p.before?.length ?? 0,p.after.length);
    $('.compare').classList.toggle('short',length<=20);
    $('.compare').classList.toggle('long',length>36);
    $('#before').classList.toggle('missing',p.before===null);
    $('#answers').dataset.status = p.status;
    $('#verdict').replaceChildren(statusIcon(p.status),statusText[p.status]);
  }
  function replay() {
    state.approved = true;
    const item = state.recipe;
    $('#probe-buttons').replaceChildren(...item.probes.map((p,i)=>{
      const button = document.createElement('button');
      button.dataset.probe = i;
      button.dataset.status = p.status;
      button.append(p.label,statusIcon(p.status));
      button.setAttribute('aria-label',p.label+' · '+statusText[p.status]);
      button.onclick = ()=>showProbe(i);
      return button;
    }));
    $('#delta').textContent = item.delta;
    showProbe(0);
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
  $('#repo').href = github;
  if (hosted) {
    $('#hosted').href=hosted;
    $('#hosted').hidden=false;
  }
  function validateAddress(showError) {
    const url = httpUrl(address.value);
    const invalid = !url && showError;
    $('#local-address').hidden = address.value===local;
    address.setAttribute('aria-invalid',String(invalid));
    $('#url-error').textContent = invalid?'Enter a full http:// or https:// address with a host and no credentials.':'';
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
    all('[data-startup]').forEach(b=>pressed(b,Number(b.dataset.startup)===index));
    setStartup(startup[index][1]);
    $('#startup-hint').textContent=index===0
      ?'You’ll need uv, Python 3.11+ and npm. Once the server starts, open the local address above.'
      :'Start Docker, then build and run the WebUI with this command. Open the local address once the server starts.';
  }
  startup.forEach(([label],i)=>{
    const b=text('button',label);
    b.dataset.startup=i;
    b.onclick=()=>startupChoice(i);
    $('#startup-choices').append(b);
  });
  startupChoice(0);

  function mode() {
    const connect=location.hash==='#connect';
    all('[data-mode]').forEach(link=>{
      if ((link.dataset.mode==='connect')===connect) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
    $('#recordings').hidden=connect;
    $('#connection').hidden=!connect;
    $('#context').textContent=connect
      ?'Open your local or remote Know-Surgery WebUI in a new tab to edit live model weights.'
      :previewHint;
    document.title=connect?'Connect Live GUI · Know-Surgery':previewTitle;
  }
  window.addEventListener('hashchange',mode);
  window.addEventListener('popstate',()=>{
    if (location.protocol!=='file:') selectRecipe(getRecipe(),false);
  });
  selectRecipe(getRecipe(),false);
  mode();
})();
