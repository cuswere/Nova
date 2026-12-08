/* What can be pressed, by role rather than by name: every control on the site is
   already a link, a button, or a listbox option, so nothing here needs updating
   when markup is added. Marking an element that has no .is-pressing styling is
   harmless — the class lands and no rule claims it. */
const PRESSABLE = 'a[href], button, [role="option"]';

export function initSharedPage() {
    setupFocusSource();
    setupNavigationState();
    setupExitConfirm();
}

/* Focus outlines are for finding your place with the keyboard. Marks the page
   while a pointer was the last input used (html[data-pointer]) so styles.css
   suppresses click/tap focus rings, and clears only on Tab. */
function setupFocusSource() {
    const root = document.documentElement;
    window.addEventListener('pointerdown', () => root.setAttribute('data-pointer', ''), true);
    window.addEventListener('keydown', (event) => {
        if (event.key === 'Tab') root.removeAttribute('data-pointer');
    }, true);
}
/* Confirms before handing the reader off to another site. Driven by the
   data-confirm-exit attribute rather than a URL, so the dialog is reusable and
   the destination stays declared in the markup — the article page marks up its
   links the same way. Falls through to a plain link wherever <dialog> is
   unsupported, or on a page that carries no dialog. */
function setupExitConfirm() {
    const dialog = document.querySelector('.exit-dialog');
    if (!dialog || typeof dialog.showModal !== 'function') return;

    const host = dialog.querySelector('.exit-dialog-host');
    let destination = null;
    let grab = null;

    const EDGE = 8;

    /* Every position here comes from a pointer, so it is in viewport coordinates —
       but style.left is resolved against the dialog's containing block, and the
       root's reserved scrollbar gutter (scrollbar-gutter: stable both-edges) sets
       the two apart by the gutter's width. Measured once per open rather than
       assumed, since it is zero wherever scrollbars are overlays. */
    let origin = { x: 0, y: 0 };
    const measureOrigin = () => {
        dialog.style.left = '0px';
        dialog.style.top = '0px';
        const box = dialog.getBoundingClientRect();
        origin = { x: box.left, y: box.top };
    };

    // Clamped on both axes so neither the opening position nor a drag can leave
    // the dialog partly off-screen.
    const moveTo = (left, top) => {
        const box = dialog.getBoundingClientRect();
        const x = Math.max(EDGE, Math.min(left, window.innerWidth - box.width - EDGE));
        const y = Math.max(EDGE, Math.min(top, window.innerHeight - box.height - EDGE));
        dialog.style.left = `${x - origin.x}px`;
        dialog.style.top = `${y - origin.y}px`;
    };

    const grip = dialog.querySelector('.exit-dialog-grip');
    grip.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;
        const box = dialog.getBoundingClientRect();
        grab = { x: event.clientX - box.left, y: event.clientY - box.top };
        grip.setPointerCapture(event.pointerId);
        // Stops the press selecting the message text underneath.
        event.preventDefault();
    });
    grip.addEventListener('pointermove', (event) => {
        if (grab) moveTo(event.clientX - grab.x, event.clientY - grab.y);
    });
    // Pointer capture routes both here even when released outside the grip.
    grip.addEventListener('pointerup', () => { grab = null; });
    grip.addEventListener('pointercancel', () => { grab = null; });

    document.addEventListener('click', (event) => {
        const link = event.target.closest?.('a[data-confirm-exit]');
        if (!link || event.defaultPrevented || event.button !== 0) return;
        // A modified click already says how the reader wants it opened, and
        // can't take them anywhere by surprise. Only the plain one needs asking.
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

        event.preventDefault();
        destination = link.href;
        host.textContent = new URL(link.href).hostname;

        // Shown first because it cannot be measured while closed; the placement
        // lands in the same task, so no centred frame is ever painted.
        dialog.showModal();
        measureOrigin();
        /* Opens off the pointer, the way a context menu does — on a long link,
           or one wrapping onto two lines, the far corner of its box can be a long
           way from where the reader actually clicked. A keyboard activation has no
           pointer to read: it reports detail 0 and 0,0 coordinates, which would
           park the dialog in the top-left corner, so those keep using the link. */
        if (event.detail > 0) {
            moveTo(event.clientX + EDGE, event.clientY + EDGE);
        } else {
            const anchor = link.getBoundingClientRect();
            moveTo(anchor.left, anchor.bottom + EDGE);
        }
        // Park focus on the dialog itself rather than letting it land on a
        // button, which would open wearing a focus ring nobody asked for. Set
        // explicitly because engines differ on where showModal puts it. Tab still
        // reaches both buttons, and Escape still cancels.
        dialog.focus();
    });

    // Opened from the button's own click rather than the dialog's close event,
    // so the popup blocker sees an unambiguous user gesture. The form's
    // method="dialog" closes it either way; Escape and No open nothing.
    dialog.querySelector('[value="yes"]').addEventListener('click', () => {
        if (destination) window.open(destination, '_blank', 'noopener');
    });
    dialog.addEventListener('close', () => { destination = null; });
}

