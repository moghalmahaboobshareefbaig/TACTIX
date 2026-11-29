import React, { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Pause, Play, RotateCcw, Video } from "lucide-react";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function PitchLine({ position, size }) {
  return (
    <mesh position={position}>
      <boxGeometry args={[size[0], 0.012, size[1]]} />
      <meshBasicMaterial color="#c7f9d4" transparent opacity={0.45} />
    </mesh>
  );
}

function Pitch() {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <planeGeometry args={[9, 7]} />
        <meshStandardMaterial color="#14532d" roughness={1} />
      </mesh>
      <PitchLine position={[0, 0, -2.9]} size={[8.4, 0.012]} />
      <PitchLine position={[0, 0, 2.9]} size={[8.4, 0.012]} />
      <PitchLine position={[-4.2, 0, 0]} size={[0.012, 5.8]} />
      <PitchLine position={[4.2, 0, 0]} size={[0.012, 5.8]} />
      <PitchLine position={[0, 0.005, 0]} size={[0.012, 5.8]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
        <torusGeometry args={[0.78, 0.012, 6, 48]} />
        <meshBasicMaterial color="#c7f9d4" transparent opacity={0.45} />
      </mesh>
      <PitchLine position={[-3.2, 0.01, -1.25]} size={[2, 0.012]} />
      <PitchLine position={[-3.2, 0.01, 1.25]} size={[2, 0.012]} />
      <PitchLine position={[-2.2, 0.01, 0]} size={[0.012, 2.5]} />
      <PitchLine position={[3.2, 0.01, -1.25]} size={[2, 0.012]} />
      <PitchLine position={[3.2, 0.01, 1.25]} size={[2, 0.012]} />
      <PitchLine position={[2.2, 0.01, 0]} size={[0.012, 2.5]} />
      <PitchLine position={[-3.825, 0.01, -0.55]} size={[0.75, 0.012]} />
      <PitchLine position={[-3.825, 0.01, 0.55]} size={[0.75, 0.012]} />
      <PitchLine position={[-3.45, 0.01, 0]} size={[0.012, 1.1]} />
      <PitchLine position={[3.825, 0.01, -0.55]} size={[0.75, 0.012]} />
      <PitchLine position={[3.825, 0.01, 0.55]} size={[0.75, 0.012]} />
      <PitchLine position={[3.45, 0.01, 0]} size={[0.012, 1.1]} />
    </>
  );
}

