// Deterministic, bundled Canvas source. No remote assets or AI generation.
let cached = "";
export function monochromeBackdrop(): string {
  if (cached || typeof document === "undefined") return cached;
  const canvas = document.createElement("canvas");
  canvas.width = 800;
  canvas.height = 1000;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const gradient = ctx.createRadialGradient(496, 340, 0, 496, 340, 620);
  gradient.addColorStop(0, "#dcdcdc");
  gradient.addColorStop(1, "#0b0b0b");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 800, 1000);
  ctx.save();
  ctx.filter = "blur(90px)";
  ctx.globalAlpha = 0.5;
  [
    [230, 460, 240, 350, "#8a8a8a"],
    [620, 700, 230, 400, "#444444"],
    [500, 260, 200, 280, "#bdbdbd"],
  ].forEach(([x, y, rx, ry, color]) => {
    ctx.fillStyle = color as string;
    ctx.beginPath();
    ctx.ellipse(
      x as number,
      y as number,
      rx as number,
      ry as number,
      -0.3,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  });
  ctx.restore();
  const image = ctx.getImageData(0, 0, 800, 1000);
  let seed = 3;
  for (let i = 0; i < image.data.length; i += 4) {
    seed = (1664525 * seed + 1013904223) >>> 0;
    const noise = (seed / 4294967296 - 0.5) * 255 * 0.03;
    for (let c = 0; c < 3; c++) image.data[i + c] += noise;
  }
  ctx.putImageData(image, 0, 0);
  ctx.fillStyle = "rgba(0,0,0,0.04)";
  for (let y = 0; y < 1000; y += 2) ctx.fillRect(0, y, 800, 1);
  cached = canvas.toDataURL("image/png");
  return cached;
}

let silk = "";
export function silkBackdrop(): string {
  if (silk || typeof document === "undefined") return silk;
  const c = document.createElement("canvas");
  c.width = 1080;
  c.height = 1440;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, 1080, 1440);
  const bands = [
    [380, 150, 0.1, 0.42, 120],
    [560, 190, 0.5, 0.3, 150],
    [760, 140, 0.8, 0.46, 110],
    [930, 170, 0.3, 0.26, 140],
    [1130, 120, 0.65, 0.32, 100],
  ];
  bands.forEach(([base, amp, phase, opacity, width], i) => {
    ctx.save();
    ctx.filter = `blur(${i % 2 ? 60 : 34}px)`;
    ctx.globalAlpha = opacity * 0.8;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let x = -150; x < 1230; x += 4) {
      const y =
        base +
        amp * Math.sin(Math.PI * 2 * ((1.35 * x) / 1080 + phase)) +
        0.4 * amp * Math.sin(Math.PI * 2 * ((3.1 * x) / 1080 + 2 * phase));
      if (x === -150) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  });
  const v = ctx.createRadialGradient(594, 720, 0, 594, 720, 1080 * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(0.55, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,.85)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, 1080, 1440);
  silk = c.toDataURL("image/png");
  return silk;
}
