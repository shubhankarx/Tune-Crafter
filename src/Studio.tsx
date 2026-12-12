import React, { CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import { FiCamera, FiDisc, FiChevronRight, FiMic, FiPause, FiPlay, FiSkipBack, FiSkipForward, FiSliders, FiVolume2 } from 'react-icons/fi';
import WaveSurfer from 'wavesurfer.js';
import { AudioManager } from './AudioManager';
import AudioWaveComponent from './components/AudioWaveComponent';
import GestureComponent from './components/GestureComponent';
import SpeechComponent from './components/SpeechComponent';
import SideBar from './components/SideBar';
import Appearance, { AppearanceChoice, readAppearance, rememberAppearance } from './components/Appearance';
import { eras, eraImage } from './eras';
import TrackSpectrum from './components/TrackSpectrum';

function clock(seconds: number) {
  const whole = Math.floor(seconds || 0);
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}

export default function Studio() {
  const [appearance, setAppearance] = useState(readAppearance);
  const [gallery, setGallery] = useState(() => new URLSearchParams(window.location.search).get('art') === 'gallery');
  const era = eras.find(item => item.year === appearance.era)!;
  const theme = appearance.palette === 'Match era' ? era : appearance.palette === 'Light'
    ? { base: '#e9eaeb', surface: '#ffffff', ink: '#202124', muted: '#53575c', accent: '#245989', onAccent: '#ffffff', dark: false }
    : { base: '#161719', surface: '#242629', ink: '#f5f6f7', muted: '#c0c3c8', accent: '#dde1e8', onAccent: '#222427', dark: true };
  const colors = { '--base': theme.base, '--surface': theme.surface, '--ink': theme.ink,
    '--muted': theme.muted, '--accent': theme.accent, '--on-accent': theme.onAccent,
    '--era-image': 'url("' + eraImage(era) + '")', colorScheme: theme.dark ? 'dark' : 'light' } as CSSProperties;
  function chooseAppearance(choice: AppearanceChoice) {
    setAppearance(choice);
    rememberAppearance(choice);
    const url = new URL(window.location.href);
    url.searchParams.set('era', choice.era);
    window.history.replaceState(null, '', url);
  }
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

  useEffect(() => {
    if (!wave || !buffer) return;
    wave.setWaveColor(theme.accent);
    wave.setProgressColor(theme.ink);
    wave.setCursorColor(theme.ink);
  }, [wave, buffer, theme.accent, theme.ink]);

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
  return <div className="studio-shell" style={colors} data-era={era.year} data-palette={appearance.palette} data-background={appearance.background}>
    <main className="studio-main">
      <header className="studio-header"><span className="studio-brand"><FiSliders aria-hidden="true" />Tune Crafter</span>
        <nav aria-label="Studio options"><Appearance choice={appearance} onChange={chooseAppearance} /><a href="?view=original">Original interface <FiChevronRight aria-hidden="true" /></a></nav></header>
      <div className="waveForm"><AudioWaveComponent studio ref={setWave} audioUrl="assets/sounds/audio.mp3" soundManager={manager} /></div>
      <section className="era-strip" aria-label="Music era settings">
        <label className="era-control">
          <span>Listening era</span>
          <select aria-label="Listening era" value={era.year} onChange={e => chooseAppearance({ ...appearance, era: e.target.value })}>
            {eras.map(item => <option key={item.year} value={item.year}>{item.year} · {item.title}{['2030s', '2099'].includes(item.year) ? ' (imagined)' : ''}</option>)}
          </select>
        </label>
        <button type="button" aria-expanded={gallery} aria-controls="era-gallery" onClick={() => {
          const url = new URL(window.location.href);
          if (gallery) url.searchParams.delete('art'); else url.searchParams.set('art', 'gallery');
          window.history.replaceState(null, '', url);
          setGallery(!gallery);
        }}>{gallery ? 'Close artwork' : 'View artwork'}</button>
      </section>
      {gallery && <section className="era-stage" id="era-gallery" aria-label="Era artwork">
        <div className="era-art">
          <img key={era.year} className="era-photo" src={eraImage(era)} alt={era.alt} />
          <div className="era-caption">
            <span className="era-date">{era.year}{['2030s', '2099'].includes(era.year) && ' · Imagined future'}</span>
            <h2>{era.title}</h2><p>{era.caption}</p>
          </div>
        </div>
        <nav className="era-years" aria-label="Choose a music era">
          {eras.map(item => <button key={item.year} aria-pressed={era.year === item.year}
            onClick={() => chooseAppearance({ ...appearance, era: item.year })}>{item.year}</button>)}
        </nav>
      </section>}
      <div className="studio-content">
        <section className="studio-card playback" aria-label="Audio player">
          <div className="transport">
            <div className="track-name"><span className="track-icon"><FiDisc aria-hidden="true" /></span>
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
