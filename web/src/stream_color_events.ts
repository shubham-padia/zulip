import {$} from "jquery";

import * as compose_recipient from "./compose_recipient.ts";
import * as inbox_util from "./inbox_util.ts";
import * as message_lists from "./message_lists.ts";
import * as message_view_header from "./message_view_header.ts";
import * as overlays from "./overlays.ts";
import * as stream_color from "./stream_color.ts";
import * as stream_data from "./stream_data.ts";
import * as stream_list from "./stream_list.ts";
import type {StreamSubscription} from "./sub_store.ts";

function update_table_message_recipient_stream_color(
    table: JQuery,
    stream_name: string,
    recipient_bar_swatch_color: string,
): void {
    const $stream_labels = table.find(".stream_label");
    for (const label of $stream_labels) {
        const $label = $(label);
        if ($label.text().trim() === stream_name) {
            $label
                .closest(".message_header_stream .message-header-contents")
                .css("--color-recipient-bar-swatch", recipient_bar_swatch_color);
        }
    }
}

function update_stream_privacy_color(id: string, color: string): void {
    $(`.stream-privacy-original-color-${CSS.escape(id)}`).css("color", color);
    // Recent conversations shows channel icons in the same evened-out
    // colors as the recipient bar swatches.
    $(`#recent_view_table .stream-privacy-original-color-${CSS.escape(id)}`).css(
        "color",
        stream_color.get_recipient_bar_swatch_light_dark_color(color),
    );
    // The left sidebar marks the current topic in its channel's color.
    $(`.narrow-filter[data-stream-id='${CSS.escape(id)}']`).css("--color-sidebar-channel", color);
    color = stream_color.get_stream_privacy_icon_color(color);
    $(`a.stream[data-stream-id='${CSS.escape(id)}']`).css("--color-channel-link", color);
}

function update_message_recipient_color(stream_name: string, color: string): void {
    const swatch_color = stream_color.get_recipient_bar_swatch_color(color);
    for (const msg_list of message_lists.all_rendered_message_lists()) {
        update_table_message_recipient_stream_color(msg_list.view.$list, stream_name, swatch_color);
    }

    // Update color for drafts if open.
    if (overlays.drafts_open()) {
        update_table_message_recipient_stream_color(
            $(".drafts-container"),
            stream_name,
            swatch_color,
        );
    }

    if (inbox_util.is_visible()) {
        const stream_id = stream_data.get_stream_id(stream_name);
        $(`#inbox-stream-header-${stream_id}`).css("--color-recipient-bar-swatch", swatch_color);
    }
}

export function update_stream_color(sub: StreamSubscription, color: string): void {
    sub.color = color;
    const stream_id = sub.stream_id.toString();
    // The swatch in the subscription row header.
    $(`.stream-row[data-stream-id='${CSS.escape(stream_id)}'] .icon`).css(
        "background-color",
        color,
    );
    $(
        `#subscription_overlay .subscription_settings[data-stream-id='${CSS.escape(stream_id)}'] .stream-settings-color-preview`,
    ).css("background-color", color);
    $(
        `#subscription_overlay .subscription_settings[data-stream-id='${CSS.escape(
            stream_id,
        )}'] .large-icon`,
    ).css("color", color);

    update_message_recipient_color(sub.name, color);
    update_stream_privacy_color(stream_id, color);
    stream_list.update_channel_icon_color_for_stream(sub.stream_id);
    message_view_header.colorize_message_view_header();
    compose_recipient.adjust_compose_channel_privacy_icon_color();
}
