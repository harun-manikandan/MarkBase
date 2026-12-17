const IR = (function () {
  'use strict';
  let root = null, onChange = null, busy = false;

  const esc = (s) => (s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

  const inlineRender = (raw) => {
    let h = esc(raw);
    h = h.replace(/!\[([^\]]*)\]\(([^)]+)\)/g,'<img src="$2" alt="$1" style="max-width:100%;border-radius:8px;margin:6px 0">');
    h = h.replace(/\[([^\]]+)\]\(([^)]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
    h = h.replace(/`([^`]+)`/g,'<code>$1</code>');
    h = h.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');
    h = h.replace(/(?<!\*)\*(?!\*)(.+?)\*(?!\*)/g,'<em>$1</em>');
    h = h.replace(/~~(.+?)~~/g,'<del>$1</del>');
    if (window.katex) h = h.replace(/\$([^$\n]+?)\$/g,(_,m)=>{try{return '<span class="ir-math-inline">'+katex.renderToString(m,{throwOnError:false})+'</span>';}catch(e){return '$'+m+'$';}});
    return h;
  };

  const renderLine = (raw) => {
    if (raw === '') return '<div class="ir-blank"><br></div>';
    const fence = raw.match(/^```(\w*)\s*([\s\S]*?)\s*```$/);
    if (fence) {
      let h = esc(fence[2]);
      if (window.hljs){try{h=(fence[1]&&hljs.getLanguage(fence[1]))?hljs.highlight(fence[2],{language:fence[1],ignoreIllegals:true}).value:hljs.highlightAuto(fence[2]).value;}catch(e){}}
      return '<pre class="ir-code"><code>'+h+'</code></pre>';
    }
    if (/^\$\$[\s\S]+\$\$$/.test(raw)) {
      const inner = raw.replace(/^\$\$/,'').replace(/\$\$$/,'').trim();
      try{return '<div class="ir-math-block katex-display">'+katex.renderToString(inner,{displayMode:true,throwOnError:false})+'</div>';}catch(e){return '<div class="ir-p">'+esc(raw)+'</div>';}
    }
    const hm = raw.match(/^(#{1,6})\s(.*)$/);
    if (hm) return '<h'+hm[1].length+' class="ir-h ir-h'+hm[1].length+'">'+inlineRender(hm[2])+'</h'+hm[1].length+'>';
    if (/^>\s?/.test(raw)) return '<blockquote class="ir-quote">'+inlineRender(raw.replace(/^>\s?/,''))+'</blockquote>';
    const cm = raw.match(/^[-*+•]\s\[[ xX]\]\s(.*)$/);
    if (cm) return '<div class="ir-check"><input type="checkbox" '+(/\[[xX]\]/.test(raw)?'checked':'')+' disabled> <span>'+inlineRender(cm[1])+'</span></div>';
    if (/^[-*+•]\s/.test(raw)) return '<div class="ir-li">• '+inlineRender(raw.replace(/^[-*+•]\s/,''))+'</div>';
    const nm = raw.match(/^(\d+)\.\s(.*)$/);
    if (nm) return '<div class="ir-li">'+nm[1]+'. '+inlineRender(nm[2])+'</div>';
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(raw.trim())) return '<hr class="ir-hr">';
    return '<div class="ir-p">'+inlineRender(raw)+'</div>';
  };

  const getRaw = (l)=>l.getAttribute('data-raw')||'';
  const setRaw = (l,r)=>l.setAttribute('data-raw',r);

  const makeLine = (raw, active) => {
    const div = document.createElement('div');
    div.className = 'ir-line' + (active ? ' active' : '');
    div.contentEditable = active ? 'true' : 'false';   // <-- LOCK rendered lines
    div.spellcheck = false;
    div.setAttribute('autocapitalize','none');
    div.setAttribute('autocorrect','off');
    setRaw(div, raw);
    if (active) div.textContent = raw;
    else div.innerHTML = renderLine(raw);
    return div;
  };

  const getActive = ()=>root && root.querySelector('.ir-line.active');
  const lineIdx = (l)=>Array.from(root.querySelectorAll('.ir-line')).indexOf(l);
  const lineAt = (i)=>root.querySelectorAll('.ir-line')[i];

  const caretOff = (el)=>{let o=0;const s=getSelection();if(s&&s.rangeCount){const r=s.getRangeAt(0),p=r.cloneRange();p.selectNodeContents(el);p.setEnd(r.endContainer,r.endOffset);o=p.toString().length;}return o;};
  const setCaretEnd = (el)=>{el.focus();const r=document.createRange();r.selectNodeContents(el);r.collapse(false);const s=getSelection();s.removeAllRanges();s.addRange(r);};
  const setCaretAt = (el,off)=>{el.focus();const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let rem=off,n;while((n=w.nextNode())){if(rem<=n.length){const r=document.createRange();r.setStart(n,rem);r.collapse(true);const s=getSelection();s.removeAllRanges();s.addRange(r);return;}}setCaretEnd(el);};

  const nextPrefix = (raw)=>{const m=raw.match(/^(\s*)([-*+•]|\d+\.)\s(\[[ xX]\]\s)?/);if(!m)return '';const ind=m[1],mk=m[2],ck=m[3];if(/\d/.test(mk))return ind+(parseInt(mk,10)+1)+'.'+(ck?' [ ] ':' ');return ind+mk+(ck?' [ ] ':' ');};

  const commit = (line) => {
    if (!line || !line.classList.contains('active')) return;
    const raw = getRaw(line);
    line.classList.remove('active');
    line.contentEditable = 'false';
    line.innerHTML = renderLine(raw);
  };

  const activate = (line) => {
    const prev = getActive();
    if (prev === line) return;
    commit(prev);
    if (!line) return;
    const raw = getRaw(line);
    line.classList.add('active');
    line.contentEditable = 'true';
    busy = true;
    line.textContent = raw;
    busy = false;
    setCaretEnd(line);
  };

  const splitAt = (line, off) => {
    const raw = getRaw(line);
    const before = raw.slice(0, off);
    const after = raw.slice(off);
    const prefix = nextPrefix(before);
    busy = true;
    line.textContent = before; setRaw(line, before);
    const nl = makeLine(prefix + after, true);
    line.after(nl);
    busy = false;
    setCaretAt(nl, prefix.length);
    if (onChange) onChange();
  };

  const init = (container, cb) => {
    root = container; onChange = cb;
    root.innerHTML = ''; root.classList.add('ir-root');

    // TAP a rendered line -> make it editable (mobile-safe: no preventDefault)
    root.addEventListener('click', (e) => {
      const l = e.target.closest('.ir-line');
      if (l && !l.classList.contains('active')) activate(l);
    });

    root.addEventListener('input', () => {
      if (busy) return;
      const line = getActive();
      if (!line) return;
      let text = line.textContent;
      if (text.startsWith('•')) { line.textContent = '- ' + text.slice(1); setCaretAt(line, 2); text = line.textContent; }
      setRaw(line, text);
      // MOBILE ENTER: newline arrives through input, not keydown
      if (text.includes('\n')) { splitAt(line, text.indexOf('\n')); return; }
      if (onChange) onChange();
    });

    root.addEventListener('keydown', (e) => {
      const line = getActive(); if (!line) return;
      const raw = getRaw(line), off = caretOff(line);

      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); splitAt(line, off); return; }

      if (e.key === 'Backspace') {
        const idx = lineIdx(line);
        const mm = raw.match(/^(\s*)([-*+•]|\d+\.)\s(\[[ xX]\]\s)?$/);
        if (mm && off === raw.length) {
          e.preventDefault();
          busy = true; line.textContent = mm[1]; setRaw(line, mm[1]); busy = false;
          setCaretAt(line, mm[1].length); if (onChange) onChange(); return;
        }
        if (off === 0 && idx > 0) {
          e.preventDefault();
          const prev = lineAt(idx - 1);
          const merged = getRaw(prev) + raw;
          busy = true;
          prev.classList.add('active'); prev.contentEditable='true'; prev.textContent = merged; setRaw(prev, merged);
          line.remove();
          busy = false;
          setCaretAt(prev, getRaw(prev).length - raw.length);
          if (onChange) onChange();
        }
      }
    });

    root.addEventListener('paste', (e) => {
      const line = getActive(); if (!line) return;
      e.preventDefault();
      const t = (e.clipboardData||window.clipboardData).getData('text/plain');
      const off = caretOff(line), raw = getRaw(line);
      const nr = raw.slice(0,off)+t+raw.slice(off);
      busy = true; line.textContent = nr; setRaw(line, nr); busy = false;
      setCaretAt(line, off+t.length); if (onChange) onChange();
    });
  };

  const load = (text) => {
    if (!root) return;
    const lines = text.length ? text.split('\n') : [''];
    root.innerHTML = '';
    lines.forEach((r,i)=>root.appendChild(makeLine(r, i===0)));
    const first = root.querySelector('.ir-line');
    if (first) { first.classList.add('active'); first.contentEditable='true'; first.textContent = getRaw(first); }
  };

  const getValue = () => root ? Array.from(root.querySelectorAll('.ir-line')).map(l=>getRaw(l)).join('\n') : '';

  // insert() now RENDERS new lines (this is what makes the image appear)
  const insert = (text) => {
    if (!root) return;
    const segs = text.split('\n');
    let line = getActive();
    if (!line) {
      // no active line: append everything, last one active
      let ref = root.lastElementChild;
      segs.forEach((s, i) => {
        const nl = makeLine(s, i === segs.length - 1);
        if (ref) ref.after(nl); else root.appendChild(nl);
        ref = nl;
      });
      if (onChange) onChange();
      return;
    }
    busy = true;
    line.textContent = line.textContent + segs[0];
    setRaw(line, line.textContent);
    let ref = line;
    for (let i = 1; i < segs.length; i++) {
      const last = (i === segs.length - 1);
      const nl = makeLine(segs[i], last);
      ref.after(nl); ref = nl;
    }
    busy = false;
    if (segs.length > 1) setCaretEnd(ref);
    if (onChange) onChange();
  };

  const renderDoc = (text) => text.split('\n').map(renderLine).join('');

  return { init, load, getValue, insert, renderDoc };
})();
