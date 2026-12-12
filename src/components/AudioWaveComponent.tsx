import React, { useEffect, useRef, useState } from 'react';
import { WaveSurfer } from 'wavesurfer-react/dist/utils/createWavesurfer';
import { AudioManager } from '../AudioManager';

interface WaveformProps {
  audioUrl: string;
  soundManager: AudioManager;
  studio?: boolean;
}

const AudioWaveComponent = React.forwardRef<WaveSurfer | null, WaveformProps>(
  ({ audioUrl, soundManager, studio = false }, ref) => {
    const wavesurferRef = useRef<WaveSurfer | null>(null);
    let [songs, setSongs] = useState(soundManager.getSongs());
    let [currentSong, setCurrentSong] = useState(soundManager.getCurrentSongIndex());

    useEffect(() => {
      const update = () => {
        setSongs(soundManager.getSongs());
        setCurrentSong(soundManager.getCurrentSongIndex());
      };
      soundManager.addListener(update);
      return () => soundManager.removeListener(update);
    }, [soundManager]);

    useEffect(() => {
      const wavesurfer = WaveSurfer.create({
        container: '#waveform',
        backend: 'WebAudio',
        waveColor: '#B01EB0',
        progressColor: studio ? '#ead3f2' : '#0B060E',
        cursorColor: '#F5F5F5',
        cursorWidth: 3,
        fillParent: true,
      });

      wavesurfer.load(audioUrl);

      wavesurferRef.current = wavesurfer;

      return () => {
        if (wavesurferRef.current) {
          wavesurferRef.current.destroy();
        }
      };
    }, [audioUrl, studio]);

    // Assign the handlePlay function to the ref
    useEffect(() => {
      if (ref) {
        if (typeof ref === 'function') {
          ref(wavesurferRef.current);
        } else {
          ref.current = wavesurferRef.current;
        }
      }
    }, [ref]);

    const changeSong = (index: number) => {
      soundManager.setCurrentSongIndex(index);
      wavesurferRef.current?.load("assets/sounds/" + soundManager.getCurrentSong());
    };

    return (
      <div className={studio ? "studio-wave" : undefined} style={{ marginTop: '10px', background: '#f5f5f51f', padding: "10px", borderRadius: '20px', position: "relative", zIndex: 1 }}>
        <div id="waveform">
        </div>
        <div className='trackNumbers' style={{ position: "relative" }}>
          {songs.map((song: { name: string; shortName?: string }, index: number) => studio ? (
            <button type="button" key={index} className={index === currentSong ? 'selected' : ''}
              aria-pressed={index === currentSong} onClick={() => changeSong(index)}>
              {song.shortName || song.name}
            </button>
          ) : (
            <div
              key={index}
              className={`trackNumber ${index === currentSong ? 'currentTrack' : ''}`}
              onClick={() => changeSong(index)}
              style={{ position: "relative" }}>
              {songs.length == 1 ? (songs[index].shortName ? songs[index].shortName : songs[index].name) : index + 1}
            </div>
          ))}
        </div>
      </div>
    );
  }
);

export default AudioWaveComponent;
