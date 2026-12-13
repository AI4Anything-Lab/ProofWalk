// Render a vertical short from the actual interactive Erdős proof player.
// Usage: node scripts/proof-reel.cjs ProofWalk-proof.mp4 en
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { score, rate } = require('./score.cjs');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const fps = 24;
const captions = {
  en: [
    ['One equality.', 'Six different indices. Three ratios.'],
    ['Find a common factor.', 'It has to appear above and below.'],
    ['The first two columns collapse.', 'A square is hiding in the denominator.'],
    ['Work backwards.', 'The unknown c must make the ratio equal one.'],
    ['Now substitute.', 'The numerator and denominator match exactly.'],
    ['Change c by one.', 'All six indices still differ. The equality breaks.'],
    ['A solution needs both.', 'Distinct indices AND equal products.'],
    ['Break either branch.', 'Each test can fail on its own.'],
    ['Recover the parameter.', 'The first entry of F(a) is a.'],
    ['Every a gives a new pair.', 'Injectivity makes the solution set infinite.'],
  ],
  zh: [
    ['一个等式。', '六个不同下标，三个乘积比。'],
    ['找一个公因子。', '它必须在分子、分母各出现一次。'],
    ['前两列合并。', '分母里藏着一个平方。'],
    ['从目标倒推。', '未知数 c 必须让比值等于 1。'],
    ['代入构造。', '分子和分母恰好相等。'],
    ['把 c 加一。', '下标仍互异，等式却失效。'],
    ['一个解要同时满足两点。', '下标互异，并且乘积相等。'],
    ['任意破坏一支。', '两个条件可以分别失败。'],
    ['找回参数。', 'F(a) 左边第一项就是 a。'],
    ['每个 a 都给出新解。', '单射推出解集无限。'],
  ],
};

