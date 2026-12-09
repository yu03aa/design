import { useEditor } from "../store/editor";
export function readDataUrl(file: File): Promise<string> {
  if (file.size > 12_000_000)
    return Promise.reject(new Error("画像は12MB以内にしてください"));
  if (
    !["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type)
  )
    return Promise.reject(
      new Error("PNG / JPEG / WebP / GIF を選んでください"),
    );
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("ファイルを読み込めません"));
    reader.readAsDataURL(file);
  });
}
export async function addImage(file: File) {
  const src = await readDataUrl(file);
  const image = new Image();
  image.src = src;
  await image.decode();
  const s = useEditor.getState();
  s.begin();
  try {
    const id = s.add("image");
    if (!id) return;
    const max = s.project.canvas.width * 0.8,
      scale = Math.min(
        1,
        max / image.width,
        (s.project.canvas.height * 0.8) / image.height,
      );
    s.updateLayer(id, (l) => {
      if (l.kind === "image") {
        l.src = src;
        l.name = file.name;
        l.width = Math.max(1, Math.round(image.width * scale));
        l.height = Math.max(1, Math.round(image.height * scale));
      }
    });
  } finally {
    s.commit();
  }
}
