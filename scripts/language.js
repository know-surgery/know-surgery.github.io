/* Keep English in the page source. A language change only updates display text. */
(() => {
  'use strict';
  const key='know-surgery.language';
  const valid=value=>value==='en'||value==='zh';
  function saved() {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  const requested=new URLSearchParams(location.search).get('lang');
  let lang=valid(requested)?requested:(saved()==='zh'?'zh':'en');
  let explicit=valid(requested);
  const t=(en,zh)=>lang==='zh'?zh:en;
  const toggle=document.querySelector('.ks-lang');
  const renderers=[];
  const fixed=[];

  // Only replace the annotated text node. SVG icons, child controls and listeners stay in place.
  document.querySelectorAll('[data-zh]').forEach(el=>{
    const node=[...el.childNodes].find(n=>n.nodeType===Node.TEXT_NODE&&n.data.trim());
    const original=node.data;
    fixed.push(()=>{node.data=t(original,el.dataset.zh);});
  });
  for (const attr of ['content','aria-label','alt','title']) {
    document.querySelectorAll('[data-zh-'+attr+']').forEach(el=>{
      const en=el.getAttribute(attr),zh=el.getAttribute('data-zh-'+attr);
      fixed.push(()=>el.setAttribute(attr,t(en,zh)));
    });
  }

  // Relative links also work when localStorage is blocked, or when opened from disk.
  function link(href) {
    const [page,hash]=href.split('#');
    const [file,query]=page.split('?');
    const params=new URLSearchParams(query);
    if (explicit||lang==='zh') params.set('lang',lang);
    else params.delete('lang');
    const suffix=params.toString();
    return file+(suffix?'?'+suffix:'')+(hash?'#'+hash:'');
  }
  function apply() {
    document.documentElement.lang=t('en','zh-CN');
    toggle.lang=t('zh-CN','en');
    toggle.querySelector('span').textContent=t('中文','EN');
    toggle.title=t('切换到中文','Switch to English');
    toggle.setAttribute('aria-label',toggle.title);
    toggle.hidden=false;
    fixed.forEach(render=>render());
    renderers.forEach(render=>render());
    document.querySelectorAll('a[href^="./index.html"],a[href^="./workbench.html"]').forEach(a=>{
      a.setAttribute('href',link(a.getAttribute('href')));
    });
  }
  function remember() {
    try { localStorage.setItem(key,lang); } catch { /* Keep the URL preference. */ }
  }
  function switchTo(next) {
    lang=next;
    explicit=true;
    if (location.protocol!=='file:') {
      const url=new URL(location.href);
      url.searchParams.set('lang',lang);
      history.replaceState(history.state,'',url);
    }
    apply();
  }
  window.KSLocale={
    t,link,
    get data(){return t(window.KS,window.KSChinese);},
    onChange(fn){renderers.push(fn);},
    gloss(el,probe) {
      el.hidden=!probe.gloss;
      el.textContent=probe.gloss||'';
    }
  };
  toggle.addEventListener('click',()=>{switchTo(t('zh','en'));remember();});
  window.addEventListener('pageshow',event=>{
    const preference=saved();
    if(event.persisted && valid(preference) && preference!==lang) switchTo(preference);
  });
  if (explicit) remember();
  apply();
})();
