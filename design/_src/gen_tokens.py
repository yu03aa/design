#!/usr/bin/env python3
"""STRATA design tokens generator.

Single source of truth -> design/tokens/tokens.css + design/tokens/tokens.json
Two layers:  primitive (raw values)  ->  semantic (meaning, references primitives)
CSS custom property naming: --{category}-{concept}-{variant}
JSON format: W3C Design Tokens style ($value / $type), aliases written as {group.path}.
"""
import json, re, sys, os
from collections import OrderedDict as OD

OUT = sys.argv[1] if len(sys.argv) > 1 else "."

def t(value, type_, desc=None):
    d = OD([("$value", value), ("$type", type_)])
    if desc:
        d["$description"] = desc
    return d

# ----------------------------------------------------------------------------
# PRIMITIVE
# ----------------------------------------------------------------------------
P = OD()

# --- color ---------------------------------------------------------------
neutral = OD([
    ("0", "#000000"), ("50", "#060606"), ("100", "#0A0A0A"), ("150", "#0F0F0F"),
    ("200", "#141414"), ("250", "#181818"), ("300", "#1F1F1F"), ("350", "#262626"),
    ("400", "#2E2E2E"), ("500", "#4A4A4A"), ("600", "#666666"), ("700", "#808080"),
    ("800", "#A8A8A8"), ("900", "#CFCFCF"), ("950", "#EDEDED"), ("1000", "#FFFFFF"),
])
def alpha_scale(rgb, alphas):
    r, g, b = rgb
    return OD((f"a{int(a*100):02d}", f"rgba({r}, {g}, {b}, {a})") for a in alphas)

P["color"] = OD()
P["color"]["neutral"] = OD((k, t(v, "color")) for k, v in neutral.items())
P["color"]["white"] = OD((k, t(v, "color")) for k, v in alpha_scale(
    (255, 255, 255), [0.04, 0.05, 0.06, 0.08, 0.10, 0.12, 0.16, 0.20, 0.24, 0.32, 0.40, 0.56, 0.72, 0.90]).items())
P["color"]["black"] = OD((k, t(v, "color")) for k, v in alpha_scale(
    (0, 0, 0), [0.24, 0.40, 0.48, 0.55, 0.60, 0.72]).items())
P["color"]["orange"] = OD([
    ("400", t("#FF6236", "color")), ("500", t("#FF4A1C", "color", "Signal orange. The single UI accent.")),
    ("600", t("#E03D12", "color")), ("700", t("#A82E0B", "color")),
])
for k, v in alpha_scale((255, 74, 28), [0.12, 0.20, 0.32, 0.56]).items():
    P["color"]["orange"][k] = t(v, "color")
P["color"]["red"] = OD([("500", t("#F2486B", "color")), ("a12", t("rgba(242, 72, 107, 0.12)", "color"))])
P["color"]["green"] = OD([("500", t("#52CF8A", "color")), ("a12", t("rgba(82, 207, 138, 0.12)", "color"))])
P["color"]["amber"] = OD([("500", t("#F2B84B", "color")), ("a12", t("rgba(242, 184, 75, 0.12)", "color"))])
P["color"]["blue"] = OD([("500", t("#4C9AFF", "color")), ("a12", t("rgba(76, 154, 255, 0.12)", "color"))])

# --- typography ------------------------------------------------------------
SANS = ('"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, '
        '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic UI", "Yu Gothic", Meiryo, sans-serif')
MONO = ('"JetBrains Mono", "SF Mono", ui-monospace, Menlo, Consolas, "Hiragino Sans", '
        '"Noto Sans JP", "Yu Gothic", monospace')
