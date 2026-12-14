"use client";
import { useState, useEffect, useRef } from "react";
import { Volume2, VolumeX } from "lucide-react";
// Mix levels. The sea is an ambient bed kept well below the foreground sounds.
const LEVEL = {
  master: 0.9,
  sea: 0.28,
  seaDucked: 0.1,
  engine: 0.5,
  step: 0.32,
};
export default function SoundButton({ state }) {
  const [playing, setPlaying] = useState(false);
  const audio = useRef(null);
  useEffect(
    () => () => {
      const s = state.current;
      s.engine?.(false, 0);
      delete s.engine;
      delete s.step;
      delete s.chime;
      audio.current?.close();
    },
    [],
  );
  function build() {
    const a = new AudioContext(),
      master = a.createGain();
    master.gain.value = LEVEL.master;
    master.connect(a.destination);
    // Ocean: low-passed noise with a slow swell, routed through its own fader.
    const buffer = a.createBuffer(1, a.sampleRate * 6, a.sampleRate),
      samples = buffer.getChannelData(0);
    let value = 0;
    for (let i = 0; i < samples.length; i++) {
      value = 0.97 * value + 0.03 * (Math.random() * 2 - 1);
      samples[i] =
        value * (0.55 + 0.45 * Math.sin((i / samples.length) * 2 * Math.PI));
    }
    const sea = a.createBufferSource(),
      seaFilter = a.createBiquadFilter(),
      seaGain = a.createGain();
    sea.buffer = buffer;
    sea.loop = true;
    seaFilter.type = "lowpass";
    seaFilter.frequency.value = 650;
    seaGain.gain.value = LEVEL.sea;
    sea.connect(seaFilter).connect(seaGain).connect(master);
    sea.start();
    const duck = (to) => seaGain.gain.setTargetAtTime(to, a.currentTime, 0.35);
    // A four-stroke single fires once per two crankshaft revolutions.
    const cycle = a.createBuffer(
      1,
      Math.round(a.sampleRate * 0.125),
      a.sampleRate,
    );
    const wave = cycle.getChannelData(0);
    for (let i = 0; i < wave.length; i++) {
      const t = i / a.sampleRate;
      wave[i] =
        (1 - Math.exp(-t * 720)) *
        Math.exp(-t * 41) *
        (Math.sin(2 * Math.PI * (52 * t + 0.55 * (1 - Math.exp(-t * 62)))) +
          0.24 * Math.sin(2 * Math.PI * 108 * t) +
          // Upper harmonics keep the thump audible on laptop and phone speakers.
          0.42 * Math.sin(2 * Math.PI * 164 * t) +
          0.22 * Math.exp(-t * 70) * Math.sin(2 * Math.PI * 330 * t)) *
        Math.min(1, (wave.length - i) / 100);
    }
    let voice;
    const s = state.current;
    s.engine = (running, speed) => {
      if (running && !voice) {
        const pulse = a.createBufferSource(),
          gain = a.createGain();
        pulse.buffer = cycle;
        pulse.loop = true;
        pulse.playbackRate.value = 0.65;
        gain.gain.value = 0;
        gain.gain.linearRampToValueAtTime(LEVEL.engine, a.currentTime + 0.09);
        pulse.connect(gain).connect(master);
        pulse.onended = () => {
          pulse.disconnect();
          gain.disconnect();
        };
        pulse.start();
        voice = { pulse, gain };
        duck(LEVEL.seaDucked);
      }
      if (!voice) return;
      if (running)
        voice.pulse.playbackRate.setTargetAtTime(
          1 + speed * 0.24,
          a.currentTime,
          0.15,
        );
      else {
        voice.gain.gain.cancelScheduledValues(a.currentTime);
        voice.gain.gain.setValueAtTime(voice.gain.gain.value, a.currentTime);
        voice.gain.gain.linearRampToValueAtTime(0, a.currentTime + 0.12);
        voice.pulse.stop(a.currentTime + 0.13);
        voice = null;
        duck(LEVEL.sea);
      }
    };
    // Footstep: a short, band-passed scuff on sand or paving.
    const scuff = a.createBuffer(
        1,
        Math.round(a.sampleRate * 0.09),
        a.sampleRate,
      ),
      grain = scuff.getChannelData(0);
    for (let i = 0; i < grain.length; i++)
      grain[i] =
        (Math.random() * 2 - 1) * Math.exp(-i / (a.sampleRate * 0.018));
    s.step = (strength = 1) => {
      if (a.state !== "running") return;
      const src = a.createBufferSource(),
        band = a.createBiquadFilter(),
        gain = a.createGain();
      src.buffer = scuff;
      src.playbackRate.value = 0.85 + Math.random() * 0.3;
      band.type = "bandpass";
      band.frequency.value = 900 + Math.random() * 500;
      band.Q.value = 0.8;
      gain.gain.value = LEVEL.step * strength;
      src.connect(band).connect(gain).connect(master);
      src.start();
    };
    // Two soft bell tones when a door opens.
    s.chime = () => {
      if (a.state !== "running") return;
      [784, 1175].forEach((f, k) => {
        const o = a.createOscillator(),
          g = a.createGain(),
          t = a.currentTime + k * 0.11;
        o.type = "sine";
        o.frequency.value = f;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.16, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
        o.connect(g).connect(master);
        o.start(t);
        o.stop(t + 0.95);
      });
    };
    return a;
  }
  useEffect(() => {
    const pause = () => audio.current?.suspend();
    const resume = () => {
      if (playing && !document.hidden) audio.current?.resume();
    };
    const sync = () => (document.hidden ? pause() : resume());
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pagehide", pause);
    window.addEventListener("pageshow", resume);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pagehide", pause);
      window.removeEventListener("pageshow", resume);
    };
  }, [playing]);
  async function toggle() {
    if (!audio.current) audio.current = build();
    if (playing) await audio.current.suspend();
    else await audio.current.resume();
    setPlaying(!playing);
  }
  return (
    <button
      className="round"
      aria-label={playing ? "Mute sounds" : "Play sounds"}
      title={playing ? "Mute sounds" : "Play sounds"}
      onClick={toggle}
    >
      {playing ? <Volume2 size={18} /> : <VolumeX size={18} />}
    </button>
  );
}
