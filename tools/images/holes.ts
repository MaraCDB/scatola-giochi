/**
 * Marks the pixels matching `isBackground` that are connected to the image border.
 */
export function floodFromEdges(
  width: number,
  height: number,
  isBackground: (pixel: number) => boolean,
): Uint8Array {
  const reached = new Uint8Array(width * height);
  const stack: number[] = [];
  for (let x = 0; x < width; x++) stack.push(x, (height - 1) * width + x);
  for (let y = 0; y < height; y++) stack.push(y * width, y * width + width - 1);
  while (stack.length) {
    const pixel = stack.pop()!;
    if (reached[pixel] || !isBackground(pixel)) continue;
    reached[pixel] = 1;
    const x = pixel % width;
    if (x > 0) stack.push(pixel - 1);
    if (x < width - 1) stack.push(pixel + 1);
    if (pixel >= width) stack.push(pixel - width);
    if (pixel < width * (height - 1)) stack.push(pixel + width);
  }
  return reached;
}
