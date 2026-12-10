"""Reusable, publication-grade chart/graph generation tool for the MCP server."""

from typing import Any, Dict, List, Literal, Optional
import uuid

from .document_tools import get_output_dir

ChartType = Literal["bar", "horizontal_bar", "line", "area", "scatter", "pie"]
PaletteName = Literal["indigo", "emerald", "warm", "categorical"]
ThemeName = Literal["light", "dark"]

PALETTES: Dict[str, List[str]] = {
    "indigo": ["#4F46E5", "#0EA5E9", "#10B981", "#F59E0B", "#EC4899", "#8B5CF6"],
    "emerald": ["#059669", "#14B8A6", "#0284C7", "#84CC16", "#F59E0B", "#6366F1"],
    "warm": ["#E11D48", "#F97316", "#F59E0B", "#8B5CF6", "#EC4899", "#06B6D4"],
    "categorical": ["#0072B2", "#E69F00", "#009E73", "#CC79A7", "#56B4E9", "#D55E00"],
}

THEMES: Dict[str, Dict[str, str]] = {
    "light": {
        "fig_bg": "#FFFFFF",
        "ax_bg": "#F8FAFC",
        "text": "#0F172A",
        "muted": "#475569",
        "spine": "#CBD5E1",
        "grid": "#94A3B8",
    },
    "dark": {
        "fig_bg": "#0F172A",
        "ax_bg": "#1E293B",
        "text": "#F8FAFC",
        "muted": "#94A3B8",
        "spine": "#334155",
        "grid": "#475569",
    },
}


def _validate_inputs(
    chart_type: ChartType,
    labels: List[str],
    series: Dict[str, List[float]],
) -> None:
    if not labels:
        raise ValueError("'labels' must contain at least one category or x-axis value.")
    if not series:
        raise ValueError("'series' must contain at least one named data series.")
    for name, values in series.items():
        if len(values) != len(labels):
            raise ValueError(
                f"Series '{name}' has {len(values)} values, expected {len(labels)} to match 'labels'."
            )
    if chart_type == "pie" and len(series) > 1:
        raise ValueError("Pie charts support a single data series only.")


def _apply_axis_style(ax: Any, theme_tokens: Dict[str, str], chart_type: ChartType, show_grid: bool) -> None:
    ax.set_facecolor(theme_tokens["ax_bg"])
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.spines["left"].set_color(theme_tokens["spine"])
    ax.spines["bottom"].set_color(theme_tokens["spine"])
    ax.tick_params(colors=theme_tokens["muted"], labelsize=9)

    if show_grid and chart_type != "pie":
        grid_axis = "x" if chart_type == "horizontal_bar" else ("both" if chart_type == "scatter" else "y")
        ax.grid(axis=grid_axis, linestyle="--", linewidth=0.7, alpha=0.28, color=theme_tokens["grid"])
        ax.set_axisbelow(True)


