// An original 18-second stereo cue. All instruments are synthesized here.
// Accents follow the zero crossings, the broken pairing and the two new vertices.
const rate = 48000;
function score() {
  const duration = 18;
  const track = new Float32Array(rate * duration * 2);
  const tau = Math.PI * 2;
  const { sin, exp, cos, PI } = Math;
  function voice(when, note, level, pan, length, kind) {
    const start = Math.round(when * rate),
      hz = 440 * 2 ** ((note - 69) / 12);
    const L = level * cos(((pan + 1) * PI) / 4),
      R = level * sin(((pan + 1) * PI) / 4);
    const count = Math.min(rate * length, track.length / 2 - start);
    for (let i = 0; i < count; i++) {
      const t = i / rate,
        a = t / length,
        phase = tau * t * hz;
      let value;
      if (kind === 'pad') {
        value =
          sin(PI * a) ** 2 * (0.62 * sin(phase) + 0.38 * sin(phase * 1.004) + 0.19 * sin(phase * 2.001));
      } else if (kind === 'pulse') {
        value = (1 - exp(-t * 550)) * exp(-a * 8) * sin(phase + 4 * (1 - exp(-t * 70)));
      } else {
        value =
          (1 - exp(-t * 150)) *
          exp(-a * 5.5) *
          (sin(phase) + 0.31 * exp(-t * 5) * sin(phase * 2.005) + 0.21 * exp(-t * 9) * sin(phase * 3.96));
      }
      value *= Math.min(1, (count - i) / (rate * 0.02));
      track[2 * (start + i)] += L * value;
      track[2 * (start + i) + 1] += R * value;
    }
  }
  // Each two-second bar has a sustained chord and a quieter repeating figure.
  const chords = [
    [38, 57, 64, 66],
    [35, 54, 62, 69],
    [31, 50, 59, 66],
    [33, 52, 59, 62],
    [35, 54, 61, 65],
    [38, 57, 62, 66],
    [31, 50, 59, 66],
    [33, 52, 61, 71],
    [38, 54, 62, 69],
  ];
  chords.forEach((chord, i) => {
    const start = 2 * i;
    chord.forEach((n, k) => voice(start, n, k ? 0.096 : 0.21, [0, -0.53, 0.48, 0.13][k], 2.8, 'pad'));
    for (const beat of [0, 1, 1.75])
      voice(start + beat, chord[0], beat === 0 ? 0.215 : 0.103, 0, 0.46, 'pulse');
    [1, 3, 2, 3, 1, 2].forEach((k, j) => {
      if (i < 3 && j % 2) return;
      voice(
        start + [0, 0.375, 0.75, 1, 1.375, 1.75][j],
        chord[k] + (j % 2 ? 12 : 0),
        j % 2 ? 0.044 : 0.067,
        j % 2 ? 0.54 : -0.47,
        1.65,
        'bell'
      );
    });
  });
  [
    [0, 74],
    [1.9, 78],
    [3.9, 81],
    [5.9, 83],
    [6.35, 76],
    [8.21, 77],
    [8.27, 71],
    [10.46, 74],
    [10.52, 81],
    [12, 79],
    [13.7, 81],
    [15.4, 85],
    [16, 86],
    [16.5, 81],
  ].forEach(([time, n], i) => {
    voice(time, n, 0.153, 0, 2.65, 'bell');
    voice(time + 0.24, n, 0.05, i % 2 ? -0.72 : 0.72, 2, 'bell');
  });
  const samples = Buffer.alloc(track.length * 2);
  for (let i = 0; i < track.length; i++) {
    const fade = Math.min(1, (track.length - i) / (2 * rate * 0.85));
    samples.writeInt16LE(Math.round(29000 * fade * Math.tanh(1.7 * track[i])), i * 2);
  }
  return samples;
}
module.exports = { score, rate };
