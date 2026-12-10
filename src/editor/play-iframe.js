// Runs INSIDE the preview iframe in Play mode only (not in exported files).
// Links to other pages of the project ("about.html") can't be followed inside a srcdoc iframe,
// so we hand them to the editor, which switches page.
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('a[href]');
  if (!a) return;
  var href = a.getAttribute('href') || '';
  if (/^[\w-]+\.html?$/i.test(href)) {
    e.preventDefault();
    parent.postMessage({ studio: true, type: 'gotoPage', file: href }, '*');
  }
}, true);
