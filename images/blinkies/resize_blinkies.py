import argparse
from pathlib import Path
from PIL import Image, ImageSequence

SUPPORTED_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif"}


def resize_image(src_path: Path, dst_path: Path, target_width: int) -> None:
    with Image.open(src_path) as im:
        orig_w, orig_h = im.size
        if orig_w == 0 or orig_h == 0:
            print(f"[SKIP] Битый размер у файла: {src_path.name}")
            return

        scale = target_width / orig_w
        target_height = max(1, round(orig_h * scale))

        # Анимированный GIF обрабатываем покадрово
        if im.format == "GIF" and getattr(im, "is_animated", False):
            frames = []
            durations = []
            disposals = []

            for frame in ImageSequence.Iterator(im):
                rgba_frame = frame.convert("RGBA").resize(
                    (target_width, target_height),
                    Image.Resampling.LANCZOS,
                )
                frames.append(rgba_frame)
                durations.append(frame.info.get("duration", im.info.get("duration", 100)))
                disposals.append(frame.info.get("disposal", 2))

            loop = im.info.get("loop", 0)
            out_path = dst_path.with_suffix(".gif")
            frames[0].save(
                out_path,
                save_all=True,
                append_images=frames[1:],
                duration=durations,
                loop=loop,
                disposal=disposals,
                optimize=False,
            )
            print(f"[OK GIF] {src_path.name}: {orig_w}x{orig_h} -> {target_width}x{target_height}")
            return

        # Статичные изображения (PNG, JPG, WEBP, неанимированный GIF)
        resized = im.resize((target_width, target_height), Image.Resampling.LANCZOS)
        save_kwargs = {}

        if im.format in {"JPEG", "JPG"}:
            if resized.mode in {"RGBA", "LA", "P"}:
                resized = resized.convert("RGB")
            save_kwargs["quality"] = 92
            save_kwargs["optimize"] = True
        elif im.format == "WEBP":
            save_kwargs["quality"] = 90
            save_kwargs["method"] = 6
        elif im.format == "PNG":
            save_kwargs["optimize"] = True

        resized.save(dst_path, **save_kwargs)
        print(f"[OK] {src_path.name}: {orig_w}x{orig_h} -> {target_width}x{target_height}")


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Пропорциональный ресайз картинок/блинкисов по заданной ширине."
    )
    parser.add_argument("folder", help="Путь к папке с картинками")
    parser.add_argument("width", type=int, help="Новая ширина в пикселях")
    parser.add_argument(
        "--out",
        default=None,
        help="Папка для сохранения (по умолчанию: <folder>/resized)",
    )
    args = parser.parse_args()

    if args.width <= 0:
        raise SystemExit("Ширина должна быть положительным числом.")

    src_dir = Path(args.folder).expanduser().resolve()
    if not src_dir.is_dir():
        raise SystemExit(f"Папка не найдена: {src_dir}")

    dst_dir = Path(args.out).expanduser().resolve() if args.out else (src_dir / "resized")
    dst_dir.mkdir(parents=True, exist_ok=True)

    files = sorted(
        p for p in src_dir.iterdir()
        if p.is_file() and p.suffix.lower() in SUPPORTED_EXTS
    )

    if not files:
        print("В папке не найдено подходящих картинок (GIF, WEBP, PNG, JPG).")
        return

    for file_path in files:
        try:
            resize_image(file_path, dst_dir / file_path.name, args.width)
        except Exception as exc:
            print(f"[ERR] {file_path.name}: {exc}")

    print(f"\nГотово! Результат сохранён в: {dst_dir}")


if __name__ == "__main__":
    main()