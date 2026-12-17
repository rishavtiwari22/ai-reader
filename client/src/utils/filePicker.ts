/**
 * Opens the native image picker. With `camera: true`, phones open the camera app directly,
 * which gives better photos (autofocus, flash) than an in-page video stream and also works
 * over plain http on a local network, unlike getUserMedia.
 * Must be called from a tap/click handler.
 */
export function pickImages({ camera, multiple }: { camera: boolean; multiple: boolean }): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = multiple;
    if (camera) input.setAttribute('capture', 'environment');
    input.style.display = 'none';
    document.body.appendChild(input);

    let settled = false;
    const finish = (files: File[]) => {
      if (settled) return;
      settled = true;
      input.remove();
      resolve(files);
    };
    input.addEventListener('change', () => finish(Array.from(input.files ?? [])));
    input.addEventListener('cancel', () => finish([]));
    input.click();
  });
}