P["font"] = OD()
P["font"]["family"] = OD([
    ("sans", t(SANS, "fontFamily", "UI sans. Latin = Inter (bundled), Japanese = system fallback.")),
    ("mono", t(MONO, "fontFamily", "Numerals, dimensions, labels, shortcuts. JetBrains Mono (bundled).")),
])
P["font"]["size"] = OD([
    ("2xs", t("10px", "dimension")), ("xs", t("11px", "dimension")), ("sm", t("12px", "dimension")),
    ("md", t("14px", "dimension")), ("lg", t("16px", "dimension")), ("xl", t("20px", "dimension")),
    ("2xl", t("28px", "dimension")), ("3xl", t("40px", "dimension")),
])
P["font"]["weight"] = OD([("regular", t(400, "fontWeight")), ("medium", t(500, "fontWeight")), ("semibold", t(600, "fontWeight"))])
P["font"]["line-height"] = OD([
    ("2xs", t("16px", "dimension")), ("xs", t("16px", "dimension")), ("sm", t("16px", "dimension")),
    ("md", t("20px", "dimension")), ("lg", t("24px", "dimension")), ("xl", t("28px", "dimension")),
    ("2xl", t("36px", "dimension")), ("3xl", t("48px", "dimension")),
])
P["font"]["letter-spacing"] = OD([
    ("tight", t("-0.01em", "dimension")), ("normal", t("0em", "dimension")),
    ("wide", t("0.04em", "dimension")), ("caps", t("0.08em", "dimension")), ("wordmark", t("0.24em", "dimension")),
])

# --- space (4px sub-grid, 8px main grid) ----------------------------------
P["space"] = OD((k, t(v, "dimension")) for k, v in [
    ("0", "0px"), ("0-5", "2px"), ("1", "4px"), ("2", "8px"), ("3", "12px"), ("4", "16px"), ("5", "20px"),
    ("6", "24px"), ("8", "32px"), ("10", "40px"), ("12", "48px"), ("16", "64px"), ("20", "80px")])

# --- radius ---------------------------------------------------------------
P["radius"] = OD((k, t(v, "dimension")) for k, v in [
    ("none", "0px"), ("xs", "2px"), ("sm", "4px"), ("md", "8px"), ("lg", "12px"), ("full", "9999px")])

# --- border width ----------------------------------------------------------
P["border-width"] = OD((k, t(v, "dimension")) for k, v in [
    ("hairline", "1px"), ("medium", "1.5px"), ("thick", "2px")])

# --- shadow ----------------------------------------------------------------
P["shadow"] = OD([
    ("level-1", t("0 4px 16px rgba(0, 0, 0, 0.40)", "shadow")),
    ("level-2", t("0 8px 24px rgba(0, 0, 0, 0.50)", "shadow")),
    ("level-3", t("0 24px 64px rgba(0, 0, 0, 0.60)", "shadow")),
])

# --- z-index ---------------------------------------------------------------
P["z"] = OD((str(v), t(v, "number")) for v in [0, 10, 20, 30, 40, 100, 110, 200, 210, 300, 400])

# --- motion ----------------------------------------------------------------
P["duration"] = OD((k, t(v, "duration")) for k, v in [
    ("instant", "0ms"), ("fast", "100ms"), ("normal", "160ms"), ("slow", "240ms"),
    ("dialog-in", "200ms"), ("dialog-out", "120ms"), ("view", "600ms"), ("tooltip-delay", "500ms")])
P["easing"] = OD((k, t(v, "cubicBezier")) for k, v in [
    ("standard", [0.2, 0, 0, 1]), ("decelerate", [0, 0, 0.2, 1]), ("accelerate", [0.4, 0, 1, 1]),
    ("view", [0.65, 0, 0.35, 1]), ("linear", [0, 0, 1, 1])])

# ----------------------------------------------------------------------------
# SEMANTIC
# ----------------------------------------------------------------------------
S = OD()
def ref(path):
    return "{primitive." + path + "}"

