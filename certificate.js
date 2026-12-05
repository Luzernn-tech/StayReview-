/* StayReview — Reviewer Certificate renderer.
   Used for the sample preview (home + certification page) and for a reviewer's real certificate (dashboard).
   SRCertificate.svg({ name, id, date, sample }) -> SVG markup.  SRCertificate.mount(el, opts) -> renders into el. */
(function () {
  "use strict";
  let uid = 0;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function scallop(cx, cy, rOuter, rInner, n) {
    const pts = [];
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 === 0 ? rOuter : rInner, a = (Math.PI * i) / n - Math.PI / 2;
      pts.push((cx + r * Math.cos(a)).toFixed(1) + "," + (cy + r * Math.sin(a)).toFixed(1));
    }
    return pts.join(" ");
  }

  function svg(opts) {
    opts = opts || {};
    const sample = !!opts.sample;
    const name = sample ? "Your Name Here" : (opts.name || "Reviewer Name");
    const id = sample ? "SR-XXXXXXXX" : (opts.id || "—");
    const date = sample ? "Date of approval" : (opts.date || "—");
    const k = "c" + (++uid);
    const nameSize = name.length > 30 ? 32 : name.length > 22 ? 38 : 46;
    const corner = (x, y, dx, dy) => `<path d="M${x} ${y + dy * 26} L${x} ${y} L${x + dx * 26} ${y}" fill="none" stroke="#9E825C" stroke-width="2"/>`;

    return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 707" role="img" aria-label="StayReview Certified Reviewer certificate${sample ? " (sample)" : " for " + esc(name)}" style="width:100%;height:auto;display:block">
  <defs>
    <linearGradient id="${k}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C7AE8B"/><stop offset="1" stop-color="#7D6443"/></linearGradient>
    <linearGradient id="${k}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFEFB"/><stop offset="1" stop-color="#F7F4EC"/></linearGradient>
  </defs>
  <rect width="1000" height="707" fill="url(#${k}bg)"/>
  <rect x="18" y="18" width="964" height="671" fill="none" stroke="url(#${k}g)" stroke-width="4"/>
  <rect x="32" y="32" width="936" height="643" fill="none" stroke="#E4DFD3" stroke-width="1.5"/>
  ${corner(46, 46, 1, 1)}${corner(954, 46, -1, 1)}${corner(46, 661, 1, -1)}${corner(954, 661, -1, -1)}

  ${sample ? `<text x="500" y="420" text-anchor="middle" font-family="'DM Sans',sans-serif" font-weight="700" font-size="150" letter-spacing="14" fill="#9E825C" opacity="0.07" transform="rotate(-18 500 400)">SAMPLE</text>` : ""}

  <!-- header -->
  <circle cx="500" cy="92" r="26" fill="#1D231E"/>
  <text x="500" y="102" text-anchor="middle" font-family="'Playfair Display',Georgia,serif" font-weight="600" font-size="30" fill="#C7AE8B">S</text>
  <text x="500" y="146" text-anchor="middle" font-family="'Playfair Display',Georgia,serif" font-weight="600" font-size="24" fill="#1D231E">Stay<tspan fill="#9E825C">Review</tspan></text>
  <text x="500" y="176" text-anchor="middle" font-family="'DM Sans',sans-serif" font-weight="700" font-size="11.5" letter-spacing="5" fill="#7D6443">REVIEWER CERTIFICATION</text>

  <!-- title -->
  <text x="500" y="244" text-anchor="middle" font-family="'Playfair Display',Georgia,serif" font-weight="500" font-size="58" fill="#1D231E">Certified Reviewer</text>
  <line x1="380" y1="268" x2="620" y2="268" stroke="#9E825C" stroke-width="1.5"/>

  <text x="500" y="318" text-anchor="middle" font-family="'DM Sans',sans-serif" font-size="15" fill="#696E66">This certifies that</text>
  <text x="500" y="380" text-anchor="middle" font-family="'Playfair Display',Georgia,serif" font-style="italic" font-weight="500" font-size="${nameSize}" fill="#7D6443">${esc(name)}</text>
  <line x1="250" y1="400" x2="750" y2="400" stroke="#C7AE8B" stroke-width="1"/>

  <text text-anchor="middle" font-family="'DM Sans',sans-serif" font-size="15" fill="#4a5048">
    <tspan x="500" y="440">has completed the StayReview Reviewer Certification, including a knowledge</tspan>
    <tspan x="500" y="464">assessment and a reviewed sample report, and is recognised as a Certified</tspan>
    <tspan x="500" y="488">Reviewer on the StayReview platform.</tspan>
  </text>

  <!-- footer -->
  <g font-family="'DM Sans',sans-serif">
    <text x="170" y="585" text-anchor="middle" font-size="17" font-weight="600" fill="#1D231E">${esc(date)}</text>
    <line x1="80" y1="596" x2="260" y2="596" stroke="#9E825C" stroke-width="1"/>
    <text x="170" y="616" text-anchor="middle" font-size="10.5" letter-spacing="2.5" font-weight="700" fill="#696E66">DATE ISSUED</text>

    <text x="830" y="585" text-anchor="middle" font-size="17" font-weight="600" fill="#1D231E" font-family="'DM Mono',ui-monospace,Menlo,monospace">${esc(id)}</text>
    <line x1="740" y1="596" x2="920" y2="596" stroke="#9E825C" stroke-width="1"/>
    <text x="830" y="616" text-anchor="middle" font-size="10.5" letter-spacing="2.5" font-weight="700" fill="#696E66">CERTIFICATE ID</text>
  </g>

  <!-- seal -->
  <polygon points="472,600 460,640 474,634 486,648 500,614" fill="#7D6443"/>
  <polygon points="528,600 540,640 526,634 514,648 500,614" fill="#9E825C"/>
  <polygon points="${scallop(500, 572, 52, 46, 28)}" fill="url(#${k}g)"/>
  <circle cx="500" cy="572" r="38" fill="none" stroke="#FFFEFB" stroke-width="1.6" stroke-dasharray="3 3"/>
  <text x="500" y="586" text-anchor="middle" font-family="'Playfair Display',Georgia,serif" font-weight="600" font-size="40" fill="#FFFEFB">S</text>

  <text x="500" y="664" text-anchor="middle" font-family="'DM Sans',sans-serif" font-size="9.5" fill="#8a8f86">StayReview Reviewer Certification · Verify this certificate with the ID above.</text>
  ${sample ? `<g transform="translate(60 56)"><rect width="150" height="30" rx="4" fill="#1D231E"/><text x="75" y="20" text-anchor="middle" font-family="'DM Sans',sans-serif" font-weight="700" font-size="12" letter-spacing="3" fill="#C7AE8B">SAMPLE PREVIEW</text></g>` : ""}
</svg>`;
  }

  function mount(el, opts) { if (el) el.innerHTML = svg(opts); }

  window.SRCertificate = { svg, mount };
})();
