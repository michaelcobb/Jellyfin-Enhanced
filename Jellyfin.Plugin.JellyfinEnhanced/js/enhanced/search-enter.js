// /js/enhanced/search-enter.js
// Makes the native Search page (#/search) wait for Enter instead of
// searching on every keystroke.
//
// Jellyfin's own search view wires a plain `addEventListener('input', ...)`
// on its text field to re-run the search live, as-you-type. Rather than
// hunting down that field by class name (which varies across Jellyfin
// versions/skins, and the "stable" vs "experimental" layouts), this takes
// advantage of the route being hash-based (`#/search?query=...`) and
// intercepts at the document level in the CAPTURE phase, which always runs
// before a listener bound directly on the field (target-phase listeners run
// after every ancestor's capture-phase listener has had a turn):
//
//   - Real (user-typed) `input` events on a text/search field, while on the
//     search route, are stopped before Jellyfin's own listener ever sees
//     them -- so typing updates the box but nothing searches yet.
//   - On Enter, we dispatch a synthetic `input` event ourselves. Synthetic
//     events have `isTrusted === false`, and our filter only ever stops
//     *trusted* events, so this one sails through capture and reaches
//     Jellyfin's listener exactly as if the user had kept typing -- just
//     once, now.
//
// No selector guessing, no MutationObserver, no per-navigation setup: both
// listeners are permanent and just check `location.hash` on every event.
(function (JE) {
    'use strict';

    const SEARCH_ROUTE_RE = /#\/search(\.html)?(\?|$)/i;

    function isOnSearchPage() {
        return SEARCH_ROUTE_RE.test(window.location.hash);
    }

    function isTextField(target) {
        return target instanceof HTMLInputElement &&
            (target.type === 'text' || target.type === 'search' || target.type === '');
    }

    // Capture phase, document level: runs before any listener bound directly
    // on the field (bubble OR capture -- target-phase listeners on the field
    // itself always fire after ancestor capture listeners have run).
    document.addEventListener('input', function (event) {
        if (!event.isTrusted) return; // never block our own synthetic dispatch below
        if (!isOnSearchPage()) return;
        if (!isTextField(event.target)) return;
        event.stopImmediatePropagation();
    }, true);

    document.addEventListener('keydown', function (event) {
        if (event.key !== 'Enter') return;
        if (!isOnSearchPage()) return;
        if (!isTextField(event.target)) return;

        // Enter in a bare text field can submit a wrapping <form> (full page
        // reload) on some skins -- make sure it never does.
        event.preventDefault();

        // This is what actually fires the search now: a synthetic `input`
        // event, which our own filter above lets straight through.
        event.target.dispatchEvent(new Event('input', { bubbles: true }));
    }, true);

    console.log('🪼 Jellyfin Enhanced: Search: native search page now waits for Enter.');
})(window.JellyfinEnhanced);
