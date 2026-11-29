export default async (b, L) => {
  const out = {};
  await b.eval(`(()=>{ const u=${L.sc('UIScene')}; try{ u.closeWindows && u.closeWindows(); }catch{} return 1; })()`);
  await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await L.sleep(600);
  await L.cam(b, 0.85, 22, 26);
  await b.eval(`${L.sc('GameScene')}.select('b166')`);
  await L.sleep(800);
  const m = (await L.findText(b, 'UIScene', '^Merge$'))[0];
  await b.click(m.x * 1.5, m.y * 1.5);
  await L.sleep(1200);
  await b.shot('13_merge_window.png');
  out.win = (await L.findText(b, 'UIScene', '.')).filter(t => t.y > 60 && t.y < 700).map(t => `${Math.round(t.x)},${Math.round(t.y)} ${t.t}`);
  return out;
};
