(() => {
  const viewer = document.querySelector('#picture-viewer');
  if (!viewer || !viewer.showModal) return;
  // Keep linked images and custom controls in the article working as written.
  const images = Array.from(document.querySelectorAll('article.post .e-content img'))
    .filter(img => !img.closest('a,button'));
  if (!images.length) return;

  const stage = viewer.querySelector('.picture-stage');
  const full = stage.querySelector('img');
  const count = viewer.querySelector('.picture-count');
  const zoom = viewer.querySelector('.picture-zoom');
  const prev = viewer.querySelector('.picture-prev');
  const next = viewer.querySelector('.picture-next');
  const status = viewer.querySelector('.picture-status');
  let index = 0;
  let loadId = 0;
  let focusPoint = [0.5, 0.5];

  function setSize(original, x = 0.5, y = 0.5) {
    focusPoint = [x, y];
    stage.classList.toggle('original', original);
    zoom.textContent = original ? '适应窗口' : '原始尺寸';
    // Keep the selected part of a long screenshot in view at 1:1.
    stage.scrollLeft = original ? full.offsetWidth * x - stage.clientWidth / 2 : 0;
    stage.scrollTop = original ? full.offsetHeight * y - stage.clientHeight / 2 : 0;
  }

  function show(i) {
    index = (i + images.length) % images.length;
    const img = images[index];
    full.alt = img.alt;
    const preview = img.currentSrc || img.src;
    const id = ++loadId;
    full.src = preview;
    status.textContent = '';
    // Keep the preview visible while the full file loads, even on a slow connection.
    if (img.dataset.original && img.dataset.original !== preview) {
      const original = new Image();
      status.textContent = '正在加载原图…';
      original.src = img.dataset.original;
      original.decode().then(() => {
        if (id !== loadId || !viewer.open) return;
        full.src = original.src;
        status.textContent = '';
        if (stage.classList.contains('original')) {
          full.decode().then(() => {
            if (id === loadId && stage.classList.contains('original')) setSize(true, ...focusPoint);
          }).catch(() => {});
        }
      }).catch(() => {
        if (id === loadId) status.textContent = '原图暂时无法加载，显示预览图';
      });
    }
    count.textContent = (index + 1) + ' / ' + images.length;
    if (!viewer.open) viewer.showModal();
    setSize(false);
  }

  images.forEach((img, i) => {
    if (img.dataset.original) {
      const fallback = () => { img.src = img.dataset.original; };
      if (img.complete && !img.naturalWidth) fallback();
      else img.addEventListener('error', fallback, {once:true});
    }
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', '放大查看第 ' + (i + 1) + ' 张图片');
    img.setAttribute('aria-haspopup', 'dialog');
    img.addEventListener('click', () => show(i));
    img.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        show(i);
      }
    });
  });

  prev.hidden = next.hidden = images.length === 1;
  prev.onclick = () => show(index - 1);
  next.onclick = () => show(index + 1);
  zoom.onclick = () => setSize(!stage.classList.contains('original'));
  full.onclick = event => {
    const rect = full.getBoundingClientRect();
    setSize(!stage.classList.contains('original'),
      (event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
  };
  viewer.querySelector('.picture-close').onclick = () => viewer.close();
  viewer.addEventListener('click', event => {
    if (event.target === stage || event.target === viewer) viewer.close();
  });
  viewer.addEventListener('keydown', event => {
    if (stage.classList.contains('original')) return; // Allow arrow-key scrolling at 1:1.
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(index + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  viewer.addEventListener('close', () => {
    if (viewer.open) return;
    loadId++;
    full.removeAttribute('src');
  });
})();