c = OD()
c["surface"] = OD([
    ("app", t(ref("color.neutral.100"), "color", "App / viewport background")),
    ("panel", t(ref("color.neutral.150"), "color", "TopBar, Layers, Inspector, Timeline")),
    ("raised", t(ref("color.neutral.200"), "color", "Floating controls, dialog body")),
    ("overlay", t(ref("color.neutral.250"), "color", "Menus, selects, toasts")),
    ("tooltip", t(ref("color.neutral.300"), "color", "Tooltip. One step above overlay so it reads on top of menus")),
    ("dragging", t(ref("color.neutral.300"), "color", "Layer row while dragged (lifted)")),
    ("segment-selected", t(ref("color.neutral.400"), "color", "Selected item in a segmented control")),
    ("input-editing", t(ref("color.neutral.100"), "color", "Text field / number field while typing (darker well)")),
    ("control", t(ref("color.white.a05"), "color", "Input / secondary button fill (alpha so it adapts to parent)")),
    ("control-hover", t(ref("color.white.a08"), "color")),
    ("control-pressed", t(ref("color.white.a04"), "color")),
    ("hover", t(ref("color.white.a05"), "color", "Row / menu item hover")),
    ("pressed", t(ref("color.white.a10"), "color")),
    ("selected", t(ref("color.orange.a12"), "color", "Selected row")),
    ("selected-muted", t(ref("color.white.a08"), "color", "Secondary-selected (multi-select) row")),
    ("scrim", t(ref("color.black.a60"), "color", "Modal backdrop")),
])
c["border"] = OD([
    ("subtle", t(ref("color.white.a06"), "color", "Field default, inner dividers")),
    ("default", t(ref("color.white.a10"), "color", "Panel dividers, menus, secondary button")),
    ("strong", t(ref("color.white.a20"), "color", "Hover on bordered controls")),
    ("accent", t(ref("color.orange.500"), "color", "Text-edit focus, selection")),
])
c["text"] = OD([
    ("primary", t(ref("color.neutral.950"), "color", "16.4:1 on panel")),
    ("secondary", t(ref("color.neutral.800"), "color", "8.1:1 on panel")),
    ("tertiary", t(ref("color.neutral.700"), "color", "4.9:1 on panel (AA)")),
    ("disabled", t(ref("color.neutral.500"), "color", "Disabled only. Not for readable content.")),
    ("inverse", t(ref("color.neutral.100"), "color", "On accent / light fills (5.9:1 on accent)")),
    ("accent", t(ref("color.orange.500"), "color", "5.7:1 on panel")),
    ("danger", t(ref("color.red.500"), "color")),
])
c["icon"] = OD([
    ("default", t(ref("color.neutral.800"), "color")),
    ("hover", t(ref("color.neutral.950"), "color")),
    ("active", t(ref("color.orange.500"), "color")),
    ("disabled", t(ref("color.neutral.500"), "color")),
    ("strong", t(ref("color.neutral.950"), "color")),
])
c["accent"] = OD([
    ("base", t(ref("color.orange.500"), "color")),
    ("hover", t(ref("color.orange.400"), "color")),
    ("pressed", t(ref("color.orange.600"), "color")),
    ("subtle", t(ref("color.orange.a12"), "color")),
    ("muted", t(ref("color.orange.a32"), "color")),
    ("on", t(ref("color.neutral.100"), "color", "Text / icon on accent fill")),
])
c["state"] = OD([
    ("success", t(ref("color.green.500"), "color")), ("success-subtle", t(ref("color.green.a12"), "color")),
    ("warning", t(ref("color.amber.500"), "color")), ("warning-subtle", t(ref("color.amber.a12"), "color")),
    ("danger", t(ref("color.red.500"), "color")), ("danger-subtle", t(ref("color.red.a12"), "color")),
    ("info", t(ref("color.blue.500"), "color")), ("info-subtle", t(ref("color.blue.a12"), "color")),
])
c["focus"] = OD([("ring", t(ref("color.white.a90"), "color", "2px outline, 1px offset. Never removed."))])
c["viewport"] = OD([
    ("bg", t(ref("color.neutral.100"), "color", "Workspace clear color")),
    ("scrim", t("rgba(10, 10, 10, 0.60)", "color", "Outside-frame dim. Same hue as bg so the bg itself does not change.")),
    ("grid-minor", t(ref("color.white.a10"), "color", "Before scrim. Appears as ~4% outside the frame.")),
    ("grid-major", t("rgba(255, 255, 255, 0.20)", "color", "Before scrim. Appears as ~8% outside the frame.")),
    ("grid-axis-x", t("rgba(242, 72, 107, 0.45)", "color", "World X axis line on the grid")),
    ("grid-axis-y", t("rgba(82, 207, 138, 0.45)", "color", "World Y axis line on the grid")),
    ("frame-line", t(ref("color.white.a40"), "color", "1px export-frame edge")),
    ("frame-corner", t(ref("color.white.a90"), "color", "1.5px corner marks")),
    ("frame-tick", t(ref("color.white.a32"), "color", "Frame ruler ticks")),
    ("frame-label", t(ref("color.neutral.800"), "color", "Dimension label")),
    ("selection-outline", t(ref("color.orange.500"), "color")),
    ("selection-halo", t(ref("color.black.a55"), "color", "1px dark halo outside the outline (legible on orange art)")),
    ("selection-handle-fill", t(ref("color.neutral.1000"), "color")),
    ("selection-handle-stroke", t(ref("color.orange.500"), "color")),
    ("hover-outline", t("rgba(255, 255, 255, 0.72)", "color")),
    ("gizmo-x", t(ref("color.red.500"), "color")),
    ("gizmo-y", t(ref("color.green.500"), "color")),
    ("gizmo-z", t(ref("color.blue.500"), "color")),
    ("gizmo-active", t(ref("color.neutral.1000"), "color", "Hovered / dragged handle")),
    ("gizmo-plane-fill", t(ref("color.white.a16"), "color")),
    ("light-helper", t("#E8D9A0", "color")),
    ("snap-guide", t("rgba(255, 74, 28, 0.56)", "color")),
    ("origin-marker", t(ref("color.white.a56"), "color")),
    ("plane-edge", t(ref("color.white.a10"), "color", "Outline of each layer plane in Explode / Orbit")),
    ("checker-a", t("#1A1A1A", "color", "Transparency checker (thumbnails, color field)")),
    ("checker-b", t("#262626", "color")),
])
c["timeline"] = OD([
    ("ruler-tick", t(ref("color.white.a24"), "color")),
    ("ruler-label", t(ref("color.neutral.700"), "color")),
    ("loop-region", t(ref("color.orange.a12"), "color")),
    ("loop-edge", t(ref("color.orange.500"), "color")),
    ("playhead", t(ref("color.orange.500"), "color")),
    ("lane-wave", t(ref("color.neutral.800"), "color")),
    ("lane-wave-selected", t(ref("color.orange.500"), "color")),
    ("lane-fill", t(ref("color.white.a04"), "color")),
])
S["color"] = c

