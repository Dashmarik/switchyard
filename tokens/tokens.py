"""Switchyard design tokens — single source of truth.

Writes:
  tokens/tokens.json  W3C design-token format (primitives, light + dark theme, type, radius, shadow, spacing)
  src/theme.css       Tailwind v4 @theme block + dark-mode overrides, generated from tokens.json
  tokens/contrast.md  every checked colour pair with its ratio

Exits with code 1 if any pair is under its WCAG 2.2 AA minimum, so the build stops.

Naming: theme token "group/name" -> CSS "--color-group-name" -> Tailwind class "bg-group-name".
A token called DEFAULT drops its name: "fg/DEFAULT" -> "--color-fg" -> "text-fg".
"""
import json, math, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent

# ---------------------------------------------------------------- theme (light, dark)
THEME = {
    "surface": {
        "canvas":        ("#d9dbde", "#0d0e10", "Behind the app"),
        "frame":         ("#e6e8ea", "#151619", "Main work area"),
        "sidebar":       ("#eef0f1", "#1b1c20", "Navigation column"),
        "panel":         ("#f3f4f5", "#1d1f23", "Panels, collections"),
        "raised":        ("#fbfbfc", "#24262b", "Cards, tiles, inputs in focus"),
        "muted":         ("#f6f7f8", "#202226", "Off and dimmed tiles"),
        "sunken":        ("#e2e4e7", "#2b2d32", "Wells: search and select fields, chips, segmented tracks"),
        "inverse":       ("#17181b", "#0a0a0c", "Collapsed sidebar (the rail)"),
        "inverse-hover": ("#2c2e33", "#1d1f23", "Hover on the dark rail"),
    },
    "fg": {
        "DEFAULT":       ("#111214", "#eceef1", "Body text, titles"),
        "secondary":     ("#3b3e44", "#c3c6cc", "Navigation, quieter text"),
        "muted":         ("#5f646c", "#959aa3", "Labels, metadata, hints"),
        "disabled":      ("#a6abb2", "#5c616a", "Disabled and decoration only, never real text"),
        "inverse":       ("#ffffff", "#eceef1", "Text and icons on the dark rail and logos"),
        "inverse-muted": ("#9a9ea6", "#8b9099", "Idle icons on the dark rail"),
    },
    "line": {
        "DEFAULT":       ("#e2e4e7", "#30333a", "Dividers"),
        "strong":        ("#d3d6da", "#3a3d44", "Heavier dividers, dashed drop zones"),
        "control":       ("#858a93", "#6e737c", "Edges of inputs, search and select fields, toggle off, checkbox"),
    },
    "primary": {
        "DEFAULT":       ("#151618", "#f1f2f4", "Primary button, change bar"),
        "fg":            ("#ffffff", "#111214", "Text on primary"),
    },
    "accent": {
        "DEFAULT":       ("#6c74ee", "#9aa1ff", "Toggle on, rings, recovered"),
        "fg":            ("#3d43a8", "#c9ccff", "Accent text"),
        "subtle":        ("#e2e4ff", "#2c2f55", "Needs-you badge, drop target"),
        "contrast":      ("#ffffff", "#111214", "Checkmark and knob on accent"),
    },
    "danger": {
        "DEFAULT":       ("#e5484d", "#e5484d", "Failure dots and marks"),
        "fg":            ("#b8262c", "#ff9a9d", "Failure text"),
        "subtle":        ("#fde8e8", "#3a1c1e", "Failure badge"),
    },
    "warning": {
        "DEFAULT":       ("#b26b10", "#e0922b", "Degraded marks"),
        "fg":            ("#9a5a0c", "#f0b866", "Degraded text"),
        "subtle":        ("#fdf1e1", "#3a2b16", "Degraded badge"),
    },
    "success": {
        "DEFAULT":       ("#2f9563", "#3a9f6b", "Live dot"),
    },
}
FAMILY = {"surface": "gray", "fg": "gray", "line": "gray", "primary": "gray",
          "accent": "periwinkle", "danger": "red", "warning": "amber", "success": "green"}
