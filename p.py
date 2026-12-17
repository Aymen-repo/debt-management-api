
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / "project_review.txt"

EXCLUDED_DIRS = {
    "node_modules",
    ".git",
    ".next",
    "dist",
    "build",
    "coverage",
    "__pycache__",
    "generated",
}

EXCLUDED_FILES = {
    ".env",
    ".env.local",
    ".env.production",
    "package-lock.json",
    "yarn.lock",
    "pnpm-lock.yaml",
    "project_review.txt",
    "collect_project.py",
}

ALLOWED_EXTENSIONS = {
    ".js",
    ".mjs",
    ".cjs",
    ".ts",
    ".json",
    ".prisma",
    ".sql",
    ".md",
}

def should_skip(path):
    if any(part in EXCLUDED_DIRS for part in path.parts):
        return True

    if path.name in EXCLUDED_FILES:
        return True

    if path.name.startswith(".env"):
        return True

    return False


def main():
    files = []

    for path in ROOT.rglob("*"):
        if not path.is_file():
            continue

        if should_skip(path.relative_to(ROOT)):
            continue

        if path.suffix.lower() in ALLOWED_EXTENSIONS:
            files.append(path)

    files.sort()

    with OUTPUT.open("w", encoding="utf-8") as output:
        output.write("PROJECT REVIEW REPORT\n")
        output.write("=" * 60 + "\n\n")

        output.write("PROJECT STRUCTURE\n")
        output.write("-" * 60 + "\n")

        for path in files:
            output.write(str(path.relative_to(ROOT)) + "\n")

        output.write("\n\nFILE CONTENTS\n")
        output.write("=" * 60 + "\n")

        for path in files:
            relative = path.relative_to(ROOT)

            try:
                content = path.read_text(encoding="utf-8")

                output.write("\n\n")
                output.write("=" * 60 + "\n")
                output.write(f"FILE: {relative}\n")
                output.write("=" * 60 + "\n")
                output.write(content)
                output.write("\n")

            except (UnicodeDecodeError, OSError) as error:
                output.write(f"\nCould not read {relative}: {error}\n")

    print(f"Done! Report created:\n{OUTPUT}")
    print(f"Files collected: {len(files)}")


if __name__ == "__main__":
    main()
