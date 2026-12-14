/* Shared static widgets. The only remote player is explicitly started by the visitor. */
(() => {
  'use strict';
  const data = window.KS;
  const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const icon = (path, size = 17) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${path}</svg>`;
  const linkIcon = icon('<path d="M6 18 18 6M6 6h12v12"/>',15);
  const copyIcon = icon('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M15 6V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h1"/>');
  const doneIcon = icon('<path d="m4 12 5 5L20 6"/>');
  const resetCopy = new WeakMap();
  async function copy(button, value) {
    const previous = resetCopy.get(button);
    const label = previous ? previous.label : button.innerHTML;
    if(previous) clearTimeout(previous.timer);
    let ok = false;
    try { await navigator.clipboard.writeText(value); ok = true; } catch (_) {
      const field = document.createElement('textarea');
      field.value = value;
      field.setAttribute('readonly','');
      field.style.cssText = 'position:fixed;inset:0 auto auto 0;opacity:0';
      document.body.append(field);
      field.select();
      try { ok = document.execCommand('copy'); } catch (_) { /* Permit manual selection. */ }
      field.remove();
      button.focus({preventScroll:true});
    }
    button.setAttribute('aria-live','polite');
    button.innerHTML = ok ? doneIcon + ' Copied!' : 'Select & copy';
    button.dataset.copied = String(ok);
    if (!ok) {
      const code = button.closest('.ks-step, [data-ks]')?.querySelector('pre');
      if (code) {
        const range = document.createRange();
        range.selectNodeContents(code);
        getSelection().removeAllRanges();
        getSelection().addRange(range);
      }
    }
    const timer = setTimeout(() => { button.innerHTML = label; delete button.dataset.copied; resetCopy.delete(button); }, 2100);
    resetCopy.set(button,{timer,label});
    return ok;
  }
  function segmented(options, label, key) {
    return `<div class="ks-choice" role="group" aria-label="${label}">${options.map(([value,name],i)=>
      `<button type="button" data-${key}="${value}" aria-pressed="${i===0}">${escape(name)}</button>`
    ).join('')}</div>`;
  }
  function select(root, key, callback) {
    const buttons = [...root.querySelectorAll(`[data-${key}]`)];
    const show = button => {
      buttons.forEach(b => b.setAttribute('aria-pressed',String(b===button)));
      callback(button.getAttribute('data-'+key));
    };
    buttons.forEach(b => b.addEventListener('click',()=>show(b)));
    show(buttons[0]);
  }
  function table(id, set, label, note, numeric = false, bars = false) {
    const {columns, rows, references=0} = set;
    const isLow = col => id==='mllmu' && col % 2 === 1;
    const best = numeric ? columns.map((_,col) => (isLow(col)?Math.min:Math.max)(...rows.slice(references).map(row=>Number(row[col])))) : [];
    return `<div class="ks-table-wrap" role="region" aria-label="${escape(label)}" tabindex="0">
      <table data-table="${id}" class="ks-table${numeric?' ks-numeric':''}"><caption>${label}</caption>
      <thead><tr>${columns.map((col,i)=>`<th scope="col">${col}${numeric&&i?(isLow(i)?' ↓':' ↑'):''}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((row,j)=>`<tr class="${j<references?'ks-ref':!numeric&&j===rows.length-1?'ks-our':''}">${row.map((v,i)=>{
        if (!i) return `<th scope="row">${v}</th>`;
        const top = numeric && j>=references && Number(v)===best[i];
        const bar = bars?`<i aria-hidden="true" style="--ks-width:${Number(v)}%"></i>`:'';
        const state = top?'ks-winner':v==='✓'?'ks-yes':v==='✗'?'ks-no':'';
        return `<td class="${state}">${bar}${top?`<strong>${v}</strong>`:v}</td>`;
      }).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="ks-note">${note}</p>`;
  }
  function toolkit(root) {
    root.innerHTML = table('toolkit',data.toolkit,'Table 1 · Toolkit comparison',
      'Input forms cover structured QA, free text and image–text inputs. Knowledge types cover facts, events, procedures and rules. Varied indicates partial coverage, diverse indicates all forms or types.');
  }
  function agent(root) {
    const [a,b] = data.agent.rows;
    const summary = [['Tasks completed',a[1]+' → '+b[1]],['Protocol checks',a[2]+' → '+b[2]],['Tokens',data.agent.tokenChange]];
    root.innerHTML=`<div class="ks-summary">${summary.map(([k,v])=>`<div><span>${k}</span><strong>${v}</strong></div>`).join('')}</div>`+
      table('agent',data.agent,'Table 4 · Six coding-agent tasks',
        'Full counts completed deliverables. Turns, calls, tokens and time are per-task averages. With Skills, the agent completes all six tasks but takes longer.');
  }
  function benchmarks(root) {
    const options=Object.entries(data.benchmarks).map(([key,b])=>[key,b.operation+' · '+b.name]);
    root.innerHTML=segmented(options,'Benchmark suite','benchmark')+'<div class="ks-result" aria-live="polite"></div>';
    const result=root.querySelector('.ks-result');
    const bars=root.hasAttribute('data-bars');
    select(root,'benchmark',key=>{
      const bench = data.benchmarks[key];
      let note = 'Bold values mark the best update methods in each column.';
      if(key==='mllmu') note+=' Vanilla and RetainFT are base and retain-set references.';
      if(key==='wikidyk') note+=' Original is the unmodified baseline.';
      if(bars) note+=' Bars show scores on a 0–100 scale.';
      result.innerHTML=`<div class="ks-model"><b>${bench.model}</b><span>${bench.context}</span></div>
        <div class="ks-evidence${key==='wikidyk'?' ks-chart':''}"><div>${table(key,bench,bench.table+' · '+bench.operation,note,true,bars)}</div>
        ${key==='wikidyk'?'<img src="./assets/wikidyk_injection.png" data-zoom alt="WikiDYK acquisition and generalization bars alongside relative retention for five methods and the original model">':''}</div>
        <p class="ks-take">${bench.conclusion}</p>`;
      addZoom(result);
    });
  }
  const skillHelp={
    'setup-env':['Check the environment','Check Python packages, devices and cached models before the first run on a machine.'],
    'inspect-repo':['Check coverage','Find registered models, datasets and recipes when choosing a supported workflow.'],
    'plan-surgery':['Plan a knowledge update','Choose the operation, model, data, methods and case budget. Review the plan before committing GPU time.'],
    'normalize-knowledge':['Prepare raw records','Convert notes or structured records into consistent inputs for an update.'],
    'build-cases':['Build evaluation cases','Pair the intended change with prompts that test for unintended changes.'],
    'add-multimodal-case':['Prepare image–text inputs','Check image references and pair each image with text targets and probes.'],
    'run-inject':['Inject knowledge','Run a reviewed injection recipe and check both acquisition and retention.'],
    'run-edit':['Edit a fact','Target a specific association and test whether nearby facts also changed.'],
    'run-unlearn':['Evaluate unlearning','Compare forget and retain responses after a targeted unlearning run.'],
    'smoke-test':['Try a small sample','Check a few cases for model loading and saved outputs before scaling up.'],
    'batch-sweep':['Prepare a sweep','Turn a reviewed plan into commands for each method and random seed.'],
    'aggregate-results':['Collect results','Gather measurements from saved runs with their source and checkpoint locations.'],
    'compare-methods':['Check comparability','Compare results after checking the data, evaluation protocol and run budgets.'],
    'generate-report':['Write a report','Summarize recorded outcomes, including missing measurements and limitations.'],
    'reproduce-run':['Reconstruct a run','Recover the inputs and command behind a saved result before repeating it.'],
    'add-model':['Register a checkpoint','Check the configuration and layer mapping for a new local or hosted model.'],
    'add-dataset':['Register a dataset','Map new records to a supported data format and validate the configuration.'],
    'debug-ui':['Trace a WebUI issue','Inspect a mismatch between a WebUI action and the corresponding CLI recipe.'],
    'release-checklist':['Prepare a release','Check package contents, documentation and public artifacts before distribution.']
  };
  function skills(root) {
    const groups=data.skillGroups;
    const options=[['all','All '+groups.flatMap(([,names])=>names).length],...groups.map(([name],i)=>[i,name])];
    root.innerHTML=segmented(options,'Filter skills by task','filter')+
      `<div class="ks-catalog" role="group" aria-label="Agent skills">${groups.map(([,list],index)=>list.map(name=>
        `<button type="button" data-group="${index}" data-skill="${name}" aria-pressed="false" aria-controls="ks-detail">${name}</button>`
      ).join('')).join('')}</div>
      <section id="ks-detail" aria-label="Selected skill" aria-live="polite" aria-atomic="true">
        <div><code></code><strong></strong></div><p></p>
        <a target="_blank" rel="noopener">Read Skill ${linkIcon}</a>
      </section>`;
    const choices=[...root.querySelectorAll('[data-skill]')];
    const detail=root.querySelector('#ks-detail');
    const show=btn=>{
      const name=btn.dataset.skill, [title,description]=skillHelp[name];
      choices.forEach(b=>b.setAttribute('aria-pressed',String(btn===b)));
      detail.querySelector('code').textContent=name;
      detail.querySelector('strong').textContent=title;
      detail.querySelector('p').textContent=description;
      detail.querySelector('a').href=`${data.github}/blob/main/.claude/skills/${name}/SKILL.md`;
    };
    choices.forEach(b=>b.onclick=()=>show(b));
    select(root,'filter',key=>{
      choices.forEach(b=>b.hidden=key!=='all' && b.dataset.group!==key);
      show(choices.find(b=>!b.hidden && b.dataset.skill==='plan-surgery')||choices.find(b=>!b.hidden));
    });
  }
  function copyButton(label) {
    return `<button type="button" class="ks-copy" aria-label="Copy ${label}">${copyIcon} Copy</button>`;
  }
  function code(root) {
    const keys=Object.keys(data.code);
    root.innerHTML=`<div class="ks-terminal"><div class="ks-bar">${segmented(keys.map((k,i)=>[i,k]),'Code example','language')}${copyButton('code')}</div><pre tabindex="0"><code></code></pre></div>`;
    const content=root.querySelector('code');
    select(root,'language',i=>{content.textContent=data.code[keys[i]];});
    root.querySelector('.ks-copy').onclick=e=>copy(e.currentTarget,content.textContent);
  }
  function quickstart(root) {
    root.innerHTML=data.quickstart.map(([label,cmd])=>`<div class="ks-step"><div class="ks-bar"><strong>${label}</strong>${copyButton(label)}</div><pre><code>${escape(cmd)}</code></pre></div>`).join('');
    root.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>copy(b,data.quickstart[i][1]));
  }
  function bibtex(root) {
    root.innerHTML=`<div class="ks-terminal"><div class="ks-bar"><strong>BibTeX</strong>${copyButton('BibTeX')}</div><pre tabindex="0"><code>${escape(data.bibtex)}</code></pre></div>
      <p class="ks-note">Paper (Preprint) · The manuscript PDF is awaiting a public link.</p>`;
    root.querySelector('.ks-copy').onclick=e=>copy(e.currentTarget,data.bibtex);
  }
  const players=new Set();
  function video(root) {
    const poster=`<button type="button" class="ks-poster" aria-label="Play the Know-Surgery screencast"><img src="./assets/video-poster.png" alt="Know-Surgery system demonstration" width="1920" height="1080" loading="lazy">
      <span>${icon('<path d="M7 4v16l13-8Z" fill="currentColor"/>',26)} 2:28</span></button>`;
    root.innerHTML=`<div class="ks-player">${poster}</div><div class="ks-chapters" role="group" aria-label="Video chapters">
      ${data.chapters.map(([time,stamp,name])=>`<button type="button" data-chapter="${time}" aria-pressed="false"><span>${stamp}</span>${escape(name)}</button>`).join('')}</div>
      <div class="ks-video-info"><span role="status"></span><a href="${data.video}" target="_blank" rel="noopener">Watch on YouTube ${linkIcon}</a></div>`;
    const player=root.querySelector('.ks-player'), status=root.querySelector('[role=status]'), link=root.querySelector('a');
    const cover=player.querySelector('.ks-poster');
    let current=0;
    function showPoster() {
      player.querySelector('iframe')?.remove();
      cover.hidden=false;
    }
    function play(start=0) {
      current=start;
      root.querySelectorAll('[data-chapter]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.chapter===start)));
      const chapter=data.chapters.find(row=>row[0]===start);
      link.href=data.video+'?t='+start;
      status.textContent=chapter[1]+' · '+chapter[2];
      if (!navigator.onLine || location.protocol==='file:') {
        showPoster();
        status.textContent=chapter[1]+(!navigator.onLine?' · Offline. Reconnect to play this chapter.':' · Local preview. Open this chapter on YouTube or serve the page over HTTP.');
        return;
      }
      showPoster();
      cover.hidden=true;
      player.insertAdjacentHTML('beforeend',`<iframe title="Know-Surgery screencast · ${escape(chapter[2])}" src="https://www.youtube-nocookie.com/embed/${data.videoId}?start=${start}&amp;autoplay=1&amp;rel=0" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`);
    }
    player.onclick=e=>{ if(e.target.closest('.ks-poster')) play(current); };
    root.querySelectorAll('[data-chapter]').forEach(b=>b.onclick=()=>play(+b.dataset.chapter));
    function reset() {
      showPoster();
      current=0;
      link.href=data.video;
      root.querySelectorAll('[data-chapter]').forEach(b=>b.setAttribute('aria-pressed','false'));
      status.textContent=!navigator.onLine?'Offline. Reconnect to play the video.':'2:28 · Four chapters';
    }
    players.add(reset);
    window.addEventListener('offline',reset);
    window.addEventListener('online',reset);
    reset();
  }
  function addZoom(root) {
    root.querySelectorAll('img[data-zoom]').forEach(img=>{
      if(img.closest('button,a')) return;
      img.tabIndex=0;
      img.setAttribute('role','button');
      img.setAttribute('aria-label','Enlarge image: '+img.alt);
      img.onclick=()=>zoom(img);
      img.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();zoom(img);}};
    });
  }
  function zoom(img) {
    const dialog=document.createElement('dialog');
    dialog.className='ks-zoom';
    if (img.naturalHeight>img.naturalWidth*0.84) dialog.classList.add('ks-tall');
    dialog.setAttribute('aria-label',img.alt || 'Enlarged figure');
    dialog.innerHTML=`<div class="ks-zoom-bar"><button type="button" data-size>Actual size</button><button type="button" aria-label="Close enlarged image">${icon('<path d="m6 6 12 12M6 18 18 6"/>',21)}</button></div><div class="ks-image"><img src="${escape(img.currentSrc||img.src)}" alt="${escape(img.alt)}"></div>`;
    document.body.append(dialog);
    dialog.onclick=e=>{
      const b=e.target.closest('button');
      if(b?.hasAttribute('data-size')) b.textContent=dialog.classList.toggle('ks-actual')?'Fit to view':'Actual size';
      else if(b||e.target===dialog) dialog.close();
    };
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    dialog.showModal();
  }
  function httpUrl(input) {
    const text=String(input??'').trim();
    if (!/^https?:\/\/[^\s/\\?#]/i.test(text) || /[\s\\]/.test(text)) return '';
    try {
      const url=new URL(text);
      if (!url.hostname || url.username || url.password) return '';
      return url.href;
    } catch (_) { return ''; }
  }
  window.KSUI={copy,zoom,httpUrl,stopVideo:()=>players.forEach(reset=>reset())};
  const widgets={toolkit,agent,benchmarks,skills,quickstart,code,bibtex,video};
  function init() {
    const site=window.KS_SITE_CONFIG||{};
    const live=httpUrl(site.liveWorkbenchUrl);
    if(live) document.querySelectorAll('a[data-launch]').forEach(link=>{
      link.href=live;
      link.target='_blank';
      link.rel='noopener noreferrer';
    });
    const url=httpUrl(site.siteUrl);
    if(url){
      const page=location.pathname.endsWith('/workbench.html')?'workbench.html':'';
      const canonical=document.querySelector('link[rel=canonical]') || document.createElement('link');
      canonical.rel='canonical';
      canonical.href=new URL(page,url.endsWith('/')?url:url+'/').href;
      document.head.append(canonical);
    }
    document.querySelectorAll('[data-ks]').forEach(root=>widgets[root.dataset.ks]?.(root));
    addZoom(document);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();