S["type"] = OD()
def role(name, family, size, weight, ls, extra=None):
    d = OD([
        ("family", t(ref("font.family." + family), "fontFamily")),
        ("size", t(ref("font.size." + size), "dimension")),
        ("weight", t(ref("font.weight." + weight), "fontWeight")),
        ("line-height", t(ref("font.line-height." + size), "dimension")),
        ("letter-spacing", t(ref("font.letter-spacing." + ls), "dimension")),
    ])
    if extra:
        d["$description"] = extra
    S["type"][name] = d
role("overline", "mono", "2xs", "medium", "caps", "UPPERCASE. Section titles, panel micro-labels.")
role("caption", "mono", "2xs", "regular", "wide", "Dimensions, readouts, shortcuts, axis labels.")
role("label", "sans", "xs", "medium", "normal", "Buttons, tabs, segmented, menu items.")
role("body", "sans", "xs", "regular", "normal", "Default UI text, field labels, hints.")
role("value", "mono", "xs", "regular", "normal", "Numeric / hex values in fields. tabular-nums.")
role("name", "sans", "sm", "medium", "normal", "Layer names, inspector header.")
role("title-sm", "sans", "sm", "semibold", "normal", "Panel titles.")
role("title", "sans", "md", "semibold", "normal", "Dialog titles, toast titles.")
role("heading", "sans", "lg", "semibold", "tight", "Template card titles, empty-state titles.")
role("display", "sans", "xl", "semibold", "tight", "Large dialog headline.")
role("display-lg", "sans", "2xl", "semibold", "tight", "Template picker headline.")
role("hero", "sans", "3xl", "semibold", "tight", "Reserved for the template picker title.")
role("wordmark", "sans", "xs", "semibold", "wordmark", "STRATA wordmark. Uppercase.")

