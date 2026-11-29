// Sign up a local (in-browser) account and open a new village. The local backend never leaves the browser;
// the login screen is never recorded, so no address is ever on screen.
export default async (b, L) => {
  await L.toTitle(b);
  await L.sleep(1200);
  const out = [await L.active(b)];
  if ((await L.active(b)).includes('AuthScene')) {
    const sc = L.sc('AuthScene');
    // switch to "Create account"
    const t = await L.findText(b, 'AuthScene', 'Create|Sign up|account');
    out.push(JSON.stringify(t));
    await b.eval(`(()=>{const s=${sc}; if (s.setMode) s.setMode('signup'); return 1})()`).catch(()=>0);
    await b.click(1096, 568); await L.sleep(600);
    const set = (k, v) => b.eval(`(()=>{const f=${sc}.fields['${k}']; if(!f) return 0; f.value=${JSON.stringify(v)}; return 1})()`);
    out.push(await set('username', 'Brainrot'), await set('email', 'capture@example.invalid'), await set('password', 'Capture123x'), await set('confirm', 'Capture123x'));
    await b.eval(`${sc}.submit()`);
  }
  await b.waitFor(`window.__IBTD__.scene.isActive('TitleScene')`, 60000);
  await L.sleep(1500);
  await b.shot('01_title.png');
  return out;
};
