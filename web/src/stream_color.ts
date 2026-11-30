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

// The swatches offered by the channel color picker. The first three
// rows are 18 hues, 20 degrees apart, all at LCH lightness 60 and
// chroma 37, so that no channel color looks louder than another. The
// last row has muted tones of five of those hues and a neutral gray.
export const stream_color_palette = [
    ["#ce7782", "#c97b6d", "#bf825c", "#af8a51", "#9b914e", "#849853"],
    ["#6c9d60", "#51a073", "#33a289", "#11a2a0", "#06a0b5", "#2e9dc5"],
    ["#5498cf", "#7691d2", "#9489cc", "#ad81bf", "#bf7aad", "#ca7698"],
    ["#a47c77", "#8f8667", "#6e8e76", "#5e8f95", "#7987a5", "#83878b"],
];
