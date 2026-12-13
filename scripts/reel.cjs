// Generate a vertical, captioned short using the same renderer as the live page.
// Run node scripts/reel.cjs output.mp4 with Playwright, FFmpeg and a Chinese system font.
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const { score, rate } = require('./score.cjs');
const fs = require('node:fs');
const os = require('node:os');
const fps = 24;
async function run() {
  const browser = await chromium.launch({ executablePath: process.env.PW_BROWSER });
  const target = process.argv[2] || 'ProofWalk.mp4';
  const lang = process.argv[3] === 'en' ? 0 : 1;
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'proofwalk-audio-'));
  const audio = path.join(folder, 'score.pcm');
  let ff;
  try {
    fs.writeFileSync(audio, score());
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await page.goto(pathToFileURL(path.resolve('docs/index.html')).href + '#library?lang=zh');
    await page.evaluate(async (lang) => {
      await document.fonts.ready;
      const canvas = document.createElement('canvas'),
        art = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1920;
      art.width = 1360;
      art.height = 816;
      const c = canvas.getContext('2d', { alpha: false });
      const ink = '#f3f7ff',
        muted = '#b5c2dc';
      function text(
        content,
        x,
        y,
        size,
        color = ink,
        weight = 600,
        align = 'left',
        font = 'Manrope, "Noto Sans CJK SC", sans-serif'
      ) {
        c.textAlign = align;
        c.fillStyle = color;
        c.font = weight + ' ' + size + 'px ' + font;
        c.fillText(content, x, y, 925);
      }
      function line(x, y, w, h, color) {
        c.fillStyle = color;
        c.fillRect(x, y, w, h);
      }
      window.renderFrame = (sec) => {
        const { state, title, question, answer, readout, note, index, t } = ProofWalkFilm.sample(sec, lang);
        const colors = ['#6dfbd5', '#ffb787', '#c39fff'],
          accent = colors[index];
        const gradient = c.createRadialGradient(530, 890, 0, 530, 890, 860);
        gradient.addColorStop(0, ['#172952', '#301c3c', '#261f4b'][index]);
        gradient.addColorStop(1, '#070b15');
        c.fillStyle = gradient;
        c.fillRect(0, 0, 1080, 1920);
        text('ProofWalk', 78, 144, 49, ink, 800);
        text('0' + (index + 1) + '   /   03', 997, 140, 29, accent, 500, 'right', 'monospace');
        for (let j = 0; j < 3; j++) {
          line(80 + j * 310, 204, 294, 4, '#2d3850');
          line(80 + j * 310, 204, 294 * (j < index ? 1 : j === index ? t / 6 : 0), 4, colors[j]);
        }
        text(title, 76, 355, 58, accent, 750);
        const qSize = lang ? 87 : question.length > 24 ? 46 : 78;
        text(question, 71, 475 - 22 * ProofWalkFilm.ease(t / 0.45), qSize, ink, 780);
        ProofWalkPlots.draw(art, state, t * 1.15);
        const w = (index === 0 ? 1100 : index === 1 ? 1230 : 1310) + 16 * Math.sin(t * 0.9);
        c.drawImage(art, (1080 - w) / 2, 874 - 0.3 * w, w, w * 0.6);
        text(readout, 540, 1320, 42, accent, 500, 'center', 'monospace');
        text(answer, 540, 1452, lang ? 56 : 38, ink, 700, 'center');
        text(note, 540, 1537, lang ? 38 : 31, muted, 500, 'center');
        line(80, 1650, 920, 2, '#27344b');
        text(
          lang ? '亲手试，再回到 Lean 证明。' : 'Try it. Then walk the Lean proof.',
          78,
          1730,
          40,
          ink,
          650
        );
        text('github.com/AI4Anything-Lab/ProofWalk', 78, 1795, 33, accent, 500, 'left', 'monospace');
        return canvas.toDataURL('image/jpeg', 0.96).split(',')[1];
      };
    }, lang);
    ff = spawn(
      process.env.FFMPEG || 'ffmpeg',
      [
        '-loglevel',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-framerate',
        String(fps),
        '-vcodec',
        'mjpeg',
        '-i',
        'pipe:0',
        '-f',
        's16le',
        '-ar',
        String(rate),
        '-ac',
        '2',
        '-i',
        audio,
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-threads',
        '4',
        '-c:v',
        'libx264',
        '-crf',
        '17',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        target,
      ],
      { stdio: ['pipe', 'inherit', 'inherit'] }
    );
    await once(ff, 'spawn');
    const closed = once(ff, 'close');
    for (let i = 0; i < 18 * fps; i++) {
      const jpeg = await page.evaluate((t) => window.renderFrame(t), i / fps);
      if (!ff.stdin.write(Buffer.from(jpeg, 'base64'))) await once(ff.stdin, 'drain');
    }
    ff.stdin.end();
    const [code] = await closed;
    if (code) throw new Error('FFmpeg exited ' + code);
    console.log('Saved ' + target);
  } finally {
    if (ff?.exitCode === null) ff.kill();
    await browser.close();
    fs.rmSync(folder, { recursive: true, force: true });
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
