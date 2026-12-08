// Lab prototype, not used by the site: redraws a page's text, header aside, in a grid
// alphabet of 2px SVG strokes on whole pixels. See _lab/specimen.html.

/* Each glyph: [width in units, polylines]. Polylines are separated by ';', points by
   spaces, as x,y in units with y up negative: baseline 0, x-height -4, cap and
   ascender -6, descender 2. A single point is a dot. Parallel strokes stay at least
   two units apart, so at 2px a unit they never touch. */
const GLYPHS = {
    A: [4, '0,0 0,-5 1,-6 3,-6 4,-5 4,0; 0,-3 4,-3'],
    B: [4, '0,0 0,-6 3,-6 4,-5 4,-4 3,-3 0,-3; 3,-3 4,-2 4,-1 3,0 0,0'],
    C: [4, '4,-6 1,-6 0,-5 0,-1 1,0 4,0'],
    D: [4, '0,0 0,-6 3,-6 4,-5 4,-1 3,0 0,0'],
    E: [4, '4,-6 0,-6 0,0 4,0; 0,-3 3,-3'],
    F: [4, '4,-6 0,-6 0,0; 0,-3 3,-3'],
    G: [4, '4,-6 1,-6 0,-5 0,-1 1,0 4,0 4,-3 2,-3'],
    H: [4, '0,-6 0,0; 4,-6 4,0; 0,-3 4,-3'],
    I: [0, '0,-6 0,0'],
    J: [4, '4,-6 4,-1 3,0 1,0 0,-1'],
    K: [4, '0,-6 0,0; 4,-6 4,-5 2,-3 0,-3; 2,-3 4,-1 4,0'],
    L: [4, '0,-6 0,0 4,0'],
    M: [6, '0,0 0,-6 3,-3 6,-6 6,0'],
    N: [4, '0,0 0,-6 4,0 4,-6'],
    O: [4, '1,-6 3,-6 4,-5 4,-1 3,0 1,0 0,-1 0,-5 1,-6'],
    P: [4, '0,0 0,-6 3,-6 4,-5 4,-4 3,-3 0,-3'],
    Q: [4, '1,-6 3,-6 4,-5 4,-1 3,0 1,0 0,-1 0,-5 1,-6; 2,-2 4,0 4,1'],
    R: [4, '0,0 0,-6 3,-6 4,-5 4,-4 3,-3 0,-3; 3,-3 4,-2 4,0'],
    S: [4, '4,-6 1,-6 0,-5 0,-4 1,-3 3,-3 4,-2 4,-1 3,0 0,0'],
    T: [4, '0,-6 4,-6; 2,-6 2,0'],
    U: [4, '0,-6 0,-1 1,0 3,0 4,-1 4,-6'],
    V: [4, '0,-6 0,-2 2,0 4,-2 4,-6'],
    W: [6, '0,-6 0,0 3,-3 6,0 6,-6'],
    X: [4, '0,-6 0,-5 4,-1 4,0; 4,-6 4,-5 0,-1 0,0'],
    Y: [4, '0,-6 0,-4 2,-2 4,-4 4,-6; 2,-2 2,0'],
    Z: [4, '0,-6 4,-6 4,-5 0,-1 0,0 4,0'],

    a: [3, '3,0 3,-4 1,-4 0,-3 0,-1 1,0 3,0'],
    b: [3, '0,-6 0,0 2,0 3,-1 3,-3 2,-4 0,-4'],
    c: [3, '3,-4 1,-4 0,-3 0,-1 1,0 3,0'],
    d: [3, '3,-6 3,0 1,0 0,-1 0,-3 1,-4 3,-4'],
    e: [3, '0,-2 3,-2 3,-3 2,-4 1,-4 0,-3 0,-1 1,0 3,0'],
    f: [2, '1,0 1,-5 2,-6; 0,-4 2,-4'],
    g: [3, '3,-4 3,1 2,2 0,2; 3,-4 1,-4 0,-3 0,-1 1,0 3,0'],
    h: [3, '0,-6 0,0; 0,-4 2,-4 3,-3 3,0'],
    i: [0, '0,-4 0,0; 0,-6'],
    j: [1, '1,-4 1,1 0,2; 1,-6'],
    k: [2, '0,-6 0,0; 2,-4 2,-3 1,-2 0,-2; 1,-2 2,-1 2,0'],
    l: [0, '0,-6 0,0'],
    m: [4, '0,0 0,-4 3,-4 4,-3 4,0; 2,-4 2,0'],
    n: [3, '0,0 0,-4 2,-4 3,-3 3,0'],
    o: [3, '1,-4 2,-4 3,-3 3,-1 2,0 1,0 0,-1 0,-3 1,-4'],
    p: [3, '0,2 0,-4 2,-4 3,-3 3,-1 2,0 0,0'],
    q: [3, '3,2 3,-4 1,-4 0,-3 0,-1 1,0 3,0'],
    r: [2, '0,0 0,-4; 0,-3 1,-4 2,-4'],
    s: [3, '3,-4 1,-4 0,-3 1,-2 2,-2 3,-1 2,0 0,0'],
    t: [2, '1,-6 1,-1 2,0; 0,-4 2,-4'],
    u: [3, '0,-4 0,-1 1,0 3,0 3,-4'],
    v: [4, '0,-4 0,-2 2,0 4,-2 4,-4'],
    w: [4, '0,-4 0,-1 1,0 4,0 4,-4; 2,0 2,-4'],
    x: [2, '0,-4 0,-3 2,-1 2,0; 2,-4 2,-3 0,-1 0,0'],
    y: [3, '0,-4 0,-1 1,0 3,0; 3,-4 3,1 2,2 0,2'],
    z: [3, '0,-4 3,-4 0,0 3,0'],

    0: [4, '1,-6 3,-6 4,-5 4,-1 3,0 1,0 0,-1 0,-5 1,-6'],
    1: [1, '0,-5 1,-6 1,0'],
    2: [4, '0,-5 1,-6 3,-6 4,-5 4,-4 0,0 4,0'],
    3: [4, '0,-6 3,-6 4,-5 4,-4 3,-3 1,-3; 3,-3 4,-2 4,-1 3,0 0,0'],
    4: [4, '3,0 3,-6; 0,-6 0,-2 4,-2'],
    5: [4, '4,-6 0,-6 0,-3 3,-3 4,-2 4,-1 3,0 0,0'],
    6: [4, '4,-6 1,-6 0,-5 0,-1 1,0 3,0 4,-1 4,-2 3,-3 0,-3'],
    7: [4, '0,-6 4,-6 4,-5 1,-2 1,0'],
    8: [4, '1,-3 0,-4 0,-5 1,-6 3,-6 4,-5 4,-4 3,-3 1,-3 0,-2 0,-1 1,0 3,0 4,-1 4,-2 3,-3'],
    9: [4, '0,0 3,0 4,-1 4,-5 3,-6 1,-6 0,-5 0,-4 1,-3 4,-3'],

    ' ': [2, ''],
    '.': [0, '0,0'],
    ',': [0, '0,0 0,1'],
    ':': [0, '0,-4; 0,0'],
    ';': [0, '0,-4; 0,0 0,1'],
    '!': [0, '0,-6 0,-2; 0,0'],
    '?': [4, '0,-5 1,-6 3,-6 4,-5 4,-4 2,-3 2,-2; 2,0'],
    "'": [0, '0,-6 0,-5'],
    '"': [2, '0,-6 0,-5; 2,-6 2,-5'],
    '-': [2, '0,-3 2,-3'],
    '–': [4, '0,-3 4,-3'],
    '—': [6, '0,-3 6,-3'],
    '−': [4, '0,-3 4,-3'],
    '+': [4, '0,-3 4,-3; 2,-5 2,-1'],
    '/': [3, '0,0 3,-6'],
    '(': [1, '1,-7 0,-6 0,0 1,1'],
    ')': [1, '0,-7 1,-6 1,0 0,1'],
    '&': [4, '4,0 1,-3 1,-5 2,-6 3,-5 3,-4 0,-2 0,-1 1,0 2,0 4,-2'],
    '…': [4, '0,0; 2,0; 4,0'],
    'λ': [4, '1,-6 4,0; 0,0 2,-4'],
    'ʷ': [4, '0,-6 0,-4 4,-4 4,-6; 2,-4 2,-6'],
    'ƛ': [4, '1,-6 4,0; 0,0 2,-4; 0,-4 3,-5'],
};
const ALIASES = { '’': "'", '‘': "'", '“': '"', '”': '"' };
// Glyphs with strokes below the baseline; underlines break around them, as skip-ink does.
const DESCENDERS = new Set([...'Qgjpqy,;()']);
// Anything without a glyph is drawn as a box, so gaps in the alphabet are visible.
const MISSING = [3, '0,-6 3,-6 3,0 0,0 0,-6'];