FAMILY_OVERRIDE = {("accent", "contrast"): "gray", ("primary", "fg"): "gray"}

SHADOW = {
    "raised":   ("0 1px 2px rgb(16 18 22 / .05), 0 2px 16px -13px rgb(16 18 22 / .12)",
                 "0 0 0 1px rgb(255 255 255 / .04), 0 2px 16px -13px rgb(0 0 0 / .5)"),
    "xs":       ("0 1px 2px rgb(16 18 22 / .05)", "0 1px 2px rgb(0 0 0 / .3)"),
    "floating": ("0 2px 4px rgb(16 18 22 / .06), 0 18px 40px -12px rgb(16 18 22 / .22)",
                 "0 0 0 1px rgb(255 255 255 / .06), 0 18px 40px -12px rgb(0 0 0 / .7)"),
}
FONT = {"sans": '"IBM Plex Sans", ui-sans-serif, system-ui, sans-serif',
        "mono": '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace'}
# size, line height, weight, family
TEXT = {
    "display": (56, 56, 500, "sans", "The one hero number per page"),
    "title":   (32, 40, 500, "sans", "Page titles"),
    "heading": (20, 28, 500, "sans", "Dialog titles, detail headline"),
    "body-lg": (14, 20, 500, "sans", "Card titles, rule names"),
    "body":    (13, 20, 400, "sans", "Default text, tables"),
    "caption": (12, 16, 400, "sans", "Metadata, hints, counts"),
    "label":   (12, 16, 500, "sans", "Section and field labels"),
    "button-md": (13, 20, 500, "sans", "Labels of md buttons"),
    "button-sm": (12, 12, 500, "sans", "Labels of sm buttons"),
    "micro":   (11, 16, 400, "mono", "IDs, codes, times, log lines"),
}
RADIUS = {"xs": 4, "sm": 6, "md": 8, "lg": 12}
# Buttons: lg horizontally, md vertically, so corners read wider than tall.
RADIUS_BUTTON = "12px"
SPACING_BASE = 4
# Component spacing: own tokens, each pointing at a step of the 4-pt scale (half-steps allowed).
# step x 4 = px. Tailwind: px-(--button-padding-icon) etc.
COMPONENT_SPACING = {
    "button-padding-text-md": (3,   "Text side of an md button"),
    "button-padding-text-sm": (2.5, "Text side of an sm button"),
    "button-padding-icon":    (2,   "Icon side of any button; both sides of icon-only"),
    "button-gap-md":          (1.5, "Icon to label, md"),
    "button-gap-sm":          (1,   "Icon to label, sm"),
    "badge-padding-x":        (2.5, "Status badge sides"),
    "nav-padding-x":          (3,   "Nav row sides"),
    "segmented-padding-icon": (1.75,"Icon-only segmented option sides: (32 - 18) / 2 = 7"),
}

