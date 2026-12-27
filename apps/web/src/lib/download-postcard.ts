/** Rasterize just the postcard, including its inline harbor illustration. */
export async function downloadPostcard(source: SVGSVGElement) {
  const svg = source.cloneNode(true) as SVGSVGElement;
  const canvas = document.createElement('canvas');
  canvas.width = source.viewBox.baseVal.width * 3;
  canvas.height = source.viewBox.baseVal.height * 3;
  svg.setAttribute('width', String(canvas.width));
  svg.setAttribute('height', String(canvas.height));

  const markup = new XMLSerializer().serializeToString(svg);
  const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.drawImage(image, 0, 0);
    const png = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!png) throw new Error('PNG unavailable');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(png);
    link.download = 'moonlit-harbor.png';
    link.click();
    // Leave time for the browser to take ownership of the download.
    window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  } finally {
    URL.revokeObjectURL(url);
  }
}
