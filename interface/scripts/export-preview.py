"""
Builds a self-contained static preview of the whole app into ./preview for sharing as a
private claude.ai Artifact. Usage:
  NEXT_PUBLIC_PREVIEW_SPA=1 STATIC_EXPORT=1 pnpm next build && python3 scripts/export-preview.py
The app runs from app/preview with hash routes (D18).

Why the rewrites: the Artifact serves files under an unknown sub-path, so every
absolute "/_next/" reference (HTML and the embedded React payload) becomes "./_next/",
and Turbopack's chunk base is set to the RELATIVE "./_next/" (an absolute URL breaks hydration).
Literal U+FFFD inside a dependency's string constants is escaped because the publisher rejects it.
"""
import pathlib, shutil

root = pathlib.Path(__file__).resolve().parent.parent
out, dst = root / "out", root / "preview" / "app"
shutil.rmtree(root / "preview", ignore_errors=True)
shutil.copytree(out / "_next", dst / "_next")
shutil.copytree(out / "brand", dst / "brand")
for extra in ("icon.svg",):
    if (out / extra).exists():
        shutil.copy(out / extra, dst / extra)

html = (out / "preview.html").read_text(encoding="utf-8")
html = html.replace('"/_next/', '"./_next/').replace('\\"/_next/', '\\"./_next/').replace('href="/brand/', 'href="./brand/')
html = html.replace("<head>", '<head><script>self.TURBOPACK_CHUNK_BASE_PATH="./_next/"</script>', 1)
(dst / "index.html").write_text(html, encoding="utf-8")

for js in (dst / "_next").rglob("*.js"):
    s = js.read_text(encoding="utf-8")
    if "\ufffd" in s:
        s = s.replace('"\ufffd"', '"\\ufffd"')
        assert "\ufffd" not in s, f"unescaped U+FFFD left in {js}"
        js.write_text(s, encoding="utf-8")
print("preview written to", dst)
