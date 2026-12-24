// JavaScript, no libraries. The page is complete without it; this adds copy and share.
(() => {
  const $ = id => document.getElementById(id);
  // Emptying the status first makes a second click speak again.
  const say = m => { const s = $('said'); s.textContent = ''; setTimeout(() => { s.textContent = m; }, 30); };

  // Copy the whole line, setup included.
  const cmd = $('cmd').textContent.trim(), copy = $('copy-line');
  if (navigator.clipboard) {
    copy.hidden = false;
    copy.addEventListener('click', () => navigator.clipboard.writeText(cmd).then(
      () => say('Copied. Paste it into Terminal and follow setup to the end.'),
      () => say('Copying was blocked. Select the line and copy it.')));
  }

  // Send this page to a Mac: the share sheet, or copy the link where there is none.
  const url = location.href.split('#')[0] + '#setup', later = $('later');
  const copyLink = () => (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(
    () => say('Link copied. Send it to yourself and open it on your Mac.'),
    () => say('Copying was blocked. Open cheapturn.app on your Mac.'));
  later.hidden = false;
  later.addEventListener('click', () => { $('said').textContent = ''; navigator.share
    ? navigator.share({ title: 'Set up cheapturn on your Mac', url }).catch(e => { if (e.name !== 'AbortError') copyLink(); })
    : copyLink(); });
})();