export const has = (char) => (ALIASES[char] ?? char) in GLYPHS;

const parsed = new Map();
function glyph(char) {
    const key = ALIASES[char] ?? char;
    if (!parsed.has(key)) {
        const [width, source] = GLYPHS[key] ?? MISSING;
        const lines = source.split(';').map((line) => line.trim()).filter(Boolean)
            .map((line) => line.split(/\s+/).map((point) => point.split(',').map(Number)));
        parsed.set(key, { width, lines, descends: DESCENDERS.has(key) });
    }
    return parsed.get(key);
}


const SVG = 'http://www.w3.org/2000/svg';
const STROKE = 2;
// Room for half the stroke plus its square end, above the ascender and below the descender.
const PAD = STROKE;

function metrics(style) {
    const size = parseFloat(style.fontSize);
    const unit = Math.max(1, Math.round(size / 8));
    // The site tracks every letter by 1px plus any designed --track; only the designed part adds here.
    const tracking = Math.max(0, Math.round(parseFloat(style.letterSpacing) || 0) - 1);
    return {
        unit,
        // Centerline to centerline across a letter gap.
        gap: 2 * unit + tracking,
        baseline: PAD + 6 * unit,
        height: PAD + 8 * unit + PAD,
    };
}

/* Turns one polyline (in px) into path data that keeps every edge on the same rows:
   - corners sharper than 90° are split, since a mitred join there spikes past the
     cap height and a bevelled one falls short of it;
   - all ends are butt, but a horizontal or vertical end is pushed out by half the
     stroke, so it ends square and flush; a diagonal end then tucks inside that square;
   - where two diagonals meet in a point, the point moves in so its tip lands where a
     flat stroke's edge would, rather than overshooting by 0.4px. */
