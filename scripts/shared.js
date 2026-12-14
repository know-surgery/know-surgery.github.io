/* Shared static widgets. The only remote player is explicitly started by the visitor. */
(() => {
  'use strict';
  const locale = window.KSLocale;
  const {t} = locale;
  let data = locale.data;
  const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const icon = (path, size = 17) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${path}</svg>`;
  const linkIcon = icon('<path d="M6 18 18 6M6 6h12v12"/>',15);
  const copyIcon = icon('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M15 6V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h1"/>');
  const doneIcon = icon('<path d="m4 12 5 5L20 6"/>');
  const resetCopy = new WeakMap();
  async function copy(button, value) {
    const previous = resetCopy.get(button);
    const label = previous ? previous.label : [...button.childNodes];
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
    button.innerHTML = ok ? doneIcon + t(' Copied!',' 已复制') : t('Select & copy','请手动复制');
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
    const timer = setTimeout(() => { button.replaceChildren(...label); delete button.dataset.copied; resetCopy.delete(button); }, 2100);
    resetCopy.set(button,{timer,label});
    return ok;
  }
  function segmented(options, label, key) {
    return `<div class="ks-choice" role="group" aria-label="${label}">${options.map(([value,name],i)=>
      `<button type="button" data-${key}="${value}" aria-pressed="${i===0}">${escape(name)}</button>`
    ).join('')}</div>`;
  }
  // Selection is keyed by widget, independent of the displayed option labels.
  const selected = new WeakMap();
  function select(root, key, callback) {
    const buttons = [...root.querySelectorAll(`[data-${key}]`)];
    const show = button => {
      buttons.forEach(b => b.setAttribute('aria-pressed',String(b===button)));
      selected.set(root,button.getAttribute('data-'+key));
      callback(selected.get(root));
    };
    buttons.forEach(b => b.addEventListener('click',()=>show(b)));
    show(buttons.find(b=>b.dataset[key]===selected.get(root)) || buttons[0]);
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
    root.innerHTML = table('toolkit',data.toolkit,t('Table 1 · Toolkit comparison','表 1 · 工具对比'),
      t('Input forms cover structured QA, free text and image–text inputs. Knowledge types cover facts, events, procedures and rules. Varied indicates partial coverage, diverse indicates all forms or types.',
        '输入形式包括结构化问答、自由文本和图文。知识类型包括事实、事件、流程和规则。“部分覆盖”表示支持多种形式或类型，“全部覆盖”表示支持该列列出的所有形式或类型。'));
  }
  function agent(root) {
    const [a,b] = data.agent.rows;
    const summary = [[t('Tasks completed','完成任务'),a[1]+' → '+b[1]],[t('Protocol checks','通过流程检查'),a[2]+' → '+b[2]],[t('Tokens','词元数'),data.agent.tokenChange]];
    root.innerHTML=`<div class="ks-summary">${summary.map(([k,v])=>`<div><span>${k}</span><strong>${v}</strong></div>`).join('')}</div>`+
      table('agent',data.agent,t('Table 4 · Six coding-agent tasks','表 4 · 编程智能体的六项任务'),
        t('Full counts completed deliverables. Turns, calls, tokens and time are per-task averages. With Skills, the agent completes all six tasks but takes longer.',
          '完成任务数按完整交付的成果统计。交互轮次、工具调用次数、词元数和耗时均为每项任务的平均值。使用技能后，智能体完成了全部六项任务，平均耗时也有所增加。'));
  }
  function benchmarks(root) {
    const options=Object.entries(data.benchmarks).map(([key,b])=>[key,b.operation+' · '+b.name]);
    root.innerHTML=segmented(options,t('Benchmark suite','评测基准'),'benchmark')+'<div class="ks-result" aria-live="polite"></div>';
    const result=root.querySelector('.ks-result');
    const bars=root.hasAttribute('data-bars');
    select(root,'benchmark',key=>{
      const bench = data.benchmarks[key];
      let note = t('Bold values mark the best update methods in each column.','粗体标出各列中表现最好的更新方法。');
      if(key==='mllmu') note+=t(' Vanilla and RetainFT are base and retain-set references.','Vanilla 是基础模型，RetainFT 是在保留集上微调的参考模型。');
      if(key==='wikidyk') note+=t(' Original is the unmodified baseline.','Original 是未经更新的基线模型。');
      if(bars) note+=t(' Bars show scores on a 0–100 scale.','条形长度表示 0 到 100 之间的得分。');
      const chart=t('WikiDYK acquisition and generalization bars alongside relative retention for five methods and the original model',
        'WikiDYK 上五种方法与原始模型的知识习得率、泛化率和相对保留率对比');
      result.innerHTML=`<div class="ks-model"><b>${bench.model}</b><span>${bench.context}</span></div>
        <div class="ks-evidence${key==='wikidyk'?' ks-chart':''}"><div>${table(key,bench,bench.table+' · '+bench.operation,note,true,bars)}</div>
        ${key==='wikidyk'?`<img src="./assets/wikidyk_injection.png" data-zoom alt="${chart}">`:''}</div>
        <p class="ks-take">${bench.conclusion}</p>`;
      addZoom(result);
    });
  }
  function skills(root) {
    let current=root.querySelector('[data-skill][aria-pressed=true]')?.dataset.skill;
    const groups=data.skillGroups;
    const options=[['all',t('All ','全部 ')+groups.flatMap(([,names])=>names).length],...groups.map(([name],i)=>[i,name])];
    root.innerHTML=segmented(options,t('Filter skills by task','按任务筛选技能'),'filter')+
      `<div class="ks-catalog" role="group" aria-label="${t('Agent skills','智能体技能')}">${groups.map(([,list],index)=>list.map(name=>
        `<button type="button" data-group="${index}" data-skill="${name}" aria-pressed="false" aria-controls="ks-detail">${name}</button>`
      ).join('')).join('')}</div>
      <section id="ks-detail" aria-label="${t('Selected skill','所选技能')}" aria-live="polite" aria-atomic="true">
        <div><code></code><strong></strong></div><p></p>
        <a target="_blank" rel="noopener">${t('Read Skill','查看技能说明')} ${linkIcon}</a>
      </section>`;
    const choices=[...root.querySelectorAll('[data-skill]')];
    const detail=root.querySelector('#ks-detail');
    const show=btn=>{
      const name=btn.dataset.skill, [title,description]=t(...window.KSSkillHelp[name]);
      current=name;
      choices.forEach(b=>b.setAttribute('aria-pressed',String(btn===b)));
      detail.querySelector('code').textContent=name;
      detail.querySelector('strong').textContent=title;
      detail.querySelector('p').textContent=description;
      detail.querySelector('a').href=`${data.github}/blob/main/.claude/skills/${name}/SKILL.md`;
    };
    choices.forEach(b=>b.onclick=()=>show(b));
    select(root,'filter',key=>{
      choices.forEach(b=>b.hidden=key!=='all' && b.dataset.group!==key);
      show(choices.find(b=>!b.hidden && b.dataset.skill===current)
        ||choices.find(b=>!b.hidden && b.dataset.skill==='plan-surgery')||choices.find(b=>!b.hidden));
    });
  }
  function copyButton(label) {
    return `<button type="button" class="ks-copy" aria-label="${t('Copy ','复制')}${label}">${copyIcon} ${t('Copy','复制')}</button>`;
  }
  function code(root) {
    const keys=Object.keys(data.code);
    root.innerHTML=`<div class="ks-terminal"><div class="ks-bar">${segmented(keys.map((k,i)=>[i,k]),t('Code example','代码示例'),'language')}${copyButton(t('code','代码'))}</div><pre tabindex="0"><code></code></pre></div>`;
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
      <p class="ks-note">${t('Paper (Preprint) · The manuscript PDF is awaiting a public link.','论文预印本 · PDF 公开链接待发布。')}</p>`;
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
    const chapters=root.querySelectorAll('[data-chapter]');
    let current=null;
    // Update the text around the player without replacing the active iframe.
    function describe() {
      const {chapters:labels}=locale.data;
      cover.setAttribute('aria-label',t('Play the Know-Surgery screencast','播放 Know-Surgery 演示视频'));
      cover.querySelector('img').alt=t('Know-Surgery system demonstration','Know-Surgery 系统演示');
      root.querySelector('.ks-chapters').setAttribute('aria-label',t('Video chapters','视频章节'));
      chapters.forEach((b,i)=>{
        b.lastChild.data=labels[i][2];
        b.setAttribute('aria-pressed',String(+b.dataset.chapter===current));
      });
      link.firstChild.data=t('Watch on YouTube ','在 YouTube 观看 ');
      if(current===null) {
        status.textContent=navigator.onLine?t('2:28 · Four chapters','2:28 · 四个章节')
          :t('Offline. Reconnect to play the video.','当前离线。请连接网络后播放视频。');
        return;
      }
      const [,stamp,name]=labels.find(row=>row[0]===current);
      let caption=name;
      if(!navigator.onLine) caption=t('Offline. Reconnect to play this chapter.','当前离线。请连接网络后播放本章节。');
      else if(location.protocol==='file:') caption=t('Local preview. Open this chapter on YouTube or serve the page over HTTP.',
        '本地预览。请前往 YouTube 观看本章节，或通过 HTTP 服务打开此页。');
      status.textContent=stamp+' · '+caption;
      const frame=player.querySelector('iframe');
      if(frame) frame.title=t('Know-Surgery screencast','Know-Surgery 演示')+' · '+name;
    }
    locale.onChange(describe);
    function showPoster() {
      player.querySelector('iframe')?.remove();
      cover.hidden=false;
    }
    function play(start=0) {
      current=start;
      link.href=data.video+'?t='+start;
      showPoster();
      if(navigator.onLine && location.protocol!=='file:') {
        cover.hidden=true;
        player.insertAdjacentHTML('beforeend',`<iframe src="https://www.youtube-nocookie.com/embed/${data.videoId}?start=${start}&amp;autoplay=1&amp;rel=0" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`);
      }
      describe();
    }
    player.onclick=e=>{ if(e.target.closest('.ks-poster')) play(current??0); };
    chapters.forEach(b=>b.onclick=()=>play(+b.dataset.chapter));
    function reset() {
      showPoster();
      current=null;
      link.href=data.video;
      describe();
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
      img.setAttribute('aria-label',t('Enlarge image · ','放大图片 · ')+img.alt);
      img.onclick=()=>zoom(img);
      img.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();zoom(img);}};
    });
  }
  function zoom(img) {
    const dialog=document.createElement('dialog');
    dialog.className='ks-zoom';
    if (img.naturalHeight>img.naturalWidth*0.84) dialog.classList.add('ks-tall');
    dialog.setAttribute('aria-label',img.alt || t('Enlarged figure','放大图片'));
    const actual=t('Actual size','原始尺寸');
    dialog.innerHTML=`<div class="ks-zoom-bar"><button type="button" data-size>${actual}</button><button type="button" aria-label="${t('Close enlarged image','关闭大图')}">${icon('<path d="m6 6 12 12M6 18 18 6"/>',21)}</button></div><div class="ks-image"><img src="${escape(img.currentSrc||img.src)}" alt="${escape(img.alt)}"></div>`;
    document.body.append(dialog);
    dialog.onclick=e=>{
      const b=e.target.closest('button');
      if(b?.hasAttribute('data-size')) b.textContent=dialog.classList.toggle('ks-actual')?t('Fit to view','适应窗口'):actual;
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
    const roots=document.querySelectorAll('[data-ks]');
    function render() {
      data=locale.data;
      roots.forEach(root=>{
        if (root.dataset.ks!=='video') widgets[root.dataset.ks]?.(root);
      });
      addZoom(document);
    }
    render();
    document.querySelectorAll('[data-ks="video"]').forEach(video);
    locale.onChange(render);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();
