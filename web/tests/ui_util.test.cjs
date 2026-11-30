"use strict";

const assert = require("node:assert/strict");

const {set_global, zrequire} = require("./lib/namespace.cjs");
const {run_test} = require("./lib/test.cjs");
const blueslip = require("./lib/zblueslip.cjs");
const {$} = require("./lib/zjquery.cjs");

const ui_util = zrequire("ui_util");

run_test("potentially_collapse_quotes", ({override_rewire}) => {
    const $element = $.create("message-content");

    $element.set_children([
        $.create("normal paragraph 1")[0],
        $.create("blockquote")[0],
        $.create("normal paragraph 2")[0],
        $.create("user said paragraph")[0],
        $.create("message quote")[0],
        $.create("normal paragraph 3")[0],
    ]);
    override_rewire(ui_util, "get_collapsible_status_array", () => [
        false,
        true,
        false,
        true,
        true,
        false,
    ]);
    // When there are both collapsible and non-collapsible elements, for
    // multiple collapsible elements in a row, only the first element
    // should be collapsed, and the rest's text should be removed. Non-
    // collapsible elements should not be touched.
    let collapsed = ui_util.potentially_collapse_quotes($element);
    assert.equal(collapsed, true);
    let expected_texts = ["never-been-set", "[…]", "never-been-set", "[…]", "", "never-been-set"];
    assert.deepEqual(
        [...$element.children()].map((element) => element.textContent),
        expected_texts,
    );

    $element.set_children([
        $.create("normal paragraph 4")[0],
        $.create("normal paragraph 5")[0],
        $.create("normal paragraph 6")[0],
    ]);
    override_rewire(ui_util, "get_collapsible_status_array", () => [false, false, false]);
    // For all non-collapsible elements, none should be collapsed.
    collapsed = ui_util.potentially_collapse_quotes($element);
    assert.equal(collapsed, false);
    expected_texts = ["never-been-set", "never-been-set", "never-been-set"];
    assert.deepEqual(
        [...$element.children()].map((element) => element.textContent),
        expected_texts,
    );

    $element.set_children([
        $.create("blockquote 1")[0],
        $.create("blockquote 2")[0],
        $.create("blockquote 3")[0],
    ]);
    override_rewire(ui_util, "get_collapsible_status_array", () => [true, true, true]);
    // For all collapsible elements, none should be collapsed.
    collapsed = ui_util.potentially_collapse_quotes($element);
    assert.equal(collapsed, false);
    expected_texts = ["never-been-set", "never-been-set", "never-been-set"];
    assert.deepEqual(
        [...$element.children()].map((element) => element.textContent),
        expected_texts,
    );
});

run_test("topic search term parsing", ({override_rewire}) => {
    // get_left_sidebar_search_term() already trims, so each value
    // here stands in for an already-trimmed search input.
    function set_search_term(term) {
        override_rewire(ui_util, "get_left_sidebar_search_term", () => term);
    }

    // Without the "topic:" prefix, there is no topic search.
    set_search_term("foo");
    assert.equal(ui_util.get_left_sidebar_topic_search_term(), undefined);
    assert.equal(ui_util.is_topic_search(), false);

    // The "topic:" prefix yields the rest of the term as the query.
    set_search_term("topic:foo");
    assert.equal(ui_util.get_left_sidebar_topic_search_term(), "foo");
    assert.equal(ui_util.is_topic_search(), true);

    // Whitespace after the prefix is trimmed off the query.
    set_search_term("topic:   important");
    assert.equal(ui_util.get_left_sidebar_topic_search_term(), "important");

    // The prefix match is case-insensitive; the query keeps its case.
    set_search_term("TOPIC:Foo");
    assert.equal(ui_util.get_left_sidebar_topic_search_term(), "Foo");
    assert.equal(ui_util.is_topic_search(), true);

    // The prefix alone, with an empty query, still counts as a topic
    // search (so the sidebar switches to topic-filtering mode).
    set_search_term("topic:");
    assert.equal(ui_util.get_left_sidebar_topic_search_term(), "");
    assert.equal(ui_util.is_topic_search(), true);

    // "topic:" only counts as a prefix, not when it appears mid-term.
    set_search_term("mytopic:foo");
    assert.equal(ui_util.get_left_sidebar_topic_search_term(), undefined);
    assert.equal(ui_util.is_topic_search(), false);
});