# --- space (semantic)
S["space"] = OD([
    ("inset-panel", t(ref("space.4"), "dimension", "Horizontal padding in panels")),
    ("inset-control", t(ref("space.2"), "dimension", "Horizontal padding inside controls")),
    ("inset-menu", t(ref("space.1"), "dimension")),
    ("inset-dialog", t(ref("space.6"), "dimension")),
    ("gap-tight", t(ref("space.1"), "dimension", "Between related controls (axis fields)")),
    ("gap-control", t(ref("space.2"), "dimension")),
    ("gap-group", t(ref("space.4"), "dimension")),
    ("gap-section", t(ref("space.6"), "dimension")),
    ("margin-float", t(ref("space.4"), "dimension", "Floating control to viewport edge")),
])

# --- size (semantic, component dimensions)
S["size"] = OD([
    ("control-sm", t("20px", "dimension")), ("control-md", t("24px", "dimension")), ("control-lg", t("32px", "dimension")),
    ("icon-sm", t("12px", "dimension")), ("icon-md", t("16px", "dimension")), ("icon-lg", t("20px", "dimension")),
    ("topbar-height", t("48px", "dimension")),
    ("panel-layers-width", t("272px", "dimension")),
    ("panel-inspector-width", t("304px", "dimension")),
    ("panel-header-height", t("40px", "dimension")),
    ("section-header-height", t("32px", "dimension")),
    ("field-row-pitch", t("28px", "dimension", "24px control + 4px gap")),
    ("field-label-width", t("48px", "dimension")),
    ("timeline-height", t("168px", "dimension", "Default. Range 40 (collapsed) to 320.")),
    ("timeline-height-collapsed", t("40px", "dimension")),
    ("timeline-header-height", t("40px", "dimension")),
    ("timeline-ruler-height", t("24px", "dimension")),
    ("timeline-lane-height", t("24px", "dimension")),
    ("timeline-label-width", t("200px", "dimension")),
    ("layer-row-height", t("48px", "dimension")),
    ("layer-thumb", t("32px", "dimension")),
    ("view-control-width", t("320px", "dimension")),
    ("view-control-height", t("80px", "dimension")),
    ("slider-thumb", t("12px", "dimension")),
    ("slider-track", t("2px", "dimension")),
    ("toggle-width", t("28px", "dimension")), ("toggle-height", t("16px", "dimension")),
    ("swatch", t("16px", "dimension")),
    ("dialog-sm", t("320px", "dimension", "Confirm / alert")), ("dialog-md", t("560px", "dimension")), ("dialog-lg", t("880px", "dimension", "Export")),
    ("dialog-header-height", t("56px", "dimension")), ("dialog-header-height-sm", t("48px", "dimension")),
    ("dialog-footer-height", t("72px", "dimension")), ("dialog-footer-height-sm", t("56px", "dimension")),
    ("menu-min-width", t("144px", "dimension", "Submenu / select menu floor")),
    ("menu-width-default", t("200px", "dimension", "Context menus")),
    ("menu-item-height", t("24px", "dimension")),
    ("tooltip-max-width", t("240px", "dimension")),
    ("toast-width", t("320px", "dimension", "Default. Range 280 to 400.")),
    ("toast-width-min", t("280px", "dimension")), ("toast-width-max", t("400px", "dimension")),
    ("picker-card-width", t("352px", "dimension")), ("picker-card-gap", t("24px", "dimension")), ("picker-preview-height", t("368px", "dimension")),
    ("export-preview-pane-width", t("384px", "dimension")), ("export-settings-pane-width", t("496px", "dimension")),
    ("window-min-width", t("1280px", "dimension")), ("window-min-height", t("800px", "dimension")),
    ("window-base-width", t("1440px", "dimension")), ("window-base-height", t("900px", "dimension")),
])

