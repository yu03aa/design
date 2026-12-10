import sprite from "../../design/spec/icons.svg?url";
export function Icon({
  name,
  className = "",
}: {
  name: string;
  className?: string;
}) {
  return (
    <svg
      className={`icon ${className}`}
      width="16"
      height="16"
      aria-hidden="true"
    >
      <use href={`${sprite}#icon-${name}`} />
    </svg>
  );
}
export const kindIcon = {
  background: "background",
  text: "text",
  shape: "shape",
  image: "image",
  marks: "marks",
  object3d: "object3d",
  type3d: "type3d",
};
