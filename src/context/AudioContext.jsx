import { useCallback, useEffect, useMemo, useState } from 'react';
import { AudioContext } from '@/context/contextInstances';
import { audioManager } from '@/lib/audio/audioManager';

/**
 * Global audio provider synchronizing React consumers with the Howler-backed
 * `audioManager` without triggering React state updates on high-frequency UI sounds.
 */
export function AudioProvider({ children }) {
  const [snapshot, setSnapshot] = useState(() => audioManager.getSnapshot());

  useEffect(() => {
    const unsubscribe = audioManager.subscribe((nextSnap) => {
      setSnapshot(nextSnap);
    });
    return () => {
      unsubscribe();
    };
  }, []);

  const playSound = useCallback((effectName) => {
    return audioManager.playSound(effectName);
  }, []);

  const playMusic = useCallback((options) => {
    return audioManager.playMusic(options);
  }, []);

  const pauseMusic = useCallback((options) => {
    return audioManager.pauseMusic(options);
  }, []);

  const resumeMusic = useCallback(() => {
    return audioManager.resumeMusic();
  }, []);

  const toggleMusic = useCallback(() => {
    return audioManager.toggleMusic();
  }, []);

  const enableSound = useCallback(() => {
    return audioManager.enableSound();
  }, []);

  const setMusicEnabled = useCallback((enabled) => {
    audioManager.setMusicEnabled(enabled);
  }, []);

  const setEffectsEnabled = useCallback((enabled) => {
    audioManager.setEffectsEnabled(enabled);
  }, []);

  const setMusicVolume = useCallback((value) => {
    audioManager.setMusicVolume(value);
  }, []);

  const setEffectsVolume = useCallback((value) => {
    audioManager.setEffectsVolume(value);
  }, []);

  const setMasterVolume = useCallback((value) => {
    audioManager.setMasterVolume(value);
  }, []);

  const resetPreferences = useCallback(() => {
    audioManager.resetPreferences();
  }, []);

  const playPreview = useCallback((trackId, options) => {
    return audioManager.playPreview(trackId, options);
  }, []);

  const pausePreview = useCallback((options) => {
    return audioManager.pausePreview(options);
  }, []);

  const stopPreview = useCallback((options) => {
    return audioManager.stopPreview(options);
  }, []);

  const seekPreview = useCallback((ratio) => {
    return audioManager.seekPreview(ratio);
  }, []);

  const value = useMemo(
    () => ({
      preferences: snapshot.preferences,
      musicEnabled: snapshot.preferences.musicEnabled,
      effectsEnabled: snapshot.preferences.effectsEnabled,
      musicVolume: snapshot.preferences.musicVolume,
      effectsVolume: snapshot.preferences.effectsVolume,
      masterVolume: snapshot.preferences.masterVolume,
      musicPlaying: snapshot.musicPlaying,
      hasUserGesture: snapshot.hasUserGesture,
      hasMusicAsset: snapshot.hasMusicAsset,
      effectiveMusicVolume: snapshot.effectiveMusicVolume,
      effectiveEffectsVolume: snapshot.effectiveEffectsVolume,
      registeredEffects: snapshot.registeredEffects,
      activePreviewId: snapshot.activePreviewId,
      previewPlaying: snapshot.previewPlaying,
      previewProgress: snapshot.previewProgress,
      previewDuration: snapshot.previewDuration,
      availablePreviewAssets: snapshot.availablePreviewAssets,
      enableSound,
      playSound,
      playMusic,
      pauseMusic,
      resumeMusic,
      toggleMusic,
      setMusicEnabled,
      setEffectsEnabled,
      setMusicVolume,
      setEffectsVolume,
      setMasterVolume,
      resetPreferences,
      playPreview,
      pausePreview,
      stopPreview,
      seekPreview,
    }),
    [
      snapshot,
      enableSound,
      playSound,
      playMusic,
      pauseMusic,
      resumeMusic,
      toggleMusic,
      setMusicEnabled,
      setEffectsEnabled,
      setMusicVolume,
      setEffectsVolume,
      setMasterVolume,
      resetPreferences,
      playPreview,
      pausePreview,
      stopPreview,
      seekPreview,
    ]
  );

  return <AudioContext.Provider value={value}>{children}</AudioContext.Provider>;
}