const isAxis = (a, b) => a[0] === b[0] || a[1] === b[1];
function strokePath(points) {
    const half = STROKE / 2;
    if (points.length === 1) {
        const [x, y] = points[0];
        return `M${x - half},${y}H${x + half}`;
    }
    const closed = points.length > 2 && points[0][0] === points[points.length - 1][0] && points[0][1] === points[points.length - 1][1];
    const angle = (prev, at, next) => {
        const a = [prev[0] - at[0], prev[1] - at[1]], b = [next[0] - at[0], next[1] - at[1]];
        return Math.acos((a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b)));
    };
    const runs = [[points[0]]];
    for (let i = 1; i < points.length; i++) {
        runs[runs.length - 1].push(points[i]);
        if (i < points.length - 1 && angle(points[i - 1], points[i], points[i + 1]) < Math.PI / 2 - 1e-6) runs.push([points[i]]);
    }
    return runs.map((run) => {
        const pts = run.map((p) => [...p]);
        for (let i = 1; i < run.length - 1; i++) {
            if (isAxis(run[i - 1], run[i]) || isAxis(run[i], run[i + 1])) continue;
            const theta = angle(run[i - 1], run[i], run[i + 1]);
            const a = [run[i - 1][0] - run[i][0], run[i - 1][1] - run[i][1]], b = [run[i + 1][0] - run[i][0], run[i + 1][1] - run[i][1]];
            const la = Math.hypot(...a), lb = Math.hypot(...b);
            const bis = [a[0] / la + b[0] / lb, a[1] / la + b[1] / lb], lbis = Math.hypot(...bis);
            const shift = half / Math.sin(theta / 2) - half;
            pts[i] = [run[i][0] + (bis[0] / lbis) * shift, run[i][1] + (bis[1] / lbis) * shift];
        }
        const wholeShape = closed && runs.length === 1;
        if (!wholeShape) {
            for (const [end, inner] of [[0, 1], [pts.length - 1, pts.length - 2]]) {
                if (!isAxis(run[end], run[inner])) continue;
                const dx = Math.sign(run[end][0] - run[inner][0]), dy = Math.sign(run[end][1] - run[inner][1]);
                pts[end] = [pts[end][0] + dx * half, pts[end][1] + dy * half];
            }
        }
        const d = pts.map(([px, py], i) => `${i ? 'L' : 'M'}${+px.toFixed(3)},${+py.toFixed(3)}`).join('');
        return wholeShape ? d.replace(/L[^ML]*$/, 'Z') : d;
    }).join('');
}

