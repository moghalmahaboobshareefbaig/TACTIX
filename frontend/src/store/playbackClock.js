// High-frequency mutable clock read directly inside React Three Fiber useFrame loops
// so 60 FPS animations never trigger 60 Hz React state re-renders.
export const playbackClock = {
  progress: 0,
  speed: 1,
};
