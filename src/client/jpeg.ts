export function jpegOf(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob === null) reject(new Error('the browser did not make the picture'));
      else resolve(blob);
    }, 'image/jpeg', quality);
  });
}
