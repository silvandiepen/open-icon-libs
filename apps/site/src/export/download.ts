export const downloadBlob = (blob: Blob, fileName: string): void => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/** Draws a self-contained SVG of `pixels` by `pixels`. `currentColor` becomes `color`. */
export const svgToPng = async (svg: string, pixels: number, color: string): Promise<Blob> => {
  const source = svg
    .replaceAll("currentColor", color)
    .replace(/<svg([^>]*?) width="[^"]*" height="[^"]*"/, `<svg$1 width="${pixels}" height="${pixels}"`);
  const url = URL.createObjectURL(new Blob([source], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = pixels;
    canvas.height = pixels;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser can't draw images.");
    context.drawImage(image, 0, 0, pixels, pixels);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("This browser could not make the PNG."))), "image/png"),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
};
