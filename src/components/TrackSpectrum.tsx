import React, { useEffect, useRef } from 'react';
import WaveSurfer from 'wavesurfer.js';

const frequencies = Array.from({ length: 36 }, (_, i) => 45 * Math.pow(320, i / 35));

// Sample short windows throughout the track for a still overview when playback is paused.
function overview(buffer: AudioBuffer) {
  const samples = buffer.getChannelData(0);
  const size = 2048;
  const window = Float32Array.from({ length: size }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / (size - 1)));
  return frequencies.map(hz => {
    const coefficient = 2 * Math.cos(2 * Math.PI * hz / buffer.sampleRate);
    let power = 0;
    for (let section = 1; section <= 16; section++) {
      const offset = Math.max(0, Math.floor((samples.length - size) * section / 17));
      let recent = 0, previous = 0;
      for (let i = 0; i < size; i++) {
        const next = (samples[offset + i] || 0) * window[i] + coefficient * recent - previous;
        previous = recent;
        recent = next;
      }
      power += recent * recent + previous * previous - coefficient * recent * previous;
    }
    return 10 * Math.log10(Math.max(1e-10, power / (size * size)));
  });
}

export default function TrackSpectrum({ wave, playing, buffer }: {
  wave: WaveSurfer | null; playing: boolean; buffer: AudioBuffer | null;
}) {
  const chart = useRef<HTMLDivElement>(null);
  const still = React.useMemo(() => buffer ? overview(buffer) : [], [buffer]);
  useEffect(() => {
    if (!chart.current) return;
    const bars = Array.from(chart.current.children) as HTMLElement[];
    function paint(values: number[]) {
      bars.forEach((bar, i) => {
        const level = Math.min(1, Math.max(.025, ((values[i] ?? -78) + 78) / 72));
        bar.style.transform = 'scaleY(' + level + ')';
      });
    }
    paint(still);
    const analyser = (wave?.backend as { analyser?: AnalyserNode } | undefined)?.analyser;
    if (!analyser || !playing) return;
    const data = new Float32Array(analyser.frequencyBinCount);
    const bins = frequencies.map(hz => Math.min(data.length - 1, Math.round(hz * analyser.fftSize / analyser.context.sampleRate)));
    let frame = 0, last = -1000;
    const interval = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 200 : 40;
    const draw = (now: number) => {
      if (now - last >= interval) {
        analyser.getFloatFrequencyData(data);
        paint(bins.map(index => data[index]));
        last = now;
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [wave, playing, still]);
  return <section className="spectrum" aria-label="Frequency spectrum">
    <div className="spectrum-heading"><h2>Frequency spectrum</h2><span>{playing ? 'Live' : 'Track overview'}</span></div>
    <div className="spectrum-bars" ref={chart} role="img" aria-label={playing ? 'Live sound levels from bass to treble' : 'Average sound levels from bass to treble'}>
      {frequencies.map(hz => <i key={hz} />)}
    </div>
    <div className="spectrum-scale" aria-hidden="true"><span>45 Hz</span><span>800 Hz</span><span>14 kHz</span></div>
  </section>;
}
