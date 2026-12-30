(async () => {
  const query = new URLSearchParams(location.search);
  const back = sessionStorage.getItem('jarvis-organizer') === 'agenda' ? 'agenda' : 'mail';
  history.replaceState(null, '', location.pathname);
  try {
    if (!query.get('code')) throw Error();
    const response = await fetch('./organizer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'finish', code: query.get('code'), state: query.get('state') }),
    });
    if (!response.ok || !(await response.json()).connected) throw Error();
  } catch {
    sessionStorage.setItem('jarvis-google-error', '1');
  }
  location.replace('./#' + back);
})();