S["radius"] = OD([
    ("control", t(ref("radius.sm"), "dimension")),
    ("swatch", t(ref("radius.xs"), "dimension")),
    ("segment", t(ref("radius.xs"), "dimension")),
    ("floating", t(ref("radius.md"), "dimension")),
    ("menu", t(ref("radius.md"), "dimension")),
    ("dialog", t(ref("radius.lg"), "dimension")),
    ("pill", t(ref("radius.full"), "dimension")),
    ("panel", t(ref("radius.none"), "dimension", "Docked panels are square")),
])
S["border"] = OD([
    ("width-default", t(ref("border-width.hairline"), "dimension")),
    ("width-strong", t(ref("border-width.medium"), "dimension")),
    ("width-focus", t(ref("border-width.thick"), "dimension")),
    ("focus-offset", t("1px", "dimension")),
])
S["shadow"] = OD([
    ("float", t(ref("shadow.level-1"), "shadow", "ViewControl, toolbar")),
    ("popover", t(ref("shadow.level-2"), "shadow", "Menus, selects, tooltips, color picker")),
    ("dialog", t(ref("shadow.level-3"), "shadow", "Modal")),
])
S["z-index"] = OD((k, t(ref("z." + str(v)), "number")) for k, v in [
    ("viewport-canvas", 0), ("viewport-overlay", 10), ("panel", 20), ("floating", 30), ("resize-handle", 40),
    ("menu", 100), ("tooltip", 110), ("backdrop", 200), ("modal", 210), ("toast", 300), ("drag-ghost", 400)])
S["motion"] = OD([
    ("duration-hover", t(ref("duration.fast"), "duration", "Color / background change")),
    ("duration-press", t(ref("duration.instant"), "duration")),
    ("duration-popover", t(ref("duration.normal"), "duration")),
    ("duration-toast-in", t(ref("duration.normal"), "duration")),
    ("duration-dialog-in", t(ref("duration.dialog-in"), "duration")),
    ("duration-dialog-out", t(ref("duration.dialog-out"), "duration")),
    ("duration-view", t(ref("duration.view"), "duration", "2D / Explode / Orbit camera + explode-factor interpolation")),
    ("duration-panel", t(ref("duration.slow"), "duration", "Section collapse, timeline resize snap")),
    ("easing-standard", t(ref("easing.standard"), "cubicBezier")),
    ("easing-enter", t(ref("easing.decelerate"), "cubicBezier")),
    ("easing-exit", t(ref("easing.accelerate"), "cubicBezier")),
    ("easing-view", t(ref("easing.view"), "cubicBezier")),
])

# --- viewport numerics (consumed by the three.js scene, not CSS-only)
V = OD()
def n(v, u="px", d=None):
    return t(f"{v}{u}" if u else v, "dimension" if u else "number", d)
V["grid"] = OD([
    ("minor-spacing", n(60, "px", "World units (artboard px). Origin = frame center.")),
    ("major-spacing", n(300, "px", "Every 5th line")),
    ("line-width", n(1, "px", "Screen px, constant")),
    ("fade-start", n(800, "px", "Radial distance from camera target where alpha begins to fall")),
    ("fade-end", n(2400, "px", "Alpha reaches 0")),
    ("lod-hide-below", n(6, "px", "Minor lines hidden when on-screen spacing is below this")),
    ("lod-full-above", n(12, "px", "Minor lines fully visible above this")),
    ("plane-z", n(-2, "px", "Grid plane sits 2px behind the Background layer (z = 0)")),
    ("extent", n(24000, "px", "Half extent of the grid mesh")),
    ("grazing-fade", t([0.02, 0.15], "number", "smoothstep(a, b, |dot(viewDir, planeNormal)|) multiplies alpha")),
])
V["frame"] = OD([
    ("fit-height", n(0.64, None, "Max frame height = 0.64 x viewport height")),
    ("fit-width", n(0.72, None, "Max frame width = 0.72 x viewport width")),
    ("corner-length", n(16)), ("corner-width", n(1.5)), ("line-width", n(1)),
    ("tick-minor-step", n(100, "px", "Export px between minor ticks")),
    ("tick-major-step", n(500, "px", "Export px between major ticks")),
    ("tick-minor-length", n(4)), ("tick-major-length", n(8)), ("tick-gap", n(6, "px", "Frame edge to tick start")),
    ("label-gap", n(22, "px", "Frame top edge to label baseline (above the ticks)")),
    ("scrim-opacity", n(0.6, None)),
])
V["selection"] = OD([
    ("outline-width", n(1.5)), ("halo-width", n(1)), ("handle-size", n(6)),
    ("hover-outline-width", n(1)), ("readout-offset", n(8)),
])
V["gizmo"] = OD([
    ("axis-length", n(64, "px", "Constant screen size")), ("axis-width", n(2)), ("arrow-head", n(10)),
    ("plane-offset", n(20)), ("plane-size", n(14)), ("hit-radius", n(8)),
    ("ring-radius", n(56)), ("cube-size", n(8)),
])
V["camera"] = OD([
    ("view-2d", t(OD([("yaw", -0), ("pitch", 0), ("fov", 14), ("explode", 0)]), "camera", "degrees; front-on, near-orthographic")),
    ("view-explode", t(OD([("yaw", -38), ("pitch", 14), ("fov", 24), ("explode", 1)]), "camera", "Viewed from the left-front. Negative yaw = camera at -X (front layers shift right)")),
    ("view-orbit", t(OD([("yaw", -38), ("pitch", 14), ("fov", 24), ("explode", 1)]), "camera", "Initial pose = Explode; then free")),
    ("transition-duration", n(600, "ms")),
    ("transition-easing", t([0.65, 0, 0.35, 1], "cubicBezier")),
    ("explode-fit-scale", n(1.22, None, "Explode default framing: projected stack bounds = 1.22 x the frame-fit size, so outer planes bleed over the frame edge (shows the dim region)")),
])
V["depth"] = OD([("default", n(80)), ("min", n(0)), ("max", n(240)), ("step", n(1))])

