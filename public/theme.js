// Before the page is drawn, so it does not flash: the student's choice, or the phone's own setting
(function () {
  var chosen = null;
  try {
    chosen = localStorage.getItem('dq-theme');
  } catch (e) {}
  if (chosen !== 'dark' && chosen !== 'light')
    chosen = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = chosen;
  // The colors that were picked with the color button
  try {
    document.documentElement.dataset.palette = localStorage.getItem('dq-palette') || 'road';
  } catch (e) {}
})();
