import { chromium } from 'playwright';
import { writeFileSync } from 'fs';

const b = await chromium.launch();
const p = await (await b.newContext()).newPage();
await p.goto('about:blank');

const out = await p.evaluate(async () => {
  const cv = document.createElement('canvas');
  cv.width = 640; cv.height = 360;
  const cx = cv.getContext('2d');

  // still image
  cx.fillStyle = '#0a2a55'; cx.fillRect(0, 0, 640, 360);
  cx.fillStyle = '#fff'; cx.font = 'bold 44px sans-serif'; cx.textAlign = 'center';
  cx.fillText('SLIDE ONE', 320, 195);
  const png = cv.toDataURL('image/png');

  // video with an audio track
  const vs = cv.captureStream(25);
  const ac = new AudioContext();
  const osc = ac.createOscillator(); osc.frequency.value = 440;
  const dst = ac.createMediaStreamDestination();
  osc.connect(dst); osc.start();
  const stream = new MediaStream([...vs.getVideoTracks(), ...dst.stream.getAudioTracks()]);

  const chunks = [];
  const rec = new MediaRecorder(stream, { mimeType: 'video/webm' });
  rec.ondataavailable = e => chunks.push(e.data);
  rec.start();

  let f = 0;
  await new Promise(res => {
    const iv = setInterval(() => {
      f++;
      cx.fillStyle = `hsl(${f * 4 % 360} 60% 25%)`; cx.fillRect(0, 0, 640, 360);
      cx.fillStyle = '#fff'; cx.font = 'bold 60px sans-serif';
      cx.fillText('FRAME ' + f, 320, 200);
      if (f > 75) { clearInterval(iv); res(); }
    }, 40);
  });
  rec.stop();
  await new Promise(r => rec.onstop = r);
  osc.stop();

  const buf = await new Blob(chunks).arrayBuffer();
  return { png, webm: Array.from(new Uint8Array(buf)) };
});

writeFileSync(process.argv[2] + '/media/slide-one.png',
  Buffer.from(out.png.split(',')[1], 'base64'));
writeFileSync(process.argv[2] + '/media/entry-video.webm', Buffer.from(out.webm));

// ~10s of tone, for the Deck B cue-point tests
const audio = await p.evaluate(async () => {
  const ac = new AudioContext();
  const osc = ac.createOscillator(); osc.frequency.value = 330;
  const dst = ac.createMediaStreamDestination();
  osc.connect(dst); osc.start();
  const chunks = [];
  const rec = new MediaRecorder(dst.stream, { mimeType: 'audio/webm' });
  rec.ondataavailable = e => chunks.push(e.data);
  rec.start();
  await new Promise(r => setTimeout(r, 10000));
  rec.stop();
  await new Promise(r => rec.onstop = r);
  osc.stop();
  return Array.from(new Uint8Array(await new Blob(chunks).arrayBuffer()));
});
writeFileSync(process.argv[2] + '/media/entry-track.webm', Buffer.from(audio));

await b.close();
console.log('generated');