# --- artwork palettes (templates). Not UI chrome.
A = OD()
A["a"] = OD([
    ("black", t("#000000", "color")), ("orange", t("#FF4A1C", "color")), ("bone", t("#EFEBE3", "color")),
    ("graphite", t("#2E2E2E", "color")), ("smoke", t("#9A9A9A", "color")),
])
A["b"] = OD([
    ("cream", t("#ECE6D6", "color")), ("ink", t("#14130F", "color")), ("terracotta", t("#C65A3C", "color")),
    ("grid", t("#D3CCB9", "color")), ("stone", t("#8F8A7C", "color")),
])
A["c"] = OD([
    ("black", t("#000000", "color")), ("cyan", t("#2FD0E3", "color")), ("white", t("#F4F4F4", "color")),
    ("haze", t("#6B6B6B", "color")), ("steel", t("#9FB4B9", "color")),
])

ROOT = OD([("$description", "STRATA design tokens v1. Two layers: primitive -> semantic. Aliases are written {group.path}."),
           ("primitive", P), ("semantic", S), ("viewport", V), ("artwork", A)])

# ----------------------------------------------------------------------------
# JSON
# ----------------------------------------------------------------------------
os.makedirs(OUT, exist_ok=True)
with open(os.path.join(OUT, "tokens.json"), "w", encoding="utf-8") as f:
    json.dump(ROOT, f, ensure_ascii=False, indent=2)
    f.write("\n")

# ----------------------------------------------------------------------------
# CSS
# ----------------------------------------------------------------------------
def flatten(node, path):
    for k, v in node.items():
        if k.startswith("$"):
            continue
        if isinstance(v, dict) and "$value" in v:
            yield path + [k], v
        elif isinstance(v, dict):
            yield from flatten(v, path + [k])

def css_val(v, type_, group_name):
    if isinstance(v, str):
        m = re.fullmatch(r"\{(.+)\}", v)
        if m:
            parts = m.group(1).split(".")
            assert parts[0] in ("primitive", "semantic"), v
            return "var(--" + "-".join(parts[1:]) + ")"
        return v
    if type_ == "cubicBezier":
        return "cubic-bezier(" + ", ".join(str(x) for x in v) + ")"
    if isinstance(v, (int, float)):
        return str(v)
    if isinstance(v, list):
        return ", ".join(str(x) for x in v)
    if isinstance(v, dict):
        return ", ".join(f"{k}:{x}" for k, x in v.items())
    return str(v)

lines = []
def emit_group(key, tree, title):
    lines.append(f"  /* {title} */")
    for path, tok in flatten(tree, []):
        if tok["$type"] == "camera":
            continue
        name = "--" + key + "-" + "-".join(path)
        cm = f"  /* {tok['$description']} */" if tok.get("$description") else ""
        lines.append(f"  {name}: {css_val(tok['$value'], tok['$type'], 'x')};{cm}")
    lines.append("")