async function main() {
  const target = process.argv[2] || 'ProofWalk-proof.mp4';
  const lang = process.argv[3] === 'en' ? 'en' : 'zh';
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'proofwalk-proof-reel-'));
  const audio = path.join(folder, 'score.pcm');
  const concat = path.join(folder, 'scenes.txt');
  const browser = await chromium.launch({ executablePath: process.env.PW_BROWSER });
  try {
    fs.writeFileSync(audio, score());
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: 'reduce',
    });
    await page.goto(
      pathToFileURL(path.resolve('docs/index.html')).href +
        '#erdos-397-infinite_solutions?node=identity&lang=' +
        lang +
        '&frame=4'
    );
    await page.evaluate(async () => {
      await document.fonts.ready;
      window.proofCard = async (imageData, title, subtitle, step, total, language) => {
        const image = new Image();
        image.src = 'data:image/png;base64,' + imageData;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = 1080;
        canvas.height = 1920;
        const c = canvas.getContext('2d');
        const backdrop = c.createRadialGradient(825, 720, 40, 650, 870, 1120);
        backdrop.addColorStop(0, '#17273b');
        backdrop.addColorStop(0.55, '#0b1423');
        backdrop.addColorStop(1, '#070b15');
        c.fillStyle = backdrop;
        c.fillRect(0, 0, 1080, 1920);
        for (let i = 0; i < 46; i++) {
          const x = (i * 197 + 73) % 1080,
            y = (i * 331 + 111) % 1920;
          c.fillStyle = i % 4 ? '#93baff22' : '#73f8d333';
          c.beginPath();
          c.arc(x, y, i % 9 === 0 ? 2.4 : 1.1, 0, Math.PI * 2);
          c.fill();
        }
        c.fillStyle = '#73f8d3';
        c.font = '700 39px Manrope, sans-serif';
        c.fillText('∴ ProofWalk', 68, 105);
        c.textAlign = 'right';
        c.fillStyle = '#abbad1';
        c.font = '600 21px Manrope, sans-serif';
        c.fillText('ERDŐS  #397', 1012, 102);
        c.textAlign = 'left';
        c.fillStyle = '#73f8d3';
        c.font = '650 22px Manrope, sans-serif';
        c.fillText(
          language === 'zh' ? '一段可以亲手走完的数学证明' : 'AN INTERACTIVE MATHEMATICAL PROOF',
          72,
          177
        );
        c.fillStyle = '#f0f5ff';
        c.font = language === 'zh' ? '750 65px Manrope, sans-serif' : '750 67px Manrope, sans-serif';
        c.fillText(title, 68, 266, 930);
        c.fillStyle = '#b7c6df';
        c.font = '500 29px Manrope, sans-serif';
        c.fillText(subtitle, 72, 322, 930);

        const maxWidth = 976,
          maxHeight = 1270,
          scale = Math.min(maxWidth / image.width, maxHeight / image.height),
          width = image.width * scale,
          height = image.height * scale,
          x = (1080 - width) / 2,
          y = 365 + (maxHeight - height) / 2;
        c.shadowColor = '#000a';
        c.shadowBlur = 38;
        c.fillStyle = '#0d1524';
        c.beginPath();
        c.roundRect(x - 9, y - 9, width + 18, height + 18, 24);
        c.fill();
        c.shadowBlur = 0;
        c.strokeStyle = '#50617c';
        c.lineWidth = 2;
        c.stroke();
        c.save();
        c.beginPath();
        c.roundRect(x, y, width, height, 16);
        c.clip();
        c.drawImage(image, x, y, width, height);
        c.restore();

        c.fillStyle = '#73f8d3';
        c.font = '700 23px Manrope, sans-serif';
        c.fillText(
          language === 'zh'
            ? '跟随思路  ·  检验论断  ·  阅读 Lean'
            : 'FOLLOW THE IDEA  ·  TEST THE CLAIM  ·  OPEN LEAN',
          70,
          1782
        );
        c.fillStyle = '#aebed5';
        c.font = '500 22px Manrope, sans-serif';
        c.fillText('github.com/AI4Anything-Lab/ProofWalk', 70, 1832);
        c.textAlign = 'right';
        c.fillStyle = '#c4b3ff';
        c.fillText(String(step).padStart(2, '0') + ' / ' + total, 1010, 1832);
        return canvas.toDataURL('image/jpeg', 0.95).slice('data:image/jpeg;base64,'.length);
      };
    });
    const player = page.locator('#visual-proof');
    const steps = [];
    const capture = async () => {
      const shot = await player.screenshot({ type: 'png', animations: 'disabled' });
      steps.push(shot.toString('base64'));
    };
    const click = (selector) => page.locator(selector).click();
    const choose = (key, value) => click(`#visual-proof [data-set="${key}"][data-value="${value}"]`);
    const settle = () => page.waitForTimeout(180);

    await capture();
    await choose('match', 1);
    await capture();
    await choose('match', 2);
    await capture();
    await click('#proof-next');
    await capture();
    await click('#proof-next');
    await capture();
    await choose('bump', 1);
    await capture();
    await click('#proof-next');
    await capture();
    await choose('test', 1);
    await capture();
    await choose('test', 2);
    await capture();
    await click('#proof-next');
    await capture();
    await click('#proof-next');
    await capture();
    await settle();

    const lines = [];
    const duration = 18 / steps.length;
    for (let i = 0; i < steps.length; i++) {
      const [title, subtitle] = captions[lang][Math.min(i, captions[lang].length - 1)];
      const jpeg = await page.evaluate(
        ({ image, title, subtitle, step, total, language }) =>
          window.proofCard(image, title, subtitle, step, total, language),
        { image: steps[i], title, subtitle, step: i + 1, total: steps.length, language: lang }
      );
      const file = path.join(folder, String(i).padStart(2, '0') + '.jpg');
      fs.writeFileSync(file, Buffer.from(jpeg, 'base64'));
      lines.push(`file '${file}'\nduration ${duration.toFixed(6)}`);
    }
    lines.push(`file '${path.join(folder, String(steps.length - 1).padStart(2, '0') + '.jpg')}'`);
    fs.writeFileSync(concat, lines.join('\n') + '\n');
    const args = [
      '-loglevel',
      'error',
      '-y',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      concat,
      '-f',
      's16le',
      '-ar',
      String(rate),
      '-ac',
      '2',
      '-i',
      audio,
      '-t',
      '18',
      '-r',
      String(fps),
      '-c:v',
      'libx264',
      '-crf',
      '17',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-movflags',
      '+faststart',
      target,
    ];
    const ff = spawn(process.env.FFMPEG || 'ffmpeg', args, { stdio: 'inherit' });
    const [code] = await new Promise((resolve, reject) => {
      ff.once('error', reject);
      ff.once('close', (value) => resolve([value]));
    });
    if (code) throw new Error('FFmpeg exited ' + code);
    console.log('Saved ' + target + ' from ' + steps.length + ' proof states');
  } finally {
    await browser.close();
    fs.rmSync(folder, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