run_test("replace_emoji_name_with_emoji_unicode", () => {
    const $emoji = $.create("span").attr("class", "emoji emoji-1f419");
    $emoji.set_matches("img", false);

    const octopus_emoji = "🐙";
    assert.equal(octopus_emoji, ui_util.convert_emoji_element_to_unicode($emoji));

    $emoji.attr("class", "emoji emoji-1f468-200d-1f373");
    const man_cook_emoji = "👨‍🍳";
    assert.equal(man_cook_emoji, ui_util.convert_emoji_element_to_unicode($emoji));

    // An invalid codepoint falls back to the element's text.
    $emoji.attr("class", "emoji emoji-1f468-110000-1f373");
    $emoji.text(":man_cook:");
    blueslip.expect("error", "Invalid unicode codepoint for emoji");
    assert.equal(ui_util.convert_emoji_element_to_unicode($emoji), ":man_cook:");
});

function capture_pop_timeouts() {
    const timeouts = [];
    set_global("setTimeout", (f, delay) => {
        assert.equal(delay, 500);
        timeouts.push(f);
    });
    return {
        // Ends any running pops, and reports whether there were any.
        finish_pops() {
            const had_pops = timeouts.length > 0;
            for (const f of timeouts.splice(0)) {
                f();
            }
            return had_pops;
        },
    };
}

run_test("update_unread_count_in_dom pops live changes", () => {
    const {finish_pops} = capture_pop_timeouts();
    const $row = $.create("sidebar-row");
    const $count = $.create("sidebar-row-count");
    $row.set_find_results(".unread_count", $count);

    // Setting the count on a freshly rendered element is not a
    // live change.
    ui_util.update_unread_count_in_dom($row, 3);
    assert.equal($count.text(), "3");
    assert.ok(!$count.hasClass("unread-count-pop"));
    assert.ok(!finish_pops());

    ui_util.update_unread_count_in_dom($row, 3);
    assert.ok(!finish_pops());

    ui_util.update_unread_count_in_dom($row, 4);
    assert.ok($count.hasClass("unread-count-pop"));
    assert.ok(finish_pops());
    assert.ok(!$count.hasClass("unread-count-pop"));

    // Going to zero hides the count, with nothing to pop.
    ui_util.update_unread_count_in_dom($row, 0);
    assert.ok($count.hasClass("hide"));
    assert.ok(!finish_pops());

    ui_util.update_unread_count_in_dom($row, 1);
    assert.ok(!$count.hasClass("hide"));
    assert.ok(finish_pops());
});

run_test("pop_changed_unread_counts", () => {
    const {finish_pops} = capture_pop_timeouts();
    const $item_b_count = $.create("item-b-count");
    const $items = $.create("list-items");
    $items.eq = (i) => {
        assert.equal(i, 1);
        const $item = $.create("item-b");
        $item.set_find_results(".unread_count", $item_b_count);
        return $item;
    };

    const get_count = (node) => node.count;
    const old_nodes = [
        {key: "a", count: 2},
        {key: "b", count: 1},
        {key: "c", count: 5},
    ];
    const new_nodes = [
        // Unchanged.
        {key: "a", count: 2},
        // Changed.
        {key: "b", count: 3},
        // Read; there's no number left to pop.
        {key: "c", count: 0},
        // New to the list.
        {key: "d", count: 1},
    ];

    // A first render pops nothing.
    ui_util.pop_changed_unread_counts($items, new_nodes, undefined, get_count);
    assert.ok(!finish_pops());

    ui_util.pop_changed_unread_counts($items, new_nodes, old_nodes, get_count);
    assert.ok($item_b_count.hasClass("unread-count-pop"));
    assert.ok(finish_pops());
});
