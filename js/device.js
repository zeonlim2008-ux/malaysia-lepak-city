// Which kind of phone is this? A rough tier from the GPU name, memory and OS version; the fps watchdog in the game corrects it.
(function () {
  const MGC = (window.MGC = window.MGC || {});
  MGC.deviceTier = function () {
    const ua = navigator.userAgent || '', touch = MGC.isTouch;
    let gpu = '';
    try {
      const c = document.createElement('canvas'), gl = c.getContext('webgl') || c.getContext('experimental-webgl');
      const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
      gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : String(gl && gl.getParameter(gl.RENDERER) || '');
    } catch (e) {}
    const mem = navigator.deviceMemory || 0, cores = navigator.hardwareConcurrency || 0;
    let tier = 'high', why = 'computer';
    if (touch) {
      const ios = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
      if (ios) {
        const m = ua.match(/OS (\d+)_/), v = m ? +m[1] : 17;
        // iPhones start on High (the fps watchdog steps down by itself if one can't keep up); very old iOS on Medium
        tier = v >= 15 ? 'high' : 'mid'; why = `iOS ${v}`;
      } else {
        const g = gpu.toLowerCase();
        const strong = /adreno \(tm\) 7|adreno 7|immortalis|xclipse|mali-g7(1|2)0 mc|mali-g715|mali-g720|apple m/.test(g);
        const mid = /adreno \(tm\) 6[4-9]|adreno 6[4-9]|mali-g7[0-9]|mali-g6[0-9]|mali-g5[7-9]|adreno \(tm\) 7/.test(g);
        tier = strong ? 'high' : mid ? 'mid' : 'low';
        if (mem && mem < 4 && tier !== 'low') tier = 'mid';
        if (mem && mem < 3) tier = 'low';
        if (!gpu) tier = cores >= 8 && (!mem || mem >= 6) ? 'mid' : 'low';
        why = gpu ? gpu.replace(/^ANGLE \(|\)$/g, '').slice(0, 40) : `${cores} cores`;
      }
    }
    let forced = null; try { forced = localStorage.getItem('mgc-tier'); } catch (e) {}
    if (forced === 'high' || forced === 'mid' || forced === 'low') { tier = forced; why += ' (forced)'; }
    return { tier, gpu, mem, cores, why, label: tier === 'high' ? 'strong' : tier === 'mid' ? 'medium' : 'older' };
  };
  MGC.TIER = MGC.deviceTier();
})();
