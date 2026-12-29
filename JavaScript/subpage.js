// Created by Claude

(function () {
    "use strict";

    const form = document.querySelector(".filters form");
    const grid = document.querySelector(".entry-grid");
    const cards = Array.from(document.querySelectorAll(".entry-card"));
    const noResultsMessage = document.querySelector(".no-results");

    function getCheckedValues(name) {
        return Array.from(form.querySelectorAll(`input[name="${name}"]:checked`)).map((input) => input.value);
    }

    const hasPlatformGroup = form?.querySelector('input[name="platform"]') != null;

    function applyFilters() {
        const tiers = getCheckedValues("tier");
        const platforms = getCheckedValues("platform");
        let visibleCount = 0;

        cards.forEach((card) => {

            const tierOk = tiers.includes(card.dataset.tier);

            let platformOk = true;
            if (hasPlatformGroup) {
                const cardPlatforms = (card.dataset.platforms || "").split(/\s+/).filter(Boolean);
                platformOk = cardPlatforms.some((platform) => platforms.includes(platform));
            }

            const show = tierOk && platformOk;
            card.hidden = !show;
            if (show) {
                visibleCount += 1;
            }
        });

        if (noResultsMessage) {
            noResultsMessage.hidden = visibleCount !== 0;
        }
    }

    if (form && cards.length) {
        form.addEventListener("change", applyFilters);

        form.addEventListener("reset", () => setTimeout(applyFilters, 0));
        applyFilters();
    }

    const dialog = document.getElementById("entryDialog");
    const content = document.getElementById("entryDialogContent");

    if (!dialog || !content || !grid) {
        return;
    }

    let openEntryId = null;

    let addedHistoryEntry = false;

    function showEntry(id) {
        const template = document.getElementById("entry-" + id);
        if (!template) {
            return false;
        }

        content.replaceChildren(template.content.cloneNode(true));
        content.scrollTop = 0;

        if (content.querySelector("#entryDialogTitle")) {
            dialog.setAttribute("aria-labelledby", "entryDialogTitle");
        }

        openEntryId = id;
        return true;
    }

    function openEntry(id, push) {
        if (!showEntry(id)) {
            return;
        }
        addedHistoryEntry = push;

        if (!dialog.open) {
            dialog.showModal();
        }

        if (push) {
            history.pushState({ entry: id }, "", "#" + id);
        }
    }

    content.addEventListener("click", (event) => {
        const link = event.target.closest(".chip-list a");
        if (!link || link.pathname !== location.pathname) {
            return;
        }
        event.preventDefault();
        const id = link.hash.slice(1);
        if (showEntry(id)) {
            history.replaceState({ entry: id }, "", "#" + id);
        }
    });

    grid.addEventListener("click", (event) => {
        const button = event.target.closest(".entry-open");
        if (!button) {
            return;
        }
        const card = button.closest(".entry-card");
        if (card && card.dataset.entry) {
            openEntry(card.dataset.entry, true);
        }
    });

    dialog.addEventListener("click", (event) => {
        if (event.target === dialog || event.target.closest("[data-close]")) {
            dialog.close();
        }
    });

    dialog.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            event.preventDefault();
        }
    });
    dialog.addEventListener("cancel", (event) => event.preventDefault());

    dialog.addEventListener("close", () => {
        const id = openEntryId;
        openEntryId = null;

        dialog.removeAttribute("aria-labelledby");
        content.replaceChildren();

        if (id && location.hash === "#" + id) {
            if (addedHistoryEntry) {
                history.back();
            } else {

                history.replaceState(null, "", location.pathname + location.search);
            }
        }
        addedHistoryEntry = false;
    });

    function syncFromHash() {
        const id = location.hash.slice(1);
        if (id && document.getElementById("entry-" + id)) {
            openEntry(id, false);
        } else if (dialog.open) {
            dialog.close();
        }
    }

    window.addEventListener("popstate", syncFromHash);
    syncFromHash();
})();