/* One word, or one piece of a long word, as an inline SVG. `trailing` is the advance
   after its last letter: a space, or the letter gap where a long word was split. Every
   word carries its underline, which CSS shows only while the text is underlined. */
function wordSvg(text, m, trailing) {
    const chars = [...text.normalize('NFD').replace(/\p{M}/gu, '')];
    const path = [];
    const skips = [];
    let x = STROKE / 2;
    chars.forEach((char, index) => {
        const g = glyph(char);
        for (const line of g.lines) {
            path.push(strokePath(line.map(([gx, gy]) => [x + gx * m.unit, m.baseline + gy * m.unit])));
        }
        if (g.descends) skips.push([x - STROKE, x + g.width * m.unit + STROKE]);
        x += g.width * m.unit + (index < chars.length - 1 ? m.gap : 0);
    });
    const inkWidth = chars.length ? x + STROKE / 2 : 0;
    const width = inkWidth + trailing;

    // A 2px gap under the baseline stroke, as the site's 2px underline offset gives.
    const y = m.baseline + STROKE + 2;
    const underline = [];
    let from = 0;
    for (const [start, end] of skips) {
        if (start > from) underline.push(`M${from},${y}H${start}`);
        from = end;
    }
    if (from < inkWidth) underline.push(`M${from},${y}H${inkWidth}`);
    // Kept apart so it can be hidden when the piece ends a line.
    const tail = width > inkWidth ? `M${Math.max(from, inkWidth)},${y}H${width}` : '';

    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('class', 'gt-word');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', width);
    svg.setAttribute('height', m.height);
    // The box's bottom edge is its baseline, so a negative margin puts the glyph
    // baseline on the line's baseline, and flex baseline alignment keeps working.
    svg.style.marginBottom = `${m.baseline - m.height}px`;
    for (const [d, className] of [[path.join(''), ''], [underline.join(''), 'gt-ul'], [tail, 'gt-ul gt-ul-tail']]) {
        if (!d) continue;
        const line = document.createElementNS(SVG, 'path');
        line.setAttribute('d', d);
        if (className) line.setAttribute('class', className);
        svg.append(line);
    }
    return svg;
}

// Pieces a long word may break into, after these, as overflow-wrap would: a hostname is one word.
const PIECES = /[^./-]*[./-]+|[^./-]+/g;

function convertText(node) {
    const style = getComputedStyle(node.parentElement);
    const text = style.textTransform === 'uppercase' ? node.data.toUpperCase() : node.data;
    const m = metrics(style);
    const space = glyph(' ').width * m.unit + 2 * m.gap - STROKE;
    const wrapper = document.createElement('span');
    wrapper.className = 'gt';
    // The real text stays for screen readers, find-in-page and copying.
    const label = document.createElement('span');
    label.className = 'gt-text';
    label.textContent = node.data;
    wrapper.append(label);
    if (/^\s/.test(text) && node.previousSibling) wrapper.append(wordSvg('', m, space));
    const words = text.split(/\s+/).filter(Boolean);
    words.forEach((word, index) => {
        const spaced = index < words.length - 1 || /\s$/.test(text);
        word.match(PIECES).forEach((piece, at, pieces) => {
            if (index || at) wrapper.append(document.createElement('wbr'));
            wrapper.append(wordSvg(piece, m, at < pieces.length - 1 ? m.gap - STROKE : spaced ? space : 0));
        });
    });
    node.replaceWith(wrapper);
}