# ---------------------------------------------------------------- colour maths
def rgb(h): h = h.lstrip("#"); return [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
def lin(c): return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def lum(h): r, g, b = map(lin, rgb(h)); return 0.2126 * r + 0.7152 * g + 0.0722 * b
def ratio(a, b): la, lb = sorted((lum(a), lum(b)), reverse=True); return (la + 0.05) / (lb + 0.05)
def lstar(h):
    y = lum(h); return 116 * (y ** (1 / 3) if y > 216 / 24389 else (24389 / 27 * y + 16) / 116) - 16

# ---------------------------------------------------------------- primitives
# Step = (100 - L*) x 10, rounded to 5: higher is darker, and the gap between two steps
# roughly predicts their contrast. gray-30 is near white, gray-960 near black.
prims = {}   # family -> {step: hex}
alias = {}   # hex+family -> "family.step"
def prim(fam, h):
    key = (fam, h.lower())
    if key in alias: return alias[key]
    base = max(0, round((100 - lstar(h)) * 10 / 5) * 5)
    scale = prims.setdefault(fam, {})
    for d in (0, 5, -5, 10, -10, 15, -15):
        step = base + d
        if str(step) not in scale or scale[str(step)] == h.lower(): break
    scale[str(step)] = h.lower(); alias[key] = f"{fam}.{step}"
    return alias[key]

theme = {"light": {}, "dark": {}}
flat = {"light": {}, "dark": {}}  # css var -> hex
for grp, toks in THEME.items():
    for name, (lt, dk, desc) in toks.items():
        fam = FAMILY_OVERRIDE.get((grp, name), FAMILY[grp])
        var = f"--color-{grp}" + ("" if name == "DEFAULT" else f"-{name}")
        for mode, hx in (("light", lt), ("dark", dk)):
            ref = prim(fam, hx)
            theme[mode].setdefault(grp, {})[name] = {"$type": "color", "$value": "{primitive." + ref + "}",
                                                    "$description": desc}
            flat[mode][var] = (hx, ref)

prims = {f: dict(sorted(s.items(), key=lambda kv: int(kv[0]))) for f, s in prims.items()}
tokens = {
    "$description": "Switchyard design tokens. Theme tokens alias primitives; components use theme tokens only.",
    "primitive": {f: {k: {"$type": "color", "$value": v} for k, v in s.items()} for f, s in prims.items()},
    "theme": theme,
    "shadow": {m: {k: {"$type": "shadow", "$value": v[i]} for k, v in SHADOW.items()}
               for i, m in enumerate(("light", "dark"))},
    "font": {k: {"$type": "fontFamily", "$value": v} for k, v in FONT.items()},
    "text": {k: {"$type": "typography", "$value": {"fontFamily": "{font." + f + "}", "fontSize": f"{s}px",
                                                    "lineHeight": f"{l}px", "fontWeight": w},
                 "$description": d} for k, (s, l, w, f, d) in TEXT.items()},
    "radius": {**{k: {"$type": "dimension", "$value": f"{v}px"} for k, v in RADIUS.items()},
               "full": {"$type": "dimension", "$value": "9999px"},
               "button": {"$type": "dimension", "$value": RADIUS_BUTTON,
                          "$description": "12px, circular, as in Figma radius/button. Buttons only; one step rounder than controls (md 8)."}},
    "spacing": {"base": {"$type": "dimension", "$value": f"{SPACING_BASE}px",
                         "$description": "Tailwind multiplies this: p-4 = 16px. Steps 1, 2, 3, 4, 5, 6, 8, 10, 12, plus half-steps 0.5, 1.5, 2.5 for components."},
                **{k: {"$type": "dimension", "$value": f"{v * SPACING_BASE:g}px", "$description": d}
                   for k, (v, d) in COMPONENT_SPACING.items()}},
}
(ROOT / "tokens" / "tokens.json").write_text(json.dumps(tokens, indent=2))

# ---------------------------------------------------------------- theme.css
pv = lambda ref: "--" + ref.replace(".", "-")
L = ["/* GENERATED by tokens/tokens.py from tokens.json. Do not edit by hand. */", "",
     "/* Primitives: raw values, no meaning. Not exposed as Tailwind classes on purpose. */", ":root {"]
for f, s in prims.items():
    L.append("  " + " ".join(f"--{f}-{k}: {v};" for k, v in s.items()))
L.append("  /* Component spacing (tokens.json spacing.*). Use as px-(--button-padding-icon). */")
L += [f"  --{k}: {v * SPACING_BASE:g}px;" for k, (v, _) in COMPONENT_SPACING.items()]
L += ["}", "", "@theme {",
      "  --color-*: initial;", "  --shadow-*: initial;", "  --text-*: initial;", "  --radius-*: initial;",
      "  --font-*: initial;", f"  --spacing: {SPACING_BASE}px;"]
for var, (hx, ref) in flat["light"].items(): L.append(f"  {var}: var({pv(ref)});")
for k, v in SHADOW.items(): L.append(f"  --shadow-{k}: {v[0]};")
for k, v in FONT.items(): L.append(f"  --font-{k}: {v};")
for k, (s, l, w, f, _) in TEXT.items():
    L.append(f"  --text-{k}: {s}px; --text-{k}--line-height: {l}px; --text-{k}--font-weight: {w};")
for k, v in RADIUS.items(): L.append(f"  --radius-{k}: {v}px;")
L += ["  --radius-full: 9999px;", f"  --radius-button: {RADIUS_BUTTON};",
      "  --ease-open: cubic-bezier(.2,.8,.2,1);", "  --ease-close: cubic-bezier(.4,0,.2,1);",
      "  --animate-flash: flash .9s ease;", "  --animate-shimmer: shimmer 1.4s infinite;",
      "  @keyframes flash { 0% { box-shadow: 0 0 0 3px var(--color-accent); } }",
      "  @keyframes shimmer { to { background-position: -200% 0; } }", "}", ""]
dark = [f"  {var}: var({pv(ref)});" for var, (hx, ref) in flat["dark"].items()]
dark += [f"  --shadow-{k}: {v[1]};" for k, v in SHADOW.items()]
L += ["/* Dark: explicit choice, or the system setting when no choice is stored. */",
      ":root[data-theme=dark] {", "  color-scheme: dark;", *dark, "}",
      "@media (prefers-color-scheme: dark) {", "  :root:not([data-theme=light]) {", "    color-scheme: dark;",
      *["  " + x for x in dark], "  }", "}", ":root[data-theme=light] { color-scheme: light; }", ""]
(ROOT / "src" / "theme.css").write_text("\n".join(L))

# ---------------------------------------------------------------- contrast check
TEXT_ON = ["raised", "panel", "frame", "sidebar", "sunken", "muted"]
PAIRS = []
for f in ["fg", "fg-secondary", "fg-muted"]:
    for s in TEXT_ON: PAIRS.append((f, "surface-" + s, 4.5, "text"))
PAIRS += [("primary-fg", "primary", 4.5, "text"), ("fg-inverse", "surface-inverse", 4.5, "text"),
          ("fg-inverse-muted", "surface-inverse", 4.5, "icon on rail")]
for t in ["accent", "danger", "warning"]:
    PAIRS += [(f"{t}-fg", f"{t}-subtle", 4.5, "badge text"), (f"{t}-fg", "surface-raised", 4.5, "text"),
              (f"{t}-fg", "surface-panel", 4.5, "text")]
for t in ["accent", "danger", "warning", "success"]:
    PAIRS += [(t, "surface-raised", 3, "mark"), (t, "surface-panel", 3, "mark")]
PAIRS += [("accent-contrast", "accent", 3, "checkmark, knob")]
# Controls sit on cards, panels and the sidebar, never directly on the frame.
for s in ["raised", "panel", "sidebar"]: PAIRS.append(("line-control", "surface-" + s, 3, "control edge"))
PAIRS += [("surface-raised", "line-control", 3, "knob on toggle off")]

hx = lambda mode, n: flat[mode]["--color-" + n][0]
rows, fails = [], []
for fg, bg, need, kind in PAIRS:
    r = [ratio(hx(m, fg), hx(m, bg)) for m in ("light", "dark")]
    ok = all(x >= need for x in r)
    rows.append(f"| {fg} | {bg} | {kind} | {need} | {r[0]:.2f} | {r[1]:.2f} | {'pass' if ok else 'FAIL'} |")
    if not ok: fails.append(f"{fg} on {bg}: {r[0]:.2f} / {r[1]:.2f} (needs {need})")
md = ["# Contrast check (WCAG 2.2 AA)", "", f"{len(PAIRS)} pairs, {len(fails)} failing.", "",
      "| Foreground | Background | Use | Min | Light | Dark | |", "|---|---|---|---|---|---|---|", *rows, "",
      "Not checked on purpose: fg-disabled (decoration and disabled only), line and line-strong (surfaces already differ), line-control on surface-frame (no control sits directly on the frame)."]
(ROOT / "tokens" / "contrast.md").write_text("\n".join(md))
print(f"tokens: {sum(len(s) for s in prims.values())} primitives, {len(flat['light'])} theme colours; "
      f"contrast {len(PAIRS) - len(fails)}/{len(PAIRS)} pass")
for f in fails: print("  FAIL", f)
sys.exit(1 if fails else 0)