function AnimatedPlayer({ technique, progressRef, playingRef, speedRef }) {
  const rootRef = useRef();
  const torsoRef = useRef();
  const headRef = useRef();
  const leftHipRef = useRef();
  const leftKneeRef = useRef();
  const rightHipRef = useRef();
  const rightKneeRef = useRef();
  const leftArmRef = useRef();
  const rightArmRef = useRef();
  const leftElbowRef = useRef();
  const rightElbowRef = useRef();
  const ballRef = useRef();
  const rig = technique?.rig || {};
  const isGoalkeeper = technique?.category_code === "G";
  const motion =
    {
    A: { leg: 0.95, lean: 0.12, jump: 0.04 },
    B: { leg: 1.05, lean: 0.14, jump: 0.03 },
    C: { leg: 1.3, lean: 0.16, jump: 0.08 },
    D: { leg: 1.5, lean: 0.22, jump: 0.05 },
    E: { leg: 1.05, lean: 0.28, jump: 0.04 },
    F: { leg: 0.95, lean: 0.2, jump: 0.3 },
    G: { leg: 1.2, lean: 0.6, jump: 0.24 },
    H: { leg: 1.1, lean: 0.22, jump: 0.08 },
    }[technique?.category_code || "B"] || { leg: 1, lean: 0.15, jump: 0.05 };
  const shirtColor = technique?.teamSide === "away" ? "#dc2626" : "#2563eb";

  useFrame(({ clock }, delta) => {
    if (playingRef.current) {
      progressRef.current = (progressRef.current + (delta * speedRef.current) / 4) % 1;
    }

    const progress = progressRef.current;
    const cycle = progress * Math.PI * 2;
    const swing = Math.sin(cycle);
    const contact = Math.max(0, Math.sin(Math.PI * progress));
    const phaseAmplitude = motion.leg;
    const bodyLift = Number(rig.bodyY ?? 0);
    const bodyRoll = clamp(Number(rig.bodyRoll ?? 0), -1.2, 1.2);
    const angle = (key, fallback = 0) =>
      clamp(Number(rig[key] ?? fallback), -1.5, 1.5);

    if (rootRef.current) {
      rootRef.current.position.x = isGoalkeeper
        ? Math.sin(cycle) * 0.62
        : technique?.category_code === "E"
          ? swing * 0.18
          : swing * 0.08;
      rootRef.current.position.y =
        Math.abs(swing) * motion.jump + Math.max(0, bodyLift) * contact * 0.3;
      rootRef.current.rotation.z = isGoalkeeper
        ? bodyRoll * contact + swing * 0.12
        : -angle("torsoLean", 0.12) * 0.18 + swing * motion.lean;
    }
    if (torsoRef.current) {
      torsoRef.current.rotation.x = angle("torsoLean", 0.12) * 0.35 + swing * 0.13;
      torsoRef.current.rotation.y = angle("torsoTwist", 0.2) * 0.25 + swing * 0.2;
      torsoRef.current.rotation.z = isGoalkeeper ? bodyRoll * contact * 0.5 : swing * 0.06;
    }
    if (headRef.current) {
      headRef.current.rotation.x = angle("headTilt", 0.1) * 0.3 - swing * 0.08;
    }
    if (leftHipRef.current) {
      leftHipRef.current.rotation.x = angle("lHip", 0.15) + swing * phaseAmplitude * 0.42;
      leftHipRef.current.rotation.z = -swing * phaseAmplitude * 0.22;
    }
    if (leftKneeRef.current) {
      leftKneeRef.current.rotation.x =
        angle("lKnee", 0.25) + Math.max(0, -swing) * phaseAmplitude * 0.35;
      leftKneeRef.current.rotation.z = Math.max(0, -swing) * 0.22;
    }
    if (rightHipRef.current) {
      rightHipRef.current.rotation.x =
        angle("rHip", -0.5) + swing * phaseAmplitude * 0.7 + contact * 0.38;
      rightHipRef.current.rotation.z = swing * phaseAmplitude * 0.24;
    }
    if (rightKneeRef.current) {
      rightKneeRef.current.rotation.x =
        angle("rKnee", 0.35) + Math.max(0, swing) * phaseAmplitude * 0.58;
      rightKneeRef.current.rotation.z = Math.max(0, swing) * 0.28;
    }
    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = angle("lShoulder", 0.4) * 0.25 - swing * 0.55;
      leftArmRef.current.rotation.z = isGoalkeeper
        ? -1.05 - contact * 0.55
        : angle("lShoulder", 0.4) * 0.2 + 0.16 + swing * 0.32;
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = angle("rShoulder", -0.4) * 0.25 + swing * 0.55;
      rightArmRef.current.rotation.z = isGoalkeeper
        ? 1.05 + contact * 0.55
        : -angle("rShoulder", -0.4) * 0.2 - 0.16 - swing * 0.32;
    }
    if (leftElbowRef.current) leftElbowRef.current.rotation.x = 0.15 + Math.max(0, swing) * 0.25;
    if (rightElbowRef.current) rightElbowRef.current.rotation.x = 0.15 + Math.max(0, -swing) * 0.25;

    if (ballRef.current) {
      const arcType = rig.arcType || "ground";
      const baseX = clamp((Number(rig.ballX ?? 0.55) - 0.5) * 1.5, -1.2, 1.2);
      const height = clamp((Number(rig.ballY ?? 0.22) - 0.22) * 0.35, 0, 0.9);
      const travel = arcType === "cushion" || arcType === "down" ? 0.32 : 1.65;
      let ballX = baseX + progress * travel;
      let ballY = 0.13;

      if (arcType === "lateral") ballX += Math.sin(cycle) * 0.55;
      if (arcType === "loft" || arcType === "curve") {
        ballY += Math.sin(Math.PI * progress) * Math.max(0.35, height);
      } else if (arcType === "down" || arcType === "cushion") {
        ballY += (1 - progress) * height;
      }
      if (isGoalkeeper) {
        ballX = 1.5 - progress * 3 + baseX * 0.2;
        ballY = 0.38 + Math.sin(Math.PI * progress) * Math.max(0.2, height);
      }

      ballRef.current.position.set(ballX, ballY, 0.55);
      ballRef.current.rotation.z = clock.getElapsedTime() * 5;
    }
  });

  return (
    <>
      <group ref={rootRef}>
        <mesh position={[0, 0.91, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.27, 0.25, 12]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.7} />
        </mesh>

        <group ref={leftHipRef} position={[-0.14, 0.82, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <cylinderGeometry args={[0.105, 0.085, 0.4, 10]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.75} />
          </mesh>
          <group ref={leftKneeRef} position={[0, -0.4, 0]}>
            <mesh position={[0, -0.19, 0]} castShadow>
              <cylinderGeometry args={[0.075, 0.06, 0.38, 10]} />
              <meshStandardMaterial color="#d6b494" roughness={0.8} />
            </mesh>
            <mesh position={[0, -0.4, 0.08]} castShadow>
              <boxGeometry args={[0.13, 0.09, 0.25]} />
              <meshStandardMaterial color="#172033" roughness={0.6} />
            </mesh>
          </group>
        </group>

        <group ref={rightHipRef} position={[0.14, 0.82, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <cylinderGeometry args={[0.105, 0.085, 0.4, 10]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.75} />
          </mesh>
          <group ref={rightKneeRef} position={[0, -0.4, 0]}>
            <mesh position={[0, -0.19, 0]} castShadow>
              <cylinderGeometry args={[0.075, 0.06, 0.38, 10]} />
              <meshStandardMaterial color="#d6b494" roughness={0.8} />
            </mesh>
            <mesh position={[0, -0.4, 0.08]} castShadow>
              <boxGeometry args={[0.13, 0.09, 0.25]} />
              <meshStandardMaterial color="#172033" roughness={0.6} />
            </mesh>
          </group>
        </group>

        <group ref={torsoRef} position={[0, 1.02, 0]}>
          <mesh position={[0, 0.34, 0]} castShadow>
            <cylinderGeometry args={[0.21, 0.28, 0.68, 12]} />
            <meshStandardMaterial color={shirtColor} roughness={0.58} />
          </mesh>
          <mesh position={[0, 0.32, 0.205]}>
            <boxGeometry args={[0.065, 0.55, 0.012]} />
            <meshStandardMaterial color="#dbeafe" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.74, 0]} castShadow>
            <cylinderGeometry args={[0.075, 0.075, 0.16, 10]} />
            <meshStandardMaterial color="#d6b494" roughness={0.8} />
          </mesh>
          <group ref={leftArmRef} position={[-0.27, 0.57, 0]}>
            <mesh position={[-0.035, -0.17, 0]} castShadow>
              <cylinderGeometry args={[0.075, 0.06, 0.35, 9]} />
              <meshStandardMaterial color={shirtColor} roughness={0.58} />
            </mesh>
            <group ref={leftElbowRef} position={[-0.06, -0.34, 0]}>
              <mesh position={[0, -0.15, 0]} castShadow>
                <cylinderGeometry args={[0.055, 0.045, 0.32, 9]} />
                <meshStandardMaterial color="#d6b494" roughness={0.8} />
              </mesh>
              <mesh position={[0, -0.32, 0.02]} castShadow>
                <sphereGeometry args={[0.065, 10, 10]} />
                <meshStandardMaterial color="#d6b494" roughness={0.8} />
              </mesh>
            </group>
          </group>
          <group ref={rightArmRef} position={[0.27, 0.57, 0]}>
            <mesh position={[0.035, -0.17, 0]} castShadow>
              <cylinderGeometry args={[0.075, 0.06, 0.35, 9]} />
              <meshStandardMaterial color={shirtColor} roughness={0.58} />
            </mesh>
            <group ref={rightElbowRef} position={[0.06, -0.34, 0]}>
              <mesh position={[0, -0.15, 0]} castShadow>
                <cylinderGeometry args={[0.055, 0.045, 0.32, 9]} />
                <meshStandardMaterial color="#d6b494" roughness={0.8} />
              </mesh>
              <mesh position={[0, -0.32, 0.02]} castShadow>
                <sphereGeometry args={[0.065, 10, 10]} />
                <meshStandardMaterial color="#d6b494" roughness={0.8} />
              </mesh>
            </group>
          </group>
          <group ref={headRef} position={[0, 0.94, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.17, 16, 16]} />
              <meshStandardMaterial color="#d6b494" roughness={0.78} />
            </mesh>
            <mesh position={[0, 0.06, 0.02]}>
              <sphereGeometry args={[0.174, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
              <meshStandardMaterial color="#1f2937" roughness={0.9} />
            </mesh>
          </group>
        </group>
      </group>

      <group ref={ballRef}>
        <mesh castShadow>
          <sphereGeometry args={[0.12, 16, 16]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0, 0.112]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshBasicMaterial color="#111827" />
        </mesh>
      </group>
    </>
  );
}

function ActionScene({ technique, progressRef, playingRef, speedRef }) {
  return (
    <>
      <color attach="background" args={["#07170e"]} />
      <ambientLight intensity={1.2} />
      <hemisphereLight args={["#dbeafe", "#12361f", 1.1]} />
      <directionalLight position={[3, 7, 5]} intensity={2.2} castShadow />
      <directionalLight position={[-4, 4, -2]} intensity={0.7} color="#60a5fa" />
      <Pitch />
      <AnimatedPlayer
        technique={technique}
        progressRef={progressRef}
        playingRef={playingRef}
        speedRef={speedRef}
      />
    </>
  );
}

export default function TechniquePoseViewer({
  technique,
  compact = false,
  hideTopBadge = false,
  teamSide = "home",
  titleOverride = "",
}) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [progress, setProgress] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [videoMessage, setVideoMessage] = useState("");
  const [videoError, setVideoError] = useState("");
  const viewerRef = useRef(null);
  const recorderRef = useRef(null);
  const recordTimerRef = useRef(null);
  const progressRef = useRef(0);
  const playingRef = useRef(true);
  const speedRef = useRef(1);

  playingRef.current = isPlaying;
  speedRef.current = speed;

  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = window.setInterval(() => setProgress(progressRef.current), 80);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  useEffect(() => {
    progressRef.current = 0;
    setProgress(0);
    setVideoMessage("");
    setVideoError("");
  }, [technique?.id]);

  useEffect(
    () => () => {
      if (recordTimerRef.current) window.clearTimeout(recordTimerRef.current);
      const recorder = recorderRef.current;
      if (recorder?.state === "recording") recorder.stop();
    },
    []
  );

  const playerName = titleOverride || technique?.name || "Football technique";
  const phase =
    progress < 0.25
      ? "PREPARE"
      : progress < 0.5
        ? "STRIKE"
        : progress < 0.75
          ? "FOLLOW THROUGH"
          : "RECOVER";

  const togglePlayback = () => {
    if (isPlaying) setProgress(progressRef.current);
    setIsPlaying((playing) => !playing);
  };

  const replay = () => {
    progressRef.current = 0;
    setProgress(0);
    setIsPlaying(true);
  };

  const generateVideo = () => {
    setVideoError("");
    setVideoMessage("");
    const canvas = viewerRef.current?.querySelector("canvas");
    if (!canvas?.captureStream || typeof MediaRecorder === "undefined") {
      setVideoError("Video recording is not supported by this browser.");
      return;
    }

    const stream = canvas.captureStream(30);
    const mimeType = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find(
      (type) => MediaRecorder.isTypeSupported(type)
    );

    let recorder;
    try {
      recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    } catch (error) {
      stream.getTracks().forEach((track) => track.stop());
      setVideoError(`Could not start video recording: ${error.message}`);
      return;
    }

    const chunks = [];
    recorderRef.current = recorder;
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    recorder.onerror = (event) => {
      stream.getTracks().forEach((track) => track.stop());
      setIsRecording(false);
      setVideoError(`Video recording failed: ${event.error?.message || "unknown error"}`);
    };
    recorder.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      setIsRecording(false);
      if (!chunks.length) {
        setVideoError("The browser did not produce a video recording.");
        return;
      }
      const blob = new Blob(chunks, { type: recorder.mimeType || "video/webm" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const fileName = `${technique?.id || "football-technique"}-${playerName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")}.webm`;
      link.href = url;
      link.download = fileName;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setVideoMessage("Technique video downloaded");
    };

    recorder.start();
    setIsRecording(true);
    recordTimerRef.current = window.setTimeout(() => {
      if (recorder.state === "recording") recorder.stop();
    }, 6000);
  };

  return (
    <div
      ref={viewerRef}
      className={`w-full ${compact ? "h-48" : "h-80"} rounded-xl overflow-hidden bg-slate-950 border border-slate-800 relative flex flex-col`}
      data-team-side={teamSide}
      data-technique-id={technique?.id}
      data-action-phase={phase}
    >
      <div className="flex-1 relative min-h-0 overflow-hidden">
        <Canvas
          shadows
          dpr={[1, 1.5]}
          camera={{ position: [4.3, 3.4, 6.2], fov: 32 }}
          gl={{ antialias: true, preserveDrawingBuffer: true }}
          onCreated={({ camera }) => camera.lookAt(0, 1.05, 0)}
        >
          <ActionScene
            technique={{ ...technique, teamSide }}
            progressRef={progressRef}
            playingRef={playingRef}
            speedRef={speedRef}
          />
        </Canvas>

        {!hideTopBadge && (
          <div className="absolute top-2 left-2.5 flex items-center gap-1.5 bg-slate-950/85 px-2.5 py-1 rounded-full border border-slate-700 text-[10px] pointer-events-none">
            <span className={`w-1.5 h-1.5 rounded-full ${isPlaying ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`} />
            <span className="text-slate-200 font-semibold">3D action · {playerName}</span>
          </div>
        )}
        <div className="absolute bottom-2 left-2.5 rounded-full bg-slate-950/80 border border-slate-700/80 px-2 py-1 text-[9px] font-semibold tracking-wide text-emerald-200">
          {phase} · {technique?.category_name || "FOOTBALL TECHNIQUE"}
        </div>
        {(videoError || videoMessage || isRecording) && (
          <div
            role={videoError ? "alert" : "status"}
            className={`absolute bottom-2 right-2.5 rounded-full px-2 py-1 text-[9px] font-semibold ${
              videoError ? "bg-rose-950/90 text-rose-200" : "bg-slate-950/85 text-sky-200"
            }`}
          >
            {videoError || (isRecording ? "Recording 6-second action..." : videoMessage)}
          </div>
        )}
      </div>

      {!compact && (
        <div className="h-10 bg-slate-950/95 border-t border-slate-800 px-2.5 flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlayback}
            className="p-1 rounded bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-slate-800 cursor-pointer"
            title={isPlaying ? "Pause technique animation" : "Play technique animation"}
            aria-label={isPlaying ? "Pause technique animation" : "Play technique animation"}
          >
            {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          </button>
          <button
            type="button"
            onClick={replay}
            className="p-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 cursor-pointer"
            title="Replay technique animation"
            aria-label="Replay technique animation"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
          <input
            type="range"
            min="0"
            max="0.999"
            step="0.001"
            value={progress}
            onChange={(event) => {
              const nextProgress = Number(event.target.value);
              progressRef.current = nextProgress;
              setProgress(nextProgress);
              setIsPlaying(false);
            }}
            className="flex-1 accent-emerald-500 h-1"
            title="Scrub technique animation"
            aria-label="Scrub technique animation"
          />
          <button
            type="button"
            onClick={() => setSpeed((current) => (current === 1 ? 0.5 : 1))}
            className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-[10px] font-mono text-sky-300 border border-slate-800 cursor-pointer"
            title="Toggle slow motion"
            aria-label={`Playback speed ${speed}x; toggle slow motion`}
          >
            {speed}x
          </button>
          <button
            type="button"
            onClick={generateVideo}
            disabled={isRecording}
            className="p-1 rounded bg-slate-900 hover:bg-slate-800 text-rose-400 border border-slate-800 disabled:opacity-50 cursor-pointer"
            title="Record and download a 6-second technique video"
            aria-label="Generate and download technique video"
          >
            <Video className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
}
