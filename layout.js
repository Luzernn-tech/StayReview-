/**
 * Shared layout for every page.
 *  - Injects the site header on inner pages (<div id="site-header">)
 *  - Injects the footer on all pages (<div id="site-footer">)
 *  - Shows a one-time privacy notice
 *  - Fills [data-site="email"] / [data-site="phone"] placeholders
 * Requires js/site-config.js (global SITE).
 */
(function () {
  var S = window.SITE || {};

  var NAV = [
    { href: "index.html#opportunities", label: "Opportunities" },
    { href: "index.html#how-it-works", label: "How It Works" },
    { href: "about.html", label: "About" },
    { href: "index.html#faq", label: "FAQ" },
    { href: "contact.html", label: "Contact" }
  ];

  function headerHtml() {
    var desktop = NAV.map(function (n) {
      return '<a href="' + n.href + '" class="hover:text-forest transition-colors">' + n.label + "</a>";
    }).join("");
    var mobile = NAV.map(function (n) {
      return '<a href="' + n.href + '" class="block py-3 px-3 rounded-lg text-sm font-medium text-forest hover:bg-parchment">' + n.label + "</a>";
    }).join("");

    return (
      '<header class="sticky top-0 z-40 bg-alabaster/92 backdrop-blur-md border-b border-sand/80">' +
      '<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">' +
      '<a href="index.html" class="flex items-center gap-2.5 group focus:outline-none">' +
      '<span class="w-8 h-8 rounded-full bg-forest text-brass-light flex items-center justify-center font-serif text-lg font-semibold group-hover:bg-brass-dark group-hover:text-white transition-colors">S</span>' +
      '<span class="font-serif text-2xl sm:text-[26px] font-semibold tracking-tight text-forest">Stay<span class="text-brass">Review</span></span>' +
      "</a>" +
      '<nav class="hidden lg:flex items-center gap-8 text-[13px] font-medium text-muted" aria-label="Primary Navigation">' + desktop + "</nav>" +
      '<div class="flex items-center gap-2.5 sm:gap-3">' +
      '<a href="contact.html" class="hidden sm:inline-flex items-center px-5 py-2.5 rounded-lg bg-forest hover:bg-brass-dark text-white text-xs font-semibold tracking-wide transition-all shadow-sm">Contact Support</a>' +
      '<button type="button" id="innerMenuBtn" class="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-sand bg-ivory text-forest hover:bg-parchment transition-colors" aria-expanded="false" aria-controls="innerMobileNav" aria-label="Toggle navigation menu">' +
      '<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 7h16M4 12h16M4 17h16" /></svg>' +
      "</button></div></div>" +
      '<div id="innerMobileNav" class="hidden lg:hidden bg-alabaster border-b border-sand px-4 pt-3 pb-6 space-y-1">' + mobile +
      '<div class="pt-2"><a href="contact.html" class="block text-center w-full py-3.5 px-4 rounded-lg bg-forest text-white text-xs font-semibold uppercase tracking-wider">Contact Support</a></div>' +
      "</div></header>"
    );
  }

  function footerHtml() {
    var link = "hover:text-white transition-colors";
    return (
      '<footer class="bg-forest text-ivory pt-16 pb-10 border-t border-white/10">' +
      '<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">' +
      '<div class="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">' +
      // Brand + support
      '<div class="md:col-span-5 space-y-4">' +
      '<a href="index.html" class="font-serif text-2xl font-semibold tracking-tight text-white">Stay<span class="text-brass-light">Review</span></a>' +
      '<p class="text-xs text-parchment/70 leading-relaxed max-w-sm">An editorial hospitality evaluation and hotel interior assessment catalogue. Built for discerning observers and independent reviewers worldwide.</p>' +
      '<div class="pt-2 space-y-1.5 text-xs text-parchment/80">' +
      '<div class="text-[11px] font-bold uppercase tracking-wider text-brass-light">Support</div>' +
      '<div><a data-site="email" href="mailto:' + S.email + '" class="' + link + ' break-all">' + S.email + "</a></div>" +
      '<div><a data-site="phone" href="tel:' + S.phoneHref + '" class="' + link + '">' + S.phoneDisplay + "</a></div>" +
      "</div></div>" +
      // Explore
      '<div class="md:col-span-2 space-y-3"><h4 class="text-xs font-bold uppercase tracking-wider text-brass-light">Explore</h4>' +
      '<ul class="space-y-2 text-xs text-parchment/75">' +
      '<li><a href="index.html#opportunities" class="' + link + '">Opportunities</a></li>' +
      '<li><a href="index.html#how-it-works" class="' + link + '">How It Works</a></li>' +
      '<li><a href="index.html#standards" class="' + link + '">Reviewer Standards</a></li>' +
      '<li><a href="index.html#faq" class="' + link + '">FAQ &amp; Payouts</a></li></ul></div>' +
      // Company
      '<div class="md:col-span-2 space-y-3"><h4 class="text-xs font-bold uppercase tracking-wider text-brass-light">Company</h4>' +
      '<ul class="space-y-2 text-xs text-parchment/75">' +
      '<li><a href="about.html" class="' + link + '">About Us</a></li>' +
      '<li><a href="contact.html" class="' + link + '">Contact</a></li></ul></div>' +
      // Legal
      '<div class="md:col-span-3 space-y-3"><h4 class="text-xs font-bold uppercase tracking-wider text-brass-light">Legal</h4>' +
      '<ul class="space-y-2 text-xs text-parchment/75">' +
      '<li><a href="terms.html" class="' + link + '">Terms &amp; Conditions</a></li>' +
      '<li><a href="privacy.html" class="' + link + '">Privacy Policy</a></li>' +
      '<li><a href="cookies.html" class="' + link + '">Cookie Policy</a></li></ul></div>' +
      "</div>" +
      '<div class="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-parchment/60">' +
      '<span>© <span id="currentYear">' + new Date().getFullYear() + '</span> StayReview Hospitality Assessments. All rights reserved.</span>' +
      '<span class="flex items-center gap-4">' +
      '<a href="terms.html" class="' + link + '">Terms</a>' +
      '<a href="privacy.html" class="' + link + '">Privacy</a>' +
      '<a href="cookies.html" class="' + link + '">Cookies</a></span>' +
      "</div></div></footer>"
    );
  }

  function inject(id, html) {
    var el = document.getElementById(id);
    if (el) el.outerHTML = html;
  }

  inject("site-header", headerHtml());
  inject("site-footer", footerHtml());

  // Mobile menu for the injected inner-page header
  var menuBtn = document.getElementById("innerMenuBtn");
  var menu = document.getElementById("innerMobileNav");
  if (menuBtn && menu) {
    menuBtn.addEventListener("click", function () {
      var hidden = menu.classList.toggle("hidden");
      menuBtn.setAttribute("aria-expanded", String(!hidden));
    });
  }

  // Fill contact placeholders anywhere on the page
  document.querySelectorAll('[data-site="email"]').forEach(function (el) {
    el.textContent = S.email;
    if (el.tagName === "A") el.setAttribute("href", "mailto:" + S.email);
  });
  document.querySelectorAll('[data-site="phone"]').forEach(function (el) {
    el.textContent = S.phoneDisplay;
    if (el.tagName === "A") el.setAttribute("href", "tel:" + S.phoneHref);
  });

  // One-time privacy notice (remembered in localStorage)
  function showNotice() {
    try {
      if (localStorage.getItem("sr_notice_ack") === "1") return;
    } catch (e) {}
    var el = document.createElement("div");
    el.setAttribute("role", "region");
    el.setAttribute("aria-label", "Privacy notice");
    el.className = "fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-md z-50 bg-ivory border border-sand rounded-2xl shadow-floating p-5";
    el.innerHTML =
      '<p class="text-xs text-muted leading-relaxed">We don\'t use advertising or tracking cookies. This site loads fonts, styles and images from third-party services, which can see your IP address. See our ' +
      '<a href="privacy.html" class="underline text-brass-dark font-semibold">Privacy Policy</a> and ' +
      '<a href="cookies.html" class="underline text-brass-dark font-semibold">Cookie Policy</a>.</p>' +
      '<button type="button" class="mt-3 px-4 py-2 rounded-lg bg-forest hover:bg-brass-dark text-white text-xs font-semibold transition-colors">Got it</button>';
    el.querySelector("button").addEventListener("click", function () {
      try { localStorage.setItem("sr_notice_ack", "1"); } catch (e) {}
      el.remove();
    });
    document.body.appendChild(el);
  }
  showNotice();
})();
