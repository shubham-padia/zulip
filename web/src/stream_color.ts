import type {Colord} from "colord";
import {colord, extend} from "colord";
import lchPlugin from "colord/plugins/lch";
import mixPlugin from "colord/plugins/mix";
import assert from "minimalistic-assert";

import * as settings_data from "./settings_data.ts";
import * as stream_data from "./stream_data.ts";

extend([lchPlugin, mixPlugin]);

export function update_stream_recipient_color($stream_header: JQuery, color?: string): void {
    if ($stream_header.length > 0) {
        const stream_id = Number.parseInt($stream_header.attr("data-stream-id")!, 10);
        if (!stream_id) {
            return;
        }
        const stream_color = color ?? stream_data.get_color(stream_id);
        $stream_header
            .find(".message-header-contents")
            .css("--color-recipient-bar-swatch", get_recipient_bar_swatch_color(stream_color));
    }
}

export function get_corrected_color(hex_color: string): Colord {
    // LCH stands for Lightness, Chroma, and Hue.
    // This function restricts Lightness of a color to be between 20 to 75.
    const color = colord(hex_color).toLch();
    const min_color_l = 20;
    const max_color_l = 75;
    if (color.l < min_color_l) {
        color.l = min_color_l;
    } else if (color.l > max_color_l) {
        color.l = max_color_l;
    }
    return colord(color);
}

export function get_stream_privacy_icon_color(
    hex_color: string,
    return_light_and_dark = false,
): string {
    const corrected_color = get_corrected_color(hex_color);
    const corrected_color_light = corrected_color.darken(0.12).toHex();
    const corrected_color_dark = corrected_color.toHex();

    if (return_light_and_dark) {
        return `${corrected_color_light}, ${corrected_color_dark}`;
    }

    if (settings_data.using_dark_theme()) {
        return corrected_color_dark;
    }

    return corrected_color_light;
}

export function get_recipient_bar_color(color: string): string {
    // Keeps the channel color's hue, but sets a fixed lightness
    // and a soft chroma, so that every recipient bar is a clean
    // pastel (light theme) or deep tint (dark theme) of its
    // channel's color, rather than a gray-mixed shade. Near-gray
    // channel colors stay gray.
    const using_dark_theme = settings_data.using_dark_theme();
    const lch = colord(color).toLch();
    return colord({
        l: using_dark_theme ? 24 : 94,
        c: Math.min(lch.c * 0.35, using_dark_theme ? 18 : 14),
        h: lch.h,
    }).toHex();
}

export function get_recipient_bar_swatch_color(color: string): string {
    // Recipient bars are neutral, and show the channel color only as
    // a small swatch behind the channel icon. Stored channel colors
    // range from pastels to near-blacks, so we keep only the hue, and
    // set a lightness and a chroma that read well on the bar in the
    // current theme. This makes every channel's swatch equally
    // prominent. Near-gray channel colors stay gray.
    const using_dark_theme = settings_data.using_dark_theme();
    const lch = colord(color).toLch();
    const min_chroma = 30;
    const max_chroma = using_dark_theme ? 42 : 50;
    const chroma = lch.c < 8 ? lch.c : Math.min(Math.max(lch.c, min_chroma), max_chroma);
    return colord({
        l: using_dark_theme ? 72 : 52,
        c: chroma,
        h: lch.h,
    }).toHex();
}

export function adjust_stream_privacy_icon_colors(
    stream_id: number | undefined,
    icon_selector: string,
): void {
    if (stream_id !== undefined) {
        const stream = stream_data.get_sub_by_id(stream_id);
        if (!stream) {
            return;
        }
        const privacy_icon_color = stream.color;

        assert(privacy_icon_color);
        const privacy_icon_colors_modified = get_stream_privacy_icon_color(
            privacy_icon_color,
            true,
        );

        // We set a couple of CSS variables on the privacy icon, and let the
        // stylesheets decide when and how to use them. This gives us the
        // ability to present different colors based on the presence or
        // absence of containing classes, etc. as well as handle hover states,
        // which would be otherwise impossible by specifying `color:` directly
        // in the `style` attribute in HTML.
        const original_color_css_variable = `--privacy-icon-color-original: ${privacy_icon_color};`;
        const modified_colors_css_variable = `--privacy-icon-color-modified: light-dark(${privacy_icon_colors_modified});`;

        const stream_privacy_icon = document.querySelector<HTMLElement>(icon_selector);

        assert(stream_privacy_icon);
        stream_privacy_icon.style.cssText = `${original_color_css_variable}${modified_colors_css_variable}`;
    }
}

export const stream_color_palette = [
    ["#a47462", "#c2726a", "#e4523d", "#e7664d", "#ee7e4a", "#f4ae55"],
    ["#76ce90", "#53a063", "#94c849", "#bfd56f", "#fae589", "#f5ce6e"],
    ["#a6dcbf", "#addfe5", "#a6c7e5", "#4f8de4", "#95a5fd", "#b0a5fd"],
    ["#c2c2c2", "#c8bebf", "#c6a8ad", "#e79ab5", "#bd86e5", "#9987e1"],
];
