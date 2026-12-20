/* "Email me" copies the address instead of opening a mail app.
   Without JavaScript, or if copying fails, the link still opens the mail app. */
(function () {
  var btn = document.getElementById('copy-email');
  var status = document.getElementById('copy-status');
  if (!btn) return;
  var email = btn.getAttribute('data-email');
  var label = btn.textContent, timer;

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    return ok;
  }

  function copied() {
    btn.textContent = 'Email copied';
    status.textContent = email + ' is copied. Paste it into your email.';
    clearTimeout(timer);
    timer = setTimeout(function () { btn.textContent = label; }, 3000);
  }

  btn.addEventListener('click', function (e) {
    e.preventDefault();
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(email).then(copied, function () {
        if (fallbackCopy(email)) copied(); else window.location.href = btn.href;
      });
    } else if (fallbackCopy(email)) {
      copied();
    } else {
      window.location.href = btn.href;
    }
  });
})();
