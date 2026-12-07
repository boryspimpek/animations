// Zrzut ekranu (PNG) i nagrywanie canvasa do WebM.

function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const stamp = () => new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

export function screenshot(canvas, name) {
  canvas.toBlob((b) => download(b, `${name}-${stamp()}.png`), 'image/png');
}

let recorder = null;

export function toggleRecording(canvas, name) {
  if (recorder) {
    recorder.stop();
    return;
  }
  const stream = canvas.captureStream(60);
  const mime = ['video/webm;codecs=vp9', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m));
  const chunks = [];
  recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 12_000_000 });
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  recorder.onstop = () => {
    download(new Blob(chunks, { type: 'video/webm' }), `${name}-${stamp()}.webm`);
    recorder = null;
    document.body.classList.remove('recording');
  };
  recorder.start();
  document.body.classList.add('recording');
}

export const isRecording = () => !!recorder;
