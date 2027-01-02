const WIDTH = 1080;
const HEIGHT = 1350;

const loadImage = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });

/** Copies the shapes, with the colors they have on this page. */
function copyShapes(svg: SVGSVGElement) {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.querySelectorAll("text").forEach((text) => text.remove());
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", String(WIDTH));
  copy.setAttribute("height", String(HEIGHT));

  const badge = svg.querySelector(".achievement-badge") ?? svg;
  const halo = getComputedStyle(badge).getPropertyValue("--badge-halo");
  copy.style.setProperty("--badge-halo", halo.trim());
  return new XMLSerializer().serializeToString(copy);
}

/**
 * Turns the preview into a 1080 × 1350 PNG. An SVG loaded as an image can't use
 * the page's font, so the text is drawn on top of the shapes.
 */
export async function drawShareImage(svg: SVGSVGElement): Promise<Blob> {
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser can't draw images");

  const shapes = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(copyShapes(svg))}`;
  context.drawImage(await loadImage(shapes), 0, 0, WIDTH, HEIGHT);

  const toPage = svg.getScreenCTM();
  if (!toPage) throw new Error("The preview isn't on screen");
  const fromPage = toPage.inverse();
  const scale = WIDTH / svg.viewBox.baseVal.width;

  for (const text of svg.querySelectorAll("text")) {
    const placed = text.getScreenCTM();
    if (!placed) continue;
    const { a, b, c, d, e, f } = fromPage.multiply(placed);
    const style = getComputedStyle(text);
    context.setTransform(
      a * scale,
      b * scale,
      c * scale,
      d * scale,
      e * scale,
      f * scale
    );
    context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    context.letterSpacing =
      style.letterSpacing === "normal" ? "0px" : style.letterSpacing;
    context.textAlign =
      style.textAnchor === "middle"
        ? "center"
        : style.textAnchor === "end"
          ? "right"
          : "left";
    context.fillStyle = style.fill;
    context.fillText(
      text.textContent ?? "",
      text.x.baseVal.getItem(0).value,
      text.y.baseVal.getItem(0).value
    );
  }

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("The image came out empty")),
      "image/png"
    )
  );
}
