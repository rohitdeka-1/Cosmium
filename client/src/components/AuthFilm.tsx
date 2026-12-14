import { useEffect, useRef, useState, type CSSProperties } from "react";

const poster = "/auth/orbit-poster.webp";

export default function AuthFilm({ step }: { step: number }) {
  const player = useRef<HTMLVideoElement>(null);
  const [still, setStill] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => { setPlaying(false); setStill(preference.matches); };
    preference.addEventListener("change", change);
    return () => preference.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    const video = player.current;
    if (!video) return;
    let mounted = true;
    function sync() {
      if (document.hidden) video!.pause();
      else video!.play().catch(error => {
        if (mounted && error.name !== "AbortError") setFailed(true);
      });
    }
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => { mounted = false; document.removeEventListener("visibilitychange", sync); };
  }, [still, failed]);
  return <div className="auth-film" aria-hidden="true" style={{
    "--film-scale": 1 + step * .025, "--film-light": .57 + step * .095,
  } as CSSProperties}>
    <div className="auth-footage">
      <img src={poster} alt="" fetchPriority="high"/>
      {!still && !failed && <video ref={player} muted autoPlay playsInline loop preload="auto" poster={poster}
        onPlaying={() => setPlaying(true)} onError={() => setFailed(true)}
        style={{ opacity: playing ? 1 : 0 }}>
        <source src="/auth/orbit-loop.webm" type="video/webm"/>
        <source src="/auth/orbit-loop.mp4" type="video/mp4" onError={() => setFailed(true)}/>
      </video>}
    </div>
    <div className="auth-video-shade"/>
  </div>;
}