// How long a finger must rest before a press is treated as deliberate, and how
// far it may stray in the meantime. Roughly what native touch highlighting uses.
const PRESS_DELAY_MS = 110;
const PRESS_SLOP_PX = 10;
// The two halves arrive together and leave separately. .is-pressing is the
// depressed look, which tracks the finger and should let go with it, held only
// long enough that a fast tap still registers. .is-touched is the hover look,
// which outlives the finger the way a cursor lingers after a mouse click.
const PRESS_HOLD_MS = 120;
const TOUCH_LINGER_MS = 500;

function setupNavigationState() {
    let touched = null;
    let engagedAt = 0;
    let pending = null;
    let pressTimer = null;
    let pressReleaseTimer = null;
    let touchReleaseTimer = null;

    const releasePress = () => {
        window.clearTimeout(pressReleaseTimer);
        touched?.classList.remove('is-pressing');
    };

    const release = () => {
        window.clearTimeout(touchReleaseTimer);
        releasePress();
        touched?.classList.remove('is-touched');
        touched = null;
    };

    const abandon = () => {
        window.clearTimeout(pressTimer);
        pending = null;
    };

    const engage = () => {
        if (!pending) return;
        window.clearTimeout(pressTimer);
        touched = pending.link;
        pending = null;
        engagedAt = Date.now();
        touched.classList.add('is-pressing', 'is-touched');
    };

    /* Touch browsers withhold :active on a tap, so a link gets no press feedback
       at all until the click handler below marks it — by which point the finger
       is already up and the page is unloading, leaving the tap looking inert.
       .is-pressing stands in from pointerdown instead. Mouse pointers are skipped
       because :active already covers them, and does it better: it lifts when the
       cursor drags off the link, which pointer events here would not.

       Nothing lights up on contact, though. A scroll begins with a finger landing
       on whatever happens to be under it — usually a title — and highlighting
       every one of those on the way past is just noise. So the press is held back
       until the finger has stayed put for a moment, and any real movement or a
       lift abandons it. pointercancel is not enough on its own: it arrives only
       once the browser has committed to scrolling, several frames after the
       finger started moving, which is long enough to flash. */
    document.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'mouse' || event.button !== 0) return;
        release();
        abandon();
        const link = event.target.closest(PRESSABLE);
        if (!link) return;
        pending = { link, x: event.clientX, y: event.clientY };
        pressTimer = window.setTimeout(engage, PRESS_DELAY_MS);
    });
    document.addEventListener('pointermove', (event) => {
        if (!pending) return;
        if (Math.hypot(event.clientX - pending.x, event.clientY - pending.y) > PRESS_SLOP_PX) abandon();
    });
    document.addEventListener('pointercancel', () => { abandon(); release(); });
    document.addEventListener('pointerup', () => {
        // A tap quicker than the delay still deserves its flash, so promote the
        // pending press now rather than dropping it.
        engage();
        if (!touched) return;
        // The depressed look follows the finger up, minus whatever of its minimum
        // it has already served, so a fast tap still shows something.
        pressReleaseTimer = window.setTimeout(releasePress, Math.max(0, PRESS_HOLD_MS - (Date.now() - engagedAt)));
        // And a tap that never produces a click (lifted off the target) still has to clear.
        touchReleaseTimer = window.setTimeout(release, TOUCH_LINGER_MS);
    });

    document.addEventListener('click', (event) => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

        const link = event.target.closest('a[href]');
        if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;

        const destination = new URL(link.href, window.location.href);
        const sameDocument = destination.origin === window.location.origin
            && destination.pathname === window.location.pathname
            && destination.search === window.location.search;
        if (destination.origin !== window.location.origin || sameDocument) return;

        // Adding the held state before dropping the press keeps the two looking
        // like one continuous press across the handoff, with no frame in between
        // where the link snaps back to rest.
        link.classList.add('is-navigating');
        release();
        window.setTimeout(() => link.classList.remove('is-navigating'), 1000);
    });
}
