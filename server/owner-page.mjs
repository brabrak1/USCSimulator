// The owner's page, at /mp/admin: Chat on, Freeze and Nuke, and the
// saved chat. The page itself holds nothing private; everything it shows
// or does needs the key (MP_ADMIN_KEY), which it keeps in the owner's browser
// and sends with each request. All text from players goes in as plain text.
export const OWNER_PAGE = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Campus chat controls</title>
<style>
  body { margin: 0 auto; max-width: 720px; padding: 20px 16px 60px; font: 16px/1.5 system-ui, sans-serif; background: #17181c; color: #f3f3f5; }
  h1 { font-size: 22px; margin: 0 0 4px; } h2 { font-size: 17px; margin: 28px 0 8px; }
  #state { font-weight: 650; } .quiet { color: #a9abb3; font-size: 14px; }
  .big { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 10px; margin-top: 14px; }
  button { font: inherit; color: inherit; cursor: pointer; border: 2px solid transparent; border-radius: 12px; background: #2b2d34; padding: 8px 14px; }
  .big button { padding: 18px 14px; text-align: left; } .big b { display: block; font-size: 20px; }
  #on { background: #1f5a37; } #freeze { background: #1d4f7c; } #nuke { background: #8f1d28; }
  button[aria-pressed="true"] { border-color: #fff; } button:focus-visible, input:focus-visible, select:focus-visible { outline: 3px solid #ffcc00; outline-offset: 2px; }
  input, select { font: inherit; color: inherit; background: #2b2d34; border: 1px solid #555; border-radius: 8px; padding: 8px 10px; max-width: 100%; box-sizing: border-box; }
  .item { padding: 8px 0; border-top: 1px solid #33353d; overflow-wrap: anywhere; }
  [hidden] { display: none !important; }
</style>
<h1>Campus chat</h1>
<form id="enter"><p>Enter the owner key (MP_ADMIN_KEY). This browser will remember it.</p><input id="key" type="password" autocomplete="current-password" aria-label="Owner key"> <button>Open</button></form>
<p id="problem" role="alert"></p>
<main hidden>
  <p><span id="state" role="status"></span> <span class="quiet" id="online"></span></p>
  <div class="big">
    <button id="on"><b>Chat on</b>Everyone can send messages</button>
    <button id="freeze"><b>Freeze</b>Nobody can send messages</button>
    <button id="nuke"><b>Nuke</b>Chat and its bubbles vanish from every screen</button>
  </div>
  <p class="quiet">Works at once and stays that way, also after a restart. The saved chat is never deleted by these.</p>
  <h2>Saved chat <select id="day" aria-label="Day"></select> <button id="again">Refresh</button></h2><div id="log"></div>
  <p><button id="forget">Forget the key in this browser</button></p>
</main>
<script>
  const $ = (id) => document.getElementById(id), main = document.querySelector('main'), KEY = 'uscsim.owner';
  let key = ''; try { key = localStorage.getItem(KEY) || ''; } catch {}
  const ask = async (what, method = 'GET') => { const r = await fetch('/mp/admin/' + what, { method, headers: { Authorization: 'Bearer ' + key } }); if (!r.ok) throw Object.assign(new Error(), { status: r.status }); return r; };
  const SAYS = { on: 'Chat is ON.', frozen: 'Chat is FROZEN.', off: 'Chat is OFF.' };
  const item = (text, small) => { const d = document.createElement('div'), s = document.createElement('div'); d.className = 'item'; s.className = 'quiet'; d.textContent = text; s.textContent = small; d.append(s); return d; };
  const when = (at) => new Date(at).toLocaleString();
  function showState(s) {
    $('state').textContent = s.available ? SAYS[s.chat] : 'Chat is not set up on this server (MP_CHAT is not 1).';
    $('online').textContent = s.online + ' on campus now';
    for (const [id, state] of [['on', 'on'], ['freeze', 'frozen'], ['nuke', 'off']]) { $(id).setAttribute('aria-pressed', String(s.chat === state)); $(id).disabled = !s.available; }
  }
  async function showLog() {
    const day = $('day').value; if (!day) { $('log').replaceChildren(item('Nothing saved yet.', '')); return; }
    const lines = (await (await ask('chat-log/' + day)).text()).split('\\n').filter(Boolean).map((l) => JSON.parse(l)).reverse();
    $('log').replaceChildren(...lines.slice(0, 500).map((l) => item('<' + l.name + '> ' + l.text, when(l.at) + ', sent to ' + l.heard + ', player ' + l.player)), ...(lines.length > 500 ? [item('Older messages of this day are in the file.', '')] : []));
  }
  async function load() {
    try {
      const [state, log] = await Promise.all(['state', 'chat-log'].map(async (w) => (await ask(w)).json()));
      showState(state);
      const was = $('day').value; $('day').replaceChildren(...log.days.reverse().map((d) => new Option(d, d))); if (log.days.includes(was)) $('day').value = was;
      main.hidden = false; $('enter').hidden = true; $('problem').textContent = '';
      await showLog();
    } catch (e) { fail(e); }
  }
  function fail(e) {
    $('problem').textContent = e.status === 404 ? 'That key did not work.' : 'The server could not be reached. NOTHING WAS CHANGED if you just pressed a button; try again.';
    if (e.status === 404) { main.hidden = true; $('enter').hidden = false; }
  }
  for (const what of ['on', 'freeze', 'nuke']) $(what).onclick = async () => { try { showState(await (await ask('chat/' + what, 'POST')).json()); $('problem').textContent = ''; } catch (e) { fail(e); } };
  $('enter').onsubmit = (e) => { e.preventDefault(); key = $('key').value.trim(); $('key').value = ''; try { localStorage.setItem(KEY, key); } catch {} load(); };
  $('forget').onclick = () => { key = ''; try { localStorage.removeItem(KEY); } catch {} main.hidden = true; $('enter').hidden = false; };
  $('day').onchange = () => showLog().catch(fail); $('again').onclick = load;
  if (key) load();
</script></html>`;
