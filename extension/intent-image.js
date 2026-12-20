// The preview and the five actions stay in this page. Only an explicit action
// creates an export or asks for clipboard access.
async function prepareIntentImage(file, lang) {
  const t = (zh, en) => lang === 'zh' ? zh : en;
  const unreadable = t('图片无法读取，请换一张图片。', 'Could not read this image. Try another one.');
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file?.type)) {
    throw new Error(t('请选择 PNG、JPG 或 WebP 图片。', 'Choose a PNG, JPG or WebP image.'));
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error(t('请选择不超过 20 MB 的图片。', 'Choose an image up to 20 MB.'));
  }
  let bitmap;
  try { bitmap = await createImageBitmap(file); }
  catch { throw new Error(unreadable); }
  const { width, height } = bitmap;
  function dispose() {
    bitmap?.close();
    bitmap = null;
  }
  if (width * height > 25000000 || Math.max(width, height) > 16384) {
    dispose();
    throw new Error(t('图片分辨率过高，请先缩小图片。', 'The resolution is too high. Resize the image first.'));
  }
  const label = `${width} × ${height}`;
  const stem = (file.name || '').replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]/g, '-').slice(0, 80) || 'Nookmark';
  const expired = t('请重新粘贴图片。', 'Paste the image again.');
  const copyFailed = t('无法写入剪贴板，请检查浏览器权限。', 'Clipboard unavailable. Check browser permissions.');
  const exportFailed = t('无法导出图片，请重试。', 'Could not export the image. Try again.');

  function render(limit, white = false) {
    if (!bitmap) throw new Error(expired);
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, limit / Math.max(width, height));
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error(exportFailed);
    if (white) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas;
  }
  function encode(type, limit = Infinity) {
    const canvas = render(limit, type === 'image/jpeg');
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => {
        canvas.width = 0;
        if (blob?.type === type) resolve(blob);
        else reject(new Error(exportFailed));
      }, type, type === 'image/webp' ? 0.8 : 0.87);
    });
  }
  async function download(type, suffix, limit) {
    const blob = await encode(type, limit);
    if (!bitmap) throw new Error(expired);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = stem + suffix;
    try { link.click(); }
    finally { setTimeout(() => URL.revokeObjectURL(link.href), 30000); }
    return t('已发起下载', 'Download started') + ' · ' + Math.ceil(blob.size / 1024) + ' KB';
  }
  async function copy(value) {
    if (!bitmap) throw new Error(expired);
    try {
      if (value) await navigator.clipboard.writeText(value);
      else {
        // Start the write during the click, while PNG encoding is still pending.
        const item = new ClipboardItem({ 'image/png': encode('image/png') });
        await navigator.clipboard.write([item]);
      }
    } catch { throw new Error(copyFailed); }
    return t('已复制', 'Copied') + ' ' + (value || 'PNG');
  }

  let preview, color;
  try {
    const thumb = render(160);
    preview = thumb.toDataURL('image/png');
    color = intentDominantColor(thumb);
  } catch {
    dispose();
    throw new Error(unreadable);
  }
  const items = [
    { key: 'image-webp', label: t('压缩图片', 'Compress'), detail: t('下载 WebP', 'Save WebP'),
      run: () => download('image/webp', '-compressed.webp') },
    { key: 'image-jpeg', label: t('导出 JPG', 'Save JPG'), detail: t('白底 ≤1600px', 'White · ≤1600px'),
      run: () => download('image/jpeg', '-web.jpg', 1600) },
    { key: 'image-png', label: t('复制图片', 'Copy PNG'), detail: t('原尺寸 PNG', 'Full size'),
      run: () => copy() },
    { key: 'image-color', label: t('复制主色', 'Copy color'), detail: color, run: () => copy(color) },
    { key: 'image-size', label: t('复制尺寸', 'Copy size'), detail: t('宽 × 高', 'Width × height'), run: () => copy(label) },
  ];
  return { preview, label, items, dispose };
}

// Group nearby colors on the thumbnail. Weight by opacity to avoid counting
// empty pixels as black or picking a blended color from unrelated regions.
function intentDominantColor(thumb) {
  const { data } = thumb.getContext('2d').getImageData(0, 0, thumb.width, thumb.height);
  const bins = new Map();
  let best;
  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3];
    if (!alpha) continue;
    const key = (data[i] >> 4) * 256 + (data[i + 1] >> 4) * 16 + (data[i + 2] >> 4);
    if (!bins.has(key)) bins.set(key, { weight: 0, rgb: [0, 0, 0] });
    const bin = bins.get(key);
    bin.weight += alpha;
    for (let c = 0; c < 3; c++) bin.rgb[c] += data[i + c] * alpha;
    if (!best || bin.weight > best.weight) best = bin;
  }
  if (!best) return '#00000000';
  return '#' + best.rgb.map(n => Math.round(n / best.weight).toString(16).padStart(2, '0')).join('').toUpperCase();
}
