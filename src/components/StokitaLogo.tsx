export function StokitaLogo({
  size = "sm",
  onDark = false,
}: {
  size?: "sm" | "md" | "lg";
  onDark?: boolean;
}) {
  const boxClass =
    size === "lg"
      ? "h-12 w-40"
      : size === "md"
        ? "h-9 w-32"
        : "h-7 w-24";

  const image = (
    <span className={`relative inline-flex items-center justify-center overflow-hidden ${boxClass}`}>
      <img
        src="/images/stokita-logo.jpg"
        alt="Stokita"
        className={`w-[125%] max-w-none h-auto object-center ${onDark ? "" : "mix-blend-multiply"}`}
      />
    </span>
  );

  if (onDark) {
    return (
      <span className="inline-flex items-center rounded-full bg-white px-3 py-1 shadow-sm">
        {image}
      </span>
    );
  }

  return image;
}
