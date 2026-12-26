// Start-up: tabs, routing, sync, and picking up where the page was after an update.
{
  $('#tabs').innerHTML = TABS.map(([k, t, p]) => `<a href="#${k}"><i>${pieceSVG(p)}</i>${t}</a>`).join('');
  boardStyle();
  addEventListener('hashchange', route);
  const start = d => {
    if (d?.view && !location.hash.slice(1)) history.replaceState(null, '', '#' + d.view);
    route();
    Store.connect(() => { boardStyle(); if (TABS.some(t => t[0] === here)) { const y = $('#view').scrollTop; route(); $('#view').scrollTop = y; } });
  };
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => ({ view: here }));
  hot?.ready ? hot.ready(start) : start(hot?.data);
}