// The header keeps its Relief lettering, and the Praxis mark its own face.
const SKIP = '.gt, script, style, .page-header, .praxis-mark';
function convert(root) {
    if (root.nodeType === Node.TEXT_NODE) root = root.parentElement;
    if (!root || root.nodeType !== Node.ELEMENT_NODE || root.closest(SKIP)) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: (node) => (node.data.trim() && !node.parentElement.closest(SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(convertText);
}

/* Whether an element's text is underlined, by itself or an ancestor. Decorations pass
   down into in-flow content but not into an inline-block, float or positioned box. */
function underlined(element) {
    for (; element && element !== document.body; element = element.parentElement) {
        const style = getComputedStyle(element);
        if (style.textDecorationLine.includes('underline')) return true;
        if (style.display.startsWith('inline-') || style.float !== 'none' || /absolute|fixed/.test(style.position)) return false;
    }
    return false;
}

function markUnderlines() {
    for (const wrapper of document.querySelectorAll('.gt')) wrapper.toggleAttribute('data-underlined', underlined(wrapper.parentElement));
}

/* styles.css sizes the date boxes in Relief's characters; these letters are wider.
   One width for every box: the widest date, as drawn. */
function fitBoxes() {
    const boxes = [...document.querySelectorAll('.featured-opportunity-deadline')];
    if (!boxes.length) return;
    const widest = Math.max(...boxes.map((box) =>
        [...box.querySelectorAll('svg.gt-word')].reduce((sum, svg) => sum + Number(svg.getAttribute('width')), 0)));
    const style = getComputedStyle(boxes[0]);
    const chrome = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) + parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth);
    document.documentElement.style.setProperty('--gt-box', `${Math.ceil(widest + chrome)}px`);
}

// An underline runs on under a space only when the next word shares its line.
function trimLineEnds() {
    for (const tail of document.querySelectorAll('.gt-ul-tail')) {
        const svg = tail.ownerSVGElement;
        let next = svg.nextElementSibling;
        while (next && next.localName !== 'svg') next = next.nextElementSibling;
        const sameLine = next && Math.abs(next.getBoundingClientRect().bottom - svg.getBoundingClientRect().bottom) < 1;
        tail.style.display = sameLine ? '' : 'none';
    }
}

// Batched into one frame. No position correction is needed: the browser already
// places each SVG on whole pixels.
const tasks = new Set();
let frame = 0;
function schedule(...jobs) {
    jobs.forEach((job) => tasks.add(job));
    frame ||= requestAnimationFrame(() => {
        frame = 0;
        const run = [...tasks];
        tasks.clear();
        run.forEach((job) => job());
    });
}

export function startGridLetters() {
    const refit = () => schedule(fitBoxes, trimLineEnds, markUnderlines);
    convert(document.body);
    fitBoxes();
    trimLineEnds();
    markUnderlines();
    // Releases the Relief text held back by the inline script in index.html.
    document.documentElement.classList.remove('gt-pending');
    // New text is drawn before it paints; class changes (.is-touched and the like) can move underlines.
    new MutationObserver((records) => {
        let added = false;
        for (const record of records) record.addedNodes.forEach((node) => { convert(node); added = true; });
        if (added) refit(); else schedule(markUnderlines);
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    // Hover, press and focus move underlines too.
    for (const type of ['pointerover', 'pointerout', 'pointerdown', 'pointerup', 'focusin', 'focusout']) {
        document.addEventListener(type, () => schedule(markUnderlines), { passive: true });
    }
    window.addEventListener('resize', () => schedule(fitBoxes, trimLineEnds));
    document.fonts?.ready.then(refit);
}