def generate_chart(
    title: str,
    chart_type: ChartType,
    labels: List[str],
    series: Dict[str, List[float]],
    x_label: str = "",
    y_label: str = "",
    subtitle: str = "",
    palette: PaletteName = "indigo",
    theme: ThemeName = "light",
    show_values: bool = True,
    show_grid: bool = True,
    dpi: int = 200,
) -> Dict[str, Any]:
    """
    Generate a styled PNG chart following Query Vault graph style rules.
    """
    _validate_inputs(chart_type, labels, series)

    import matplotlib

    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    import numpy as np

    colors = PALETTES.get(palette, PALETTES["indigo"])
    t = THEMES.get(theme, THEMES["light"])
    clamped_dpi = max(100, min(dpi, 300))

    fig, ax = plt.subplots(figsize=(10, 6), dpi=clamped_dpi)
    fig.patch.set_facecolor(t["fig_bg"])
    _apply_axis_style(ax, t, chart_type, show_grid)

    series_items = list(series.items())
    num_series = len(series_items)
    x = np.arange(len(labels))

    if chart_type == "bar":
        width = min(0.75 / num_series, 0.55)
        offset_start = -(num_series - 1) * width / 2
        for idx, (name, vals) in enumerate(series_items):
            bars = ax.bar(
                x + offset_start + idx * width,
                vals,
                width=width * 0.92,
                label=name,
                color=colors[idx % len(colors)],
                edgecolor="none",
                zorder=3,
            )
            if show_values and len(labels) <= 15:
                for bar in bars:
                    h = bar.get_height()
                    ax.annotate(
                        f"{h:g}",
                        xy=(bar.get_x() + bar.get_width() / 2, h),
                        xytext=(0, 4),
                        textcoords="offset points",
                        ha="center",
                        va="bottom",
                        fontsize=8,
                        color=t["text"],
                        fontweight="medium",
                    )
        ax.set_xticks(x)
        ax.set_xticklabels(labels)

    elif chart_type == "horizontal_bar":
        height = min(0.75 / num_series, 0.55)
        offset_start = -(num_series - 1) * height / 2
        for idx, (name, vals) in enumerate(series_items):
            bars = ax.barh(
                x + offset_start + idx * height,
                vals,
                height=height * 0.92,
                label=name,
                color=colors[idx % len(colors)],
                zorder=3,
            )
            if show_values and len(labels) <= 15:
                for bar in bars:
                    w = bar.get_width()
                    ax.annotate(
                        f"{w:g}",
                        xy=(w, bar.get_y() + bar.get_height() / 2),
                        xytext=(5, 0),
                        textcoords="offset points",
                        ha="left",
                        va="center",
                        fontsize=8,
                        color=t["text"],
                    )
        ax.set_yticks(x)
        ax.set_yticklabels(labels)
        ax.invert_yaxis()

    elif chart_type in ("line", "area"):
        for idx, (name, vals) in enumerate(series_items):
            c = colors[idx % len(colors)]
            ax.plot(
                x,
                vals,
                marker="o",
                linewidth=2.3,
                markersize=5.5,
                label=name,
                color=c,
                zorder=4,
            )
            if chart_type == "area":
                ax.fill_between(x, vals, alpha=0.18, color=c, zorder=2)
            if show_values and num_series == 1 and len(labels) <= 12:
                for xi, yi in zip(x, vals):
                    ax.annotate(
                        f"{yi:g}",
                        xy=(xi, yi),
                        xytext=(0, 7),
                        textcoords="offset points",
                        ha="center",
                        fontsize=8,
                        color=t["text"],
                    )
        ax.set_xticks(x)
        ax.set_xticklabels(labels)

    elif chart_type == "scatter":
        try:
            x_vals = [float(lbl) for lbl in labels]
        except ValueError:
            x_vals = list(range(len(labels)))
        for idx, (name, vals) in enumerate(series_items):
            ax.scatter(
                x_vals,
                vals,
                s=65,
                alpha=0.85,
                label=name,
                color=colors[idx % len(colors)],
                edgecolors=t["fig_bg"],
                linewidth=0.8,
                zorder=4,
            )

    elif chart_type == "pie":
        _, vals = series_items[0]
        # Rule: cap pie slices at 6 by grouping smaller tail slices into "Other"
        paired = sorted(zip(labels, vals), key=lambda item: item[1], reverse=True)
        if len(paired) > 6:
            top = paired[:5]
            other_sum = sum(v for _, v in paired[5:])
            paired = top + [("Other", other_sum)]
        pie_labels = [p[0] for p in paired]
        pie_vals = [p[1] for p in paired]
        pie_colors = [colors[i % len(colors)] for i in range(len(pie_vals))]

        wedges, texts, autotexts = ax.pie(
            pie_vals,
            labels=pie_labels,
            autopct="%1.1f%%" if show_values else None,
            startangle=140,
            colors=pie_colors,
            wedgeprops={"edgecolor": t["fig_bg"], "linewidth": 1.5},
            textprops={"color": t["text"], "fontsize": 9},
        )
        for autotext in autotexts:
            autotext.set_color("#FFFFFF")
            autotext.set_fontweight("bold")
            autotext.set_fontsize(8)
        ax.axis("equal")

    # Rotate dense or long x-axis labels
    if chart_type in ("bar", "line", "area"):
        max_lbl_len = max((len(str(l)) for l in labels), default=0)
        if len(labels) > 6 or max_lbl_len > 10:
            plt.setp(ax.get_xticklabels(), rotation=30, ha="right")

    # Titles & axis labels
    if subtitle:
        fig.suptitle(title, fontsize=14, fontweight="bold", color=t["text"], y=0.97)
        ax.set_title(subtitle, fontsize=10, color=t["muted"], pad=12)
    else:
        ax.set_title(title, fontsize=14, fontweight="bold", color=t["text"], pad=14)

    if x_label and chart_type != "pie":
        ax.set_xlabel(x_label, fontsize=10, fontweight="medium", color=t["muted"], labelpad=8)
    if y_label and chart_type != "pie":
        ax.set_ylabel(y_label, fontsize=10, fontweight="medium", color=t["muted"], labelpad=8)

    if num_series > 1 and chart_type != "pie":
        legend = ax.legend(frameon=True, facecolor=t["fig_bg"], edgecolor=t["spine"], fontsize=9)
        for text in legend.get_texts():
            text.set_color(t["text"])

    plt.tight_layout(rect=[0, 0, 1, 0.94] if subtitle else None)

    output_dir = get_output_dir()
    filename = f"chart_{uuid.uuid4().hex[:10]}.png"
    filepath = output_dir / filename
    fig.savefig(str(filepath), dpi=clamped_dpi, facecolor=t["fig_bg"])
    plt.close(fig)

    return {
        "filename": filename,
        "filepath": str(filepath),
        "download_url": f"/static/generated/{filename}",
        "type": "chart",
        "chart_type": chart_type,
        "theme": theme,
        "palette": palette,
    }
