export default async (b, L) => {
  await L.cam(b, 1.0, 18, 30);
  await b.eval(`${L.sc('GameScene')}.select('b181')`);
  await L.sleep(1200);
  await b.shot('16_rv.png');
  return (await L.findText(b, 'UIScene', '.')).filter(t => t.y > 60).map(t => `${Math.round(t.x * 1.5)},${Math.round(t.y * 1.5)} ${t.t}`).join(' | ');
};
