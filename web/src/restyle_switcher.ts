// A preview-only panel for switching between restyle design options
// live. Each choice adds a class `rs-<key>-<value>` to the root
// element; stylesheets scope each option's rules to that class. The
// choice is saved in localStorage, so it survives reloads.

type Switch = {
    key: string;
    label: string;
    options: [value: string, label: string][];
};

const SWITCHES: Switch[] = [
    {
        key: "bg",
        label: "Background",
        options: [
            ["aurora", "Aurora"],
            ["dawn", "Dawn"],
            ["mist", "Mist"],
            ["flat", "Flat"],
        ],
    },
    {
        key: "header",
        label: "Recipient headers",
        options: [
            ["tint", "Tint"],
            ["gradient", "Gradient"],
            ["neutral", "Neutral"],
        ],
    },
    {
        key: "feed",
        label: "Message feed",
        options: [
            ["cards", "Cards"],
            ["seamless", "Seamless"],
            ["bubbles", "Bubbles"],
            ["current", "Current"],
        ],
    },
    {
        key: "unread",
        label: "Unread marker",
        options: [
            ["dot", "Dot"],
            ["tint", "Row tint"],
            ["bar", "Bar (Zulip)"],
        ],
    },
    {
        key: "sidebar",
        label: "Sidebars",
        options: [
            ["floating", "Floating"],
            ["native", "Native"],
            ["source", "Source list"],
            ["cards", "Cards"],
            ["classic", "Classic"],
        ],
    },
    {
        key: "sections",
        label: "Sidebar sections",
        options: [
            ["chip", "Icon chip"],
            ["card", "Card"],
            ["title", "Title"],
            ["divider", "Divider"],
            ["icon", "Icon"],
        ],
    },
    {
        key: "chevron",
        label: "Section toggle",
        options: [
            ["column", "Icon column"],
            ["disc", "Disc"],
            ["hover", "On hover"],
        ],
    },
    {
        key: "sectiontint",
        label: "Section color",
        options: [
            ["band", "Band"],
            ["tint", "Tint"],
            ["glow", "Glow"],
            ["plain", "Plain"],
        ],
    },
    {
        key: "sidebarfont",
        label: "Sidebar font",
        options: [
            ["inter", "Inter"],
            ["system", "System (SF)"],
            ["geist", "Geist"],
            ["jakarta", "Plus Jakarta"],
        ],
    },
    {
        key: "counts",
        label: "Sidebar counts",
        options: [
            ["quiet", "Quiet"],
            ["accent", "Accent"],
        ],
    },
    {
        key: "topicwrap",
        label: "Long topic names",
        options: [
            ["wrap", "Wrap"],
            ["single", "One line"],
        ],
    },
    {
        key: "topbar",
        label: "Top bar",
        options: [
            ["attached", "Attached"],
            ["centered", "Centered search"],
            ["pill", "Pill title"],
            ["current", "Current"],
        ],
    },
    {
        key: "pills",
        label: "Pills",
        options: [
            ["glass", "Glass"],
            ["soft", "Soft"],
            ["outline", "Outline"],
        ],
    },
];

const STORAGE_KEY = "restyle-switcher";

function load_choices(): Map<string, string> {
    const choices = new Map<string, string>();
    for (const item of SWITCHES) {
        choices.set(item.key, item.options[0]![0]);
    }
    try {
        const saved: unknown = JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY) ?? "{}");
        if (typeof saved === "object" && saved !== null) {
            for (const [key, value] of Object.entries(saved)) {
                const item = SWITCHES.find((s) => s.key === key);
                if (
                    item !== undefined &&
                    typeof value === "string" &&
                    item.options.some(([v]) => v === value)
                ) {
                    choices.set(key, value);
                }
            }
        }
    } catch {
        // Ignore unreadable saved choices; the defaults apply.
    }
    return choices;
}

function apply_choices(choices: Map<string, string>): void {
    const root = document.documentElement;
    for (const item of SWITCHES) {
        for (const [value] of item.options) {
            root.classList.toggle(`rs-${item.key}-${value}`, choices.get(item.key) === value);
        }
    }
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(choices)));
    } catch {
        // Without storage, the choices last until the page reloads.
    }
}

function build_panel(choices: Map<string, string>): void {
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "restyle-switcher-toggle";
    toggle.textContent = "Style options";

    const panel = document.createElement("div");
    panel.className = "restyle-switcher-panel";
    panel.hidden = true;

    for (const item of SWITCHES) {
        const group = document.createElement("div");
        group.className = "restyle-switcher-group";
        const label = document.createElement("div");
        label.className = "restyle-switcher-label";
        label.textContent = item.label;
        const row = document.createElement("div");
        row.className = "restyle-switcher-options";
        for (const [value, text] of item.options) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "restyle-switcher-option";
            button.textContent = text;
            button.classList.toggle("selected", choices.get(item.key) === value);
            button.addEventListener("click", () => {
                choices.set(item.key, value);
                apply_choices(choices);
                for (const sibling of row.querySelectorAll(".restyle-switcher-option")) {
                    sibling.classList.toggle("selected", sibling === button);
                }
            });
            row.append(button);
        }
        group.append(label, row);
        panel.append(group);
    }

    toggle.addEventListener("click", () => {
        panel.hidden = !panel.hidden;
    });

    const container = document.createElement("div");
    container.className = "restyle-switcher";
    container.append(panel, toggle);
    document.body.append(container);
}

const choices = load_choices();

export function initialize(): void {
    if (document.querySelector(".restyle-switcher") !== null) {
        return;
    }
    build_panel(choices);
}

if (typeof document !== "undefined") {
    apply_choices(choices);
}
