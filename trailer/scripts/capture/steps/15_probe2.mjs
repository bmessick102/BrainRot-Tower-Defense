export default async (b, L) => {
  const x = Number(process.env.CX), y = Number(process.env.CY);
  if (x) { await b.click(x, y); await L.sleep(1200); }
  await b.shot(process.env.NAME || '15.png');
  return (await L.findText(b, 'UIScene', '.')).filter(t => t.y > 60).map(t => `${Math.round(t.x * 1.5)},${Math.round(t.y * 1.5)} ${t.t}`).join(' | ');
};
