"use strict";

const assert = require("node:assert/strict");

const {colord, extend} = require("colord");
const lchPlugin = require("colord/plugins/lch");

const {mock_esm, zrequire} = require("./lib/namespace.cjs");
const {run_test} = require("./lib/test.cjs");
const {$} = require("./lib/zjquery.cjs");

extend([lchPlugin.default ?? lchPlugin]);

const settings_data = mock_esm("../src/settings_data");

const stream_color = zrequire("stream_color");

function lch(hex_color) {
    return colord(hex_color).toLch();
}

run_test("get_recipient_bar_swatch_color", ({override}) => {
    // Pale, saturated and dark stored colors all become swatches of
    // the same lightness and a similar chroma, keeping their hue.
    const stored_colors = ["#fae589", "#e4523d", "#4f8de4", "#addfe5", "#2a1a4a"];

    override(settings_data, "using_dark_theme", () => false);
    for (const color of stored_colors) {
        const swatch = lch(stream_color.get_recipient_bar_swatch_color(color));
        assert.ok(Math.abs(swatch.l - 52) <= 2, `${color} light lightness ${swatch.l}`);
        assert.ok(swatch.c >= 25 && swatch.c <= 52, `${color} light chroma ${swatch.c}`);
    }

    override(settings_data, "using_dark_theme", () => true);
    for (const color of stored_colors) {
        const swatch = lch(stream_color.get_recipient_bar_swatch_color(color));
        assert.ok(Math.abs(swatch.l - 72) <= 2, `${color} dark lightness ${swatch.l}`);
        assert.ok(swatch.c >= 25 && swatch.c <= 44, `${color} dark chroma ${swatch.c}`);
    }

    // Gray channel colors stay gray.
    override(settings_data, "using_dark_theme", () => false);
    assert.ok(lch(stream_color.get_recipient_bar_swatch_color("#c2c2c2")).c < 2);
});

run_test("get_recipient_bar_swatch_light_dark_color", ({override}) => {
    // The value holds the swatches for both themes, so it doesn't
    // depend on the current theme.
    override(settings_data, "using_dark_theme", () => false);
    const light_swatch = stream_color.get_recipient_bar_swatch_color("#addfe5");
    override(settings_data, "using_dark_theme", () => true);
    const dark_swatch = stream_color.get_recipient_bar_swatch_color("#addfe5");
    assert.equal(
        stream_color.get_recipient_bar_swatch_light_dark_color("#addfe5"),
        `light-dark(${light_swatch}, ${dark_swatch})`,
    );
});

run_test("update_stream_recipient_color", ({override}) => {
    override(settings_data, "using_dark_theme", () => false);
    const $contents = $.create("message-header-contents");
    const $stream_header = $.create("stream-header");
    $stream_header.attr("data-stream-id", "5");
    $stream_header.set_find_results(".message-header-contents", $contents);

    stream_color.update_stream_recipient_color($stream_header, "#e4523d");
    assert.equal(
        $contents[0].style.getPropertyValue("--color-recipient-bar-swatch"),
        stream_color.get_recipient_bar_swatch_color("#e4523d"),
    );
});
