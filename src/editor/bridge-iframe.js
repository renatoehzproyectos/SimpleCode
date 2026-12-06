// Runs INSIDE the preview iframe (edit mode only). Injected as raw text, see compiler/document.js.
// Talks to the editor via postMessage({studio:true,...}). Messages are documented in docs/ARCHITECTURE.md.
(function(){
  var placingTag = null;
  var interactionMode = null;
  function toNum(v){ return parseFloat(v)||0; }

  document.addEventListener('click', function(e){
    if(placingTag){
      e.preventDefault(); e.stopPropagation();
      var container = e.target.closest('[id^="el_"]') || document.body;
      var rect = container.getBoundingClientRect();
      var x = Math.round(e.clientX - rect.left + container.scrollLeft);
      var y = Math.round(e.clientY - rect.top + container.scrollTop);
      parent.postMessage({studio:true, type:'placed', parentId: container.id.replace('el_',''), x:x, y:y}, '*');
      return;
    }
    var t = e.target.closest('[id^="el_"]');
    if(!t) return;
    e.preventDefault(); e.stopPropagation();
    document.querySelectorAll('[data-studio-sel]').forEach(function(n){n.removeAttribute('data-studio-sel');});
    t.setAttribute('data-studio-sel','1');
    parent.postMessage({studio:true, type:'select', id:t.id}, '*');
  }, true);

  document.addEventListener('mouseover', function(e){
    var t = e.target.closest('[id^="el_"]');
    if(t) t.setAttribute('data-studio-hover','1');
  }, true);
  document.addEventListener('mouseout', function(e){
    var t = e.target.closest('[id^="el_"]');
    if(t) t.removeAttribute('data-studio-hover');
  }, true);

  var lastTap = {id:null, time:0};
  function activate(id){ parent.postMessage({studio:true, type:'dblclick', id:id}, '*'); }
  document.addEventListener('dblclick', function(e){
    if(placingTag) return;
    var t = e.target.closest('[id^="el_"]');
    if(!t) return;
    e.preventDefault(); e.stopPropagation();
    activate(t.id);
  }, true);
  document.addEventListener('pointerup', function(e){
    if(placingTag) return;
    if(e.target.closest('.studio-handle')) return;
    var t = e.target.closest('[id^="el_"]');
    if(!t) return;
    var now = Date.now();
    if(lastTap.id===t.id && (now-lastTap.time) < 450){
      activate(t.id); lastTap.id=null; lastTap.time=0;
    } else { lastTap = {id:t.id, time:now}; }
  }, true);

  function teardownInteraction(){
    document.querySelectorAll('.studio-handle').forEach(function(h){h.remove();});
    document.querySelectorAll('[data-studio-editing]').forEach(function(n){
      n.removeAttribute('data-studio-editing');
      n.removeEventListener('pointerdown', onMoveDown);
    });
    interactionMode = null;
  }

  function positionHandle(el, handle){
    var r = el.getBoundingClientRect();
    handle.style.left = (r.right + window.scrollX - 10) + 'px';
    handle.style.top = (r.bottom + window.scrollY - 10) + 'px';
  }

  function setupInteraction(id, mode){
    var el = document.getElementById(id);
    if(!el) return;
    el.setAttribute('data-studio-editing','1');
    var cs = getComputedStyle(el);
    if(cs.position==='static'){ el.style.position='absolute'; el.style.left=el.offsetLeft+'px'; el.style.top=el.offsetTop+'px'; }
    interactionMode = mode;
    if(mode==='move'){
      el.addEventListener('pointerdown', onMoveDown);
    } else if(mode==='resize'){
      var handle = document.createElement('div');
      handle.className='studio-handle';
      handle._target = el;
      handle.addEventListener('pointerdown', onResizeDown);
      document.body.appendChild(handle);
      positionHandle(el, handle);
    }
  }

  var moveState = null;
  function onMoveDown(e){
    if(interactionMode!=='move') return;
    e.preventDefault(); e.stopPropagation();
    var el = e.currentTarget;
    try{ el.setPointerCapture(e.pointerId); }catch(err){}
    var cs = getComputedStyle(el);
    moveState = { el:el, startX:e.clientX, startY:e.clientY, origLeft: toNum(cs.left), origTop: toNum(cs.top) };
    document.addEventListener('pointermove', onMoveMove);
    document.addEventListener('pointerup', onMoveUp);
  }
  function onMoveMove(e){
    if(!moveState) return;
    var dx = e.clientX - moveState.startX, dy = e.clientY - moveState.startY;
    moveState.el.style.left = (moveState.origLeft+dx)+'px';
    moveState.el.style.top = (moveState.origTop+dy)+'px';
  }
  function onMoveUp(e){
    if(!moveState) return;
    document.removeEventListener('pointermove', onMoveMove);
    document.removeEventListener('pointerup', onMoveUp);
    var el = moveState.el;
    parent.postMessage({studio:true, type:'moved', id:el.id, left:el.style.left, top:el.style.top}, '*');
    moveState = null;
  }

  var resizeState = null;
  function onResizeDown(e){
    e.preventDefault(); e.stopPropagation();
    var handle = e.currentTarget;
    var el = handle._target;
    try{ handle.setPointerCapture(e.pointerId); }catch(err){}
    resizeState = { el:el, handle:handle, startX:e.clientX, startY:e.clientY, origW: el.offsetWidth, origH: el.offsetHeight };
    document.addEventListener('pointermove', onResizeMove);
    document.addEventListener('pointerup', onResizeUp);
  }
  function onResizeMove(e){
    if(!resizeState) return;
    var dx = e.clientX - resizeState.startX, dy = e.clientY - resizeState.startY;
    var w = Math.max(12, resizeState.origW+dx), h = Math.max(12, resizeState.origH+dy);
    resizeState.el.style.width = w+'px';
    resizeState.el.style.height = h+'px';
    positionHandle(resizeState.el, resizeState.handle);
  }
  function onResizeUp(e){
    if(!resizeState) return;
    document.removeEventListener('pointermove', onResizeMove);
    document.removeEventListener('pointerup', onResizeUp);
    var el = resizeState.el;
    parent.postMessage({studio:true, type:'resized', id:el.id, width:el.style.width, height:el.style.height}, '*');
    resizeState = null;
  }

  window.addEventListener('message', function(e){
    var d = e.data;
    if(!d || !d.studio) return;
    if(d.type==='highlight'){
      document.querySelectorAll('[data-studio-sel]').forEach(function(n){n.removeAttribute('data-studio-sel');});
      var el = document.getElementById(d.id);
      if(el) el.setAttribute('data-studio-sel','1');
    }
    if(d.type==='setPlacing'){
      placingTag = d.tag || null;
      document.body.classList.toggle('studio-placing', !!placingTag);
    }
    if(d.type==='setMode'){
      teardownInteraction();
      if(d.id && d.mode) setupInteraction(d.id, d.mode);
    }
  });
})();
