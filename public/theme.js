// Before the page is drawn, so it does not flash: what the student chose, or the light blue morning
(function () {
  var page = document.documentElement.dataset;
  page.theme = 'light';
  page.palette = 'sabah';
  // A link to questions, not to the home page
  if (location.hash.length > 2) page.opening = '';
  try {
    if (localStorage.getItem('dq-theme') === 'dark') page.theme = 'dark';
    page.palette = localStorage.getItem('dq-palette') || page.palette;
  } catch (e) {}
})();