lines.append("/* ==========================================================================")
lines.append("   STRATA design tokens v1  -  generated together with tokens.json (same source).")
lines.append("   Two layers:")
lines.append("     1. PRIMITIVE  raw values            --color-neutral-100, --space-4, --font-size-xs")
lines.append("     2. SEMANTIC   meaning, via var()    --color-surface-panel, --size-control-md")
lines.append("   Naming: --{category}-{concept}-{variant}")
lines.append("   UI code must use SEMANTIC tokens only. Primitives exist to define semantics.")
lines.append("   ========================================================================== */")
lines.append("")
lines.append(":root {")
lines.append("  color-scheme: dark;")
lines.append("")
lines.append("  /* ============================ PRIMITIVE ============================ */")
for key, title in [("color", "color"), ("font", "font"), ("space", "space (index x 4px; 0-5 = 2px)"),
                   ("radius", "radius"), ("border-width", "border width"), ("shadow", "shadow"),
                   ("z", "z-index scale"), ("duration", "motion: duration"), ("easing", "motion: easing")]:
    emit_group(key, P[key], title)
lines.append("  /* ============================ SEMANTIC ============================= */")
for key, title in [("color", "color"), ("type", "typography roles (family / size / weight / line-height / letter-spacing)"),
                   ("space", "space"), ("size", "size (component dimensions)"), ("radius", "radius"),
                   ("border", "border"), ("shadow", "shadow"), ("z-index", "z-index"), ("motion", "motion")]:
    emit_group(key, S[key], title)
lines.append("  /* ============================ VIEWPORT (scene constants) =========== */")
lines.append("  /* Mirrored from tokens.json > viewport. The scene reads tokens.json; these are for CSS overlays. */")
for key, title in [("grid", "grid"), ("frame", "finder frame"), ("selection", "selection"), ("gizmo", "gizmo"), ("depth", "depth")]:
    lines.append(f"  /* {title} */")
    for path, tok in flatten(V[key], []):
        if isinstance(tok["$value"], (list, dict)):
            continue
        name = "--viewport-" + key + "-" + "-".join(path)
        cm = f"  /* {tok['$description']} */" if tok.get("$description") else ""
        lines.append(f"  {name}: {css_val(tok['$value'], tok['$type'], 'viewport')};{cm}")
    lines.append("")
lines.append("  /* camera transition */")
lines.append("  --viewport-camera-transition-duration: 600ms;")
lines.append("  --viewport-camera-transition-easing: cubic-bezier(0.65, 0, 0.35, 1);")
lines.append("")
lines.append("  /* ============================ ARTWORK PALETTES (templates) ========= */")
for key, title in [("a", "template (a) Explode Poster"), ("b", "template (b) Glass Calibration Chart"), ("c", "template (c) Glass Type")]:
    lines.append(f"  /* {title} */")
    for path, tok in flatten(A[key], []):
        lines.append(f"  --color-art-{key}-{'-'.join(path)}: {tok['$value']};")
    lines.append("")
lines.append("}")
lines.append("")
lines.append("/* ---- Base rules (apply once at the app root) ---- */")
lines.append("""html, body {
  margin: 0;
  background: var(--color-surface-app);
  color: var(--color-text-primary);
  font-family: var(--type-body-family);
  font-size: var(--type-body-size);
  line-height: var(--type-body-line-height);
  font-weight: var(--type-body-weight);
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
/* Numerals align in columns everywhere */
.num, [data-num], input[type="text"], input[type="number"] { font-variant-numeric: tabular-nums; }
/* Japanese text: strict line breaking, no auto-trim in fixed UI */
:lang(ja), .jp { line-break: strict; overflow-wrap: anywhere; font-feature-settings: "palt" 0; }
/* Focus ring: keyboard only, never removed */
:focus-visible {
  outline: var(--border-width-focus) solid var(--color-focus-ring);
  outline-offset: var(--border-focus-offset);
}
:focus:not(:focus-visible) { outline: none; }
/* Reduced motion: kill UI transitions; camera interpolation becomes instant */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition-duration: 0ms !important; animation-duration: 0ms !important; }
  :root { --viewport-camera-transition-duration: 0ms; }
}
""")
with open(os.path.join(OUT, "tokens.css"), "w", encoding="utf-8") as f:
    f.write("\n".join(lines))

print("tokens written to", OUT)
