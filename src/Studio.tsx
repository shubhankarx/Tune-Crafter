import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FiCamera, FiChevronRight, FiMic, FiPause, FiPlay, FiSkipBack, FiSkipForward, FiSliders, FiVolume2 } from 'react-icons/fi';
import WaveSurfer from 'wavesurfer.js';
import { AudioManager } from './AudioManager';
import AudioWaveComponent from './components/AudioWaveComponent';
import GestureComponent from './components/GestureComponent';
import SpeechComponent from './components/SpeechComponent';
import SideBar from './components/SideBar';
import Appearance, { readAppearance } from './components/Appearance';
import TrackSpectrum from './components/TrackSpectrum';

function clock(seconds: number) {
  const whole = Math.floor(seconds || 0);
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}

export default function Studio() {
  const [appearance, setAppearance] = useState(readAppearance);
  const [manager] = useState(() => new AudioManager(null));
  const [wave, setWave] = useState<WaveSurfer | null>(null);
  const [track, setTrack] = useState('Original Track');
  const [buffer, setBuffer] = useState<AudioBuffer | null>(null);
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(1);
  const [audioError, setAudioError] = useState('');
  const [voice, setVoice] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState('');
  const [camera, setCamera] = useState<'off' | 'requesting' | 'on'>('off');
  const [cameraMessage, setCameraMessage] = useState('');
  const [cameraUsed, setCameraUsed] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const cameraRequest = useRef(0);
  const voiceSupported = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
  const cameraSupported = !!navigator.mediaDevices?.getUserMedia;

  useEffect(() => {
    if (!wave) return;
    manager.setWaveform(wave);
    const ready = () => {
      const decoded = 'buffer' in wave.backend && wave.backend.buffer;
      setBuffer(decoded instanceof AudioBuffer ? decoded : null);
      setPosition(Math.floor(wave.getCurrentTime()));
      setAudioError('');
    };
    const change = () => {
      const song = manager.getSongs()[manager.getCurrentSongIndex()];
      setTrack(song.shortName || song.name);
      setBuffer(null);
      setPosition(0);
      setAudioError('');
    };
    const update = () => setPosition(Math.floor(wave.getCurrentTime()));
    manager.addListener(change);
    const events = [
      wave.on('ready', ready), wave.on('play', () => setPlaying(true)),
      wave.on('pause', () => setPlaying(false)), wave.on('finish', () => setPlaying(false)),
      wave.on('seek', update), wave.on('audioprocess', update),
      wave.on('volume', () => setVolume(wave.getVolume())),
      wave.on('error', () => setAudioError('Audio could not load. Select the track to retry.'))
    ];
    if (wave.isReady) ready();
    return () => {
      manager.removeListener(change);
      manager.setWaveform(null);
      events.forEach(event => wave.un(event.name, event.callback));
    };
  }, [manager, wave]);

  useEffect(() => () => {
    cameraRequest.current++;
    stream.current?.getTracks().forEach(t => t.stop());
  }, []);

  async function toggleCamera() {
    if (camera === 'on') {
      stream.current?.getTracks().forEach(t => t.stop());
      stream.current = null;
      if (video.current) video.current.srcObject = null;
      setCamera('off');
      return;
    }
    const request = ++cameraRequest.current;
    setCamera('requesting');
    setCameraMessage('');
    try {
      const media = await navigator.mediaDevices.getUserMedia({ video: true });
      if (!video.current || request !== cameraRequest.current) {
        media.getTracks().forEach(t => t.stop());
        return;
      }
      stream.current = media;
      video.current.srcObject = media;
      setCameraUsed(true);
      setCamera('on');
    } catch (error) {
      if (request !== cameraRequest.current) return;
      setCamera('off');
      setCameraMessage(error instanceof DOMException && error.name === 'NotAllowedError'
        ? 'Camera access was denied. Allow it in your browser to use gestures.'
        : 'Camera unavailable. Check the device and try again.');
    }
  }

  const voiceStopped = useCallback((message: string) => {
    setVoice(false);
    if (message) setVoiceMessage(message);
  }, []);

  function skip(step: number) {
    const count = manager.getSongs().length;
    manager.setCurrentSongIndex((manager.getCurrentSongIndex() + step + count) % count);
    const path = 'assets/sounds/' + manager.getCurrentSong();
    if (playing) manager.newTrack();
    else wave?.load(path);
  }

  const duration = buffer?.duration || 0;
  return <div className="studio-shell" data-palette={appearance.palette} data-background={appearance.background}>
    <main className="studio-main">
      <header className="studio-header"><span className="studio-brand"><FiSliders aria-hidden="true" />Tune Crafter</span>
        <nav aria-label="Studio options"><Appearance choice={appearance} onChange={setAppearance} /><a href="?view=original">Original interface <FiChevronRight aria-hidden="true" /></a></nav></header>
      <div className="waveForm"><AudioWaveComponent studio ref={setWave} audioUrl="assets/sounds/audio.mp3" soundManager={manager} /></div>
      <div className="studio-content">
        <section className="studio-card playback" aria-label="Audio player">
          <div className="transport">
            <div className="track-name"><img src="logo.jpeg" alt="" width="68" height="68" />
              <div><span className="field-label">Now playing</span><h1>{track}</h1></div>
            </div>
            <div className="playback-actions">
              <div className="transport-buttons">
                <button aria-label="Previous track" disabled={!wave} onClick={() => skip(-1)}><FiSkipBack /></button>
                <button className="play-button" disabled={!buffer} aria-label={playing ? 'Pause' : 'Play'} onClick={() => wave?.playPause()}>{playing ? <FiPause /> : <FiPlay />}</button>
                <button aria-label="Next track" disabled={!wave} onClick={() => skip(1)}><FiSkipForward /></button>
              </div>
              <label className="volume-slider"><FiVolume2 aria-hidden="true" /><input type="range" aria-label="Volume" min="0" max="1" step=".01" value={volume} onChange={e => wave?.setVolume(Number(e.target.value))} /></label>
            </div>
            <label className="seek-slider"><span>{clock(position)}</span><input type="range" aria-label="Playback position" min="0" max={duration || 1} step="1" disabled={!buffer} value={Math.min(position, duration)} onChange={e => wave?.setCurrentTime(Number(e.target.value))} /><span>{clock(duration)}</span></label>
            {audioError && <p role="status">{audioError}</p>}
          </div>
          <TrackSpectrum wave={wave} buffer={buffer} playing={playing} />
        </section>
        <section className="studio-card inputs"><h2>Input controls</h2>
          <div className="input-row"><span className="input-icon"><FiCamera /></span>
            <div className="input-copy"><h3>Hand gestures</h3><p>{cameraMessage || (!cameraSupported ? 'Camera input is unavailable in this browser.' : camera === 'requesting' ? 'Waiting for camera permission…' : camera === 'on' ? 'Show one hand in the camera frame.' : 'Use your camera to control the track with one hand.')}</p></div>
            <button className="switch" aria-label={camera === 'on' ? 'Disable camera' : 'Enable camera'} aria-pressed={camera === 'on'} disabled={!cameraSupported || camera === 'requesting' || !wave} onClick={toggleCamera}><i /></button>
          </div>
          <div className="camera-preview" hidden={camera !== 'on'}><video ref={video} id="webcam" autoPlay muted playsInline /></div>
          <div className="input-row"><span className="input-icon"><FiMic /></span>
            <div className="input-copy"><h3>Voice commands</h3><p>{voiceMessage || (voiceSupported ? 'Say “play”, “pause”, “repeat”, or “next”.' : 'Voice recognition is unavailable in this browser.')}</p></div>
            <button className="switch" aria-label={voice ? 'Disable voice' : 'Enable voice'} aria-pressed={voice} disabled={!voiceSupported || !wave} onClick={() => { setVoiceMessage(''); setVoice(!voice); }}><i /></button>
          </div>
          {voice && <SpeechComponent waveform={wave} soundManager={manager} onStopped={voiceStopped} />}
          <SideBar studio />
        </section>
        <section className="studio-card advanced" aria-label="Gesture tools">
          <GestureComponent studio cameraActive={camera === 'on'} video={cameraUsed ? video.current : null} waveform={wave} soundManager={manager} />
        </section>
        <footer><a href="https://www.linkedin.com/in/alecava/">Alessandro Cavallotti</a> <span>·</span> <a href="https://www.linkedin.com/in/matteo-fornara-756994210/">Matteo Fornara</a> <span>·</span> <a href="https://www.linkedin.com/in/shubhankars/">Shubhankar</a></footer>
      </div>
    </main>
  </div>;
}
