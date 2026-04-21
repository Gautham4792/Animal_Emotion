import { useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";

const NAV_LINKS = ["Home", "Info"];

export default function AquaShieldApp() {
  const navigate = useNavigate();
  const [active, setActive] = useState("Home");
  const [dark, setDark] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const inputRef = useRef(null);

  const [showPopup, setShowPopup] = useState(false);
  const [animalReady, setAnimalReady] = useState(false);
  const [emotionReady, setEmotionReady] = useState(false);


  const [predictedAnimal, setPredictedAnimal] = useState("");
  const [modelAccuracy, setModelAccuracy] = useState(0);

  const [emotionFetched, setEmotionFetched] = useState(false);

  const [emotion, setEmotion] = useState("");
  const [confidence, setConfidence] = useState(0);

  // const predictedAnimal = "Dog";
  // const modelAccuracy = "98.72%";

  // const emotion = "Hungry";
  // const confidence = 0.999981164932251;

  // Theme
  const t = {
    bg: dark ? "#0b1a14" : "#f2f7f4",
    surface: dark ? "#122010" : "#ffffff",
    border: dark ? "#1e3d2a" : "#c8ddd0",
    text: dark ? "#d6edd8" : "#0f2d1c",
    muted: dark ? "#5a8a6a" : "#5a7a66",
    accent: dark ? "#3ecf74" : "#1a6b40",
    accentSoft: dark ? "rgba(62,207,116,0.12)" : "rgba(26,107,64,0.08)",
    accentGlow: dark ? "rgba(62,207,116,0.25)" : "rgba(26,107,64,0.15)",
    pill: dark ? "#1a3225" : "#dff0e6",
    logoGrad: dark ? "#3ecf74" : "#1a6b40",
  };

  const handleFile = (f) => {
    if (f && f.type.startsWith("audio/")) {
      setFile(f);
      setSent(false);
    }
  };

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    handleFile(f);
  }, []);

  const onDragOver = (e) => { e.preventDefault(); setDragging(true); };
  const onDragLeave = () => setDragging(false);

  const handleShowOutput = () => {
      setShowPopup(true);

      setTimeout(() => setAnimalReady(true), 0);
      setTimeout(() => setEmotionReady(true), 0);
};


const sendAudioToAPI = async (audioFile) => {
  try {
    const formData = new FormData();
    formData.append("file", audioFile);

    const response = await fetch("http://127.0.0.1:5000/predict-animal", {
      method: "POST",
      body: formData
    });

    if (!response.ok) {
      throw new Error("API request failed");
    }

    const data = await response.json();

    console.log("API Response:", data);

    return data;

  } catch (error) {
    console.error("Upload failed:", error);
    return null;
  }
};

const sendEmotionRequest = async (audioId, animalName) => {
  try {
    const response = await fetch("http://127.0.0.1:5000/predict-emotion", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        audio_id: audioId,
        animal: animalName
      })
    });

    if (!response.ok) {
      throw new Error("Emotion API failed");
    }

    const data = await response.json();

    return data;

  } catch (error) {
    console.error("Emotion request failed:", error);
    return null;
  }
};


const handleSend = async () => {
  if (!file) return;

  setSending(true);

  // STEP 1: animal prediction
  const animalResult = await sendAudioToAPI(file);

  setSending(false);

  if (!animalResult) return;

  setPredictedAnimal(animalResult.animal);
  setModelAccuracy(animalResult.accuracy);

  setSent(true);
  setShowPopup(true);

  // animate animal card
  setTimeout(() => setAnimalReady(true), 1200);

  // STEP 2: emotion prediction (only if not already fetched)
  if (!emotionFetched) {

    const emotionResult = await sendEmotionRequest(
      animalResult.file_id,
      animalResult.animal
    );

    if (emotionResult) {

      setEmotion(emotionResult.emotion);
      setConfidence(emotionResult.confidence);

      setEmotionFetched(true);

      // animate emotion card
      setTimeout(() => setEmotionReady(true), 2600);
    }
  } else {

    // already cached → just show animation
    setTimeout(() => setEmotionReady(true), 0);
  }
};

  const reset = () => { setFile(null); setSent(false); };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=DM+Sans:ital,wght@0,300;0,400;0,500;1,300&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        body { font-family: 'DM Sans', sans-serif; }

        .app { min-height: 100vh; transition: background 0.4s, color 0.4s; }

        /* ── NAVBAR ── */
        .nav {
          position: fixed; top: 0; left: 0; right: 0; z-index: 100;
          height: 64px;
          display: flex; align-items: center;
          padding: 0 36px;
          border-bottom: 1px solid;
          transition: background 0.4s, border-color 0.4s, backdrop-filter 0.4s;
          backdrop-filter: blur(14px);
        }
        .nav-logo {
          display: flex; align-items: center; gap: 10px;
          font-family: 'Playfair Display', serif;
          font-size: 16px; font-weight: 700;
          letter-spacing: 0.14em; text-transform: uppercase;
          flex-shrink: 0; cursor: pointer;
        }
        .nav-links {
          display: flex; align-items: center; gap: 2px;
          margin: 0 auto;
        }
        .nav-link {
          position: relative;
          padding: 8px 18px;
          font-size: 12px; font-weight: 500;
          letter-spacing: 0.1em; text-transform: uppercase;
          cursor: pointer; background: none; border: none;
          font-family: 'DM Sans', sans-serif;
          transition: color 0.2s; outline: none;
        }
        .nav-link::after {
          content: ''; position: absolute;
          bottom: 2px; left: 18px; right: 18px;
          height: 1.5px; border-radius: 2px;
          transform: scaleX(0);
          transition: transform 0.25s cubic-bezier(.4,0,.2,1);
        }
        .nav-link.active::after, .nav-link:hover::after { transform: scaleX(1); }

        .nav-toggle {
          display: flex; align-items: center; gap: 8px;
          padding: 6px 14px 6px 8px; border-radius: 999px;
          cursor: pointer; border: none; outline: none;
          font-family: 'DM Sans', sans-serif;
          font-size: 12px; font-weight: 500; letter-spacing: 0.05em;
          transition: background 0.3s, color 0.3s, transform 0.15s;
          flex-shrink: 0;
        }
        .nav-toggle:hover { transform: scale(1.04); }
        .toggle-orb {
          width: 28px; height: 28px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          transition: background 0.3s; flex-shrink: 0;
        }

        /* ── HERO ── */
        .hero {
          min-height: 100vh;
          display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          padding: 100px 24px 60px;
          position: relative; overflow: hidden;
        }

        /* Decorative rings */
        .ring {
          position: absolute; border-radius: 50%;
          border: 1px solid; pointer-events: none;
          animation: pulse-ring 6s ease-in-out infinite;
        }
        @keyframes pulse-ring {
          0%,100% { opacity: 0.12; transform: scale(1); }
          50% { opacity: 0.22; transform: scale(1.04); }
        }

        /* Waveform bars (decorative) */
        .waveform {
          display: flex; align-items: center; gap: 3px;
          margin-bottom: 28px;
        }
        .wave-bar {
          width: 3px; border-radius: 3px;
          animation: wave-anim 1.4s ease-in-out infinite;
        }
        @keyframes wave-anim {
          0%,100% { transform: scaleY(0.4); }
          50% { transform: scaleY(1); }
        }

        /* Title */
        .hero-title {
          font-family: 'Playfair Display', serif;
          font-size: clamp(22px, 4vw, 46px);
          font-weight: 700;
          letter-spacing: 0.02em;
          text-align: center;
          line-height: 1.2;
          max-width: 720px;
          margin-bottom: 12px;
        }
        .hero-sub {
          font-size: 14px; font-weight: 300;
          letter-spacing: 0.08em;
          opacity: 0.5; text-align: center;
          margin-bottom: 48px;
          font-style: italic;
        }

        /* Upload card */
        .upload-card {
          width: 100%; max-width: 520px;
          border-radius: 20px;
          padding: 36px 32px;
          display: flex; flex-direction: column;
          align-items: center; gap: 20px;
          border: 1.5px dashed;
          cursor: pointer;
          transition: border-color 0.3s, background 0.3s, box-shadow 0.3s, transform 0.2s;
          position: relative; z-index: 1;
        }
        .upload-card:hover, .upload-card.drag { transform: translateY(-2px); }

        .upload-icon-wrap {
          width: 64px; height: 64px; border-radius: 18px;
          display: flex; align-items: center; justify-content: center;
          transition: background 0.3s;
        }

        .upload-label {
          font-size: 15px; font-weight: 500; text-align: center; line-height: 1.5;
        }
        .upload-hint {
          font-size: 12px; opacity: 0.45; letter-spacing: 0.06em;
          text-transform: uppercase;
        }

        /* File preview */
        .file-pill {
          display: flex; align-items: center; gap: 10px;
          padding: 10px 16px; border-radius: 12px;
          font-size: 13px; font-weight: 500;
          max-width: 100%; overflow: hidden;
          animation: pop-in 0.3s cubic-bezier(.34,1.56,.64,1);
        }
        @keyframes pop-in {
          from { opacity: 0; transform: scale(0.85); }
          to   { opacity: 1; transform: scale(1); }
        }
        .file-name {
          overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
          max-width: 260px;
        }
        .remove-btn {
          background: none; border: none; cursor: pointer;
          opacity: 0.5; font-size: 16px; line-height: 1;
          transition: opacity 0.2s; padding: 0 2px;
        }
        .remove-btn:hover { opacity: 1; }

        /* Send button */
        .send-btn {
          width: 100%; max-width: 520px;
          height: 52px; border-radius: 14px;
          border: none; cursor: pointer;
          font-family: 'DM Sans', sans-serif;
          font-size: 14px; font-weight: 500;
          letter-spacing: 0.1em; text-transform: uppercase;
          display: flex; align-items: center; justify-content: center; gap: 10px;
          transition: opacity 0.3s, transform 0.2s, box-shadow 0.3s;
          position: relative; z-index: 1;
        }
        .send-btn:not(:disabled):hover { transform: translateY(-2px); }
        .send-btn:not(:disabled):active { transform: translateY(0); }
        .send-btn:disabled { opacity: 0.4; cursor: not-allowed; }

        /* Spinner */
        .spinner {
          width: 18px; height: 18px; border-radius: 50%;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: white;
          animation: spin 0.7s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        /* Success */
        .success-badge {
          display: flex; align-items: center; gap: 8px;
          padding: 12px 24px; border-radius: 12px;
          font-size: 13px; font-weight: 500;
          animation: pop-in 0.4s cubic-bezier(.34,1.56,.64,1);
        }

        /* supported formats */
        .formats {
          font-size: 11px; opacity: 0.35;
          letter-spacing: 0.06em; text-transform: uppercase;
          margin-top: 4px;
        }

        .popup-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.45);
  backdrop-filter: blur(10px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 999;
  animation: fadeIn 0.4s ease;
}

.popup-card {
  width: 420px;
  border-radius: 20px;
  padding: 30px;
  border: 1px solid;
  animation: pop-in 0.5s cubic-bezier(.34,1.56,.64,1);
}

.popup-title {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 18px;
  letter-spacing: .05em;
}

.result-block {
  padding: 16px 18px;
  border-radius: 14px;
  margin-bottom: 16px;
  border: 1px solid;
  animation: fadeInUp .6s ease;
}

@keyframes fadeInUp {
  from {opacity:0; transform:translateY(20px);}
  to {opacity:1; transform:translateY(0);}
}

.close-btn {
  position: absolute;
  top: 14px;
  right: 16px;
  cursor: pointer;
  font-size: 18px;
  opacity: .5;
}

.close-btn:hover {
  opacity: 1;
}

.progress-bar {
  height: 6px;
  border-radius: 4px;
  margin-top: 8px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  animation: growBar 1.6s ease forwards;
}

@keyframes growBar {
  from { width: 0%; }
}
      `}</style>

      <div className="app" style={{ background: t.bg, color: t.text }}>

        {/* ── NAVBAR ── */}
        <nav className="nav" style={{
          background: dark ? "rgba(11,26,20,0.85)" : "rgba(242,247,244,0.85)",
          borderColor: t.border,
        }}>
          {/* Logo */}
          <div className="nav-logo" style={{ color: t.accent }}>
            <svg width="32" height="32" viewBox="0 0 34 34" fill="none">
  {/* background plate */}
  <rect width="34" height="34" rx="9" fill={t.accent} opacity="0.12"/>

  {/* gradient */}
  <defs>
    <linearGradient id="acousticGrad" x1="6" y1="6" x2="28" y2="28">
      <stop stopColor={t.accent}/>
      <stop offset="1" stopColor={dark ? "#145c38" : "#0a3d22"}/>
    </linearGradient>
  </defs>

  {/* animal ear shape */}
  <path
    d="M12 13C12 9.8 14.5 7 17 7C19.5 7 22 9.8 22 13"
    stroke="url(#acousticGrad)"
    strokeWidth="2"
    strokeLinecap="round"
  />

  {/* waveform bars */}
  <rect x="10" y="16" width="2" height="6" rx="1" fill="url(#acousticGrad)"/>
  <rect x="14" y="14" width="2" height="10" rx="1" fill="url(#acousticGrad)"/>
  <rect x="18" y="15" width="2" height="8" rx="1" fill="url(#acousticGrad)"/>
  <rect x="22" y="17" width="2" height="5" rx="1" fill="url(#acousticGrad)"/>

  {/* emotion pulse line */}
  <path
    d="M9 24L13 24L15 21L18 27L21 22L25 22"
    stroke={t.bg}
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    opacity="0.6"
  />
</svg>
            FDL
          </div>

          {/* Links */}
          <div className="nav-links">
            {NAV_LINKS.map((l) => (
    <button
      key={l}
      className={`nav-link ${active === l ? "active" : ""}`}
      onClick={() => {
        setActive(l);
        if (l === "Home") navigate("/");
        if (l === "Info") navigate("/info");
      }}
      style={{
        color: active === l ? t.accent : t.muted,
      }}
    >
      <style>{`.nav-link::after { background: ${t.accent}; }`}</style>
      {l}
    </button>
  ))}
          </div>

          {/* Toggle */}
          <button
            className="nav-toggle"
            onClick={() => setDark(!dark)}
            style={{ background: t.pill, color: t.text }}
          >
            <div className="toggle-orb" style={{ background: t.accent }}>
              {dark ? (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={t.bg} strokeWidth="2.5" strokeLinecap="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z"/>
                </svg>
              ) : (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={t.bg} strokeWidth="2.5" strokeLinecap="round">
                  <circle cx="12" cy="12" r="5"/>
                  <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                  <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
                </svg>
              )}
            </div>
            {dark ? "Dark" : "Light"}
          </button>
        </nav>

        {/* ── HERO ── */}
        <main className="hero">

          {/* Decorative concentric rings */}
          {[340, 500, 660].map((size, i) => (
            <div key={i} className="ring" style={{
              width: size, height: size,
              borderColor: t.accent,
              opacity: 0.08 + i * 0.03,
              animationDelay: `${i * 1.5}s`,
              top: "50%", left: "50%",
              transform: "translate(-50%, -50%)",
            }}/>
          ))}

          {/* Animated waveform */}
          <div className="waveform">
            {[14,22,36,28,44,32,20,40,26,18,38,24,16,30,42].map((h, i) => (
              <div key={i} className="wave-bar" style={{
                height: h,
                background: t.accent,
                opacity: file ? 1 : 0.35,
                animationDuration: `${0.8 + (i % 5) * 0.2}s`,
                animationDelay: `${i * 0.07}s`,
              }}/>
            ))}
          </div>

          {/* Title */}
          <h1 className="hero-title" style={{ color: t.text }}>
            Acoustic Based Animal<br />
            <span style={{ color: t.accent }}>Emotion Recognition</span> System
          </h1>
          <p className="hero-sub" style={{ color: t.muted }}>
            Upload an animal audio file to analyse emotional state
          </p>

          {/* Hidden file input */}
          <input
            ref={inputRef}
            type="file"
            accept="audio/*"
            style={{ display: "none" }}
            onChange={(e) => handleFile(e.target.files[0])}
          />

          {/* Upload card */}
          <div
            className={`upload-card ${dragging ? "drag" : ""}`}
            style={{
              background: dragging
                ? t.accentGlow
                : file
                ? t.accentSoft
                : t.surface,
              borderColor: dragging
                ? t.accent
                : file
                ? t.accent
                : t.border,
              boxShadow: dragging || file
                ? `0 0 0 3px ${t.accentGlow}, 0 12px 40px ${t.accentGlow}`
                : `0 4px 24px rgba(0,0,0,${dark ? 0.3 : 0.06})`,
            }}
            onClick={() => !file && inputRef.current.click()}
            onDrop={onDrop}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
          >
            {!file ? (
              <>
                {/* Upload icon */}
                <div className="upload-icon-wrap" style={{ background: t.accentSoft }}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none"
                    stroke={t.accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="17 8 12 3 7 8"/>
                    <line x1="12" y1="3" x2="12" y2="15"/>
                  </svg>
                </div>

                <div className="upload-label" style={{ color: t.text }}>
                  Drag & drop your audio file here<br/>
                  <span style={{ color: t.muted, fontWeight: 300 }}>or click to browse</span>
                </div>
                <div className="upload-hint" style={{ color: t.muted }}>
                  Supports MP3, WAV, OGG, FLAC, M4A
                </div>
              </>
            ) : (
              <>
                {/* Audio icon */}
                <div className="upload-icon-wrap" style={{ background: t.accentSoft }}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none"
                    stroke={t.accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 18V5l12-2v13"/>
                    <circle cx="6" cy="18" r="3"/>
                    <circle cx="18" cy="16" r="3"/>
                  </svg>
                </div>

                {/* File name pill */}
                <div className="file-pill" style={{ background: t.accentSoft, color: t.accent }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
                  </svg>
                  <span className="file-name">{file.name}</span>
                  <button
                    className="remove-btn"
                    style={{ color: t.accent }}
                    onClick={(e) => { e.stopPropagation(); reset(); }}
                  >✕</button>
                </div>

                <div className="upload-hint" style={{ color: t.muted }}>
                  {(file.size / 1024 / 1024).toFixed(2)} MB · Ready to analyse
                </div>
              </>
            )}
          </div>

          {/* Send / Success */}
          <br></br>
          {!sent ? (
          <button
            className="send-btn"
            disabled={!file || sending}
            onClick={handleSend}
            style={{
              background: file ? t.accent : t.border,
              color: file ? "#ffffff" : t.muted,
              boxShadow: file ? `0 8px 28px ${t.accentGlow}` : "none",
            }}
          >
            {sending ? (
              <>
                <div className="spinner" />
                Analysing...
              </>
            ) : (
              "Send for Analysis"
            )}
          </button>
          ) : (
          <button
            className="send-btn"
            onClick={handleShowOutput}
            style={{
              background: t.accent,
              color: "#fff",
              boxShadow: `0 8px 28px ${t.accentGlow}`,
            }}
          >
            Show Output
          </button>
          )}

          <p className="formats" style={{ color: t.muted }}>
            Max file size 50 MB · Secure processing
          </p>

        </main>
     {showPopup && (
  <div className="popup-overlay">
    <div
      className="popup-card"
      style={{
        background: t.surface,
        borderColor: t.border,
        color: t.text,
        position: "relative"
      }}
    >

      {/* CLOSE BUTTON */}
      <div
        className="close-btn"
        onClick={() => {
          setShowPopup(false);
          setAnimalReady(false);
          setEmotionReady(false);
        }}
      >
        ✕
      </div>

      {/* HEADER */}
      <div className="popup-title">
        Analysis Result
      </div>

      {/* CARD 1: ANIMAL DETECTION */}
      {!animalReady ? (
        <div style={{ display: "flex", justifyContent: "center", padding: "20px" }}>
          <div className="spinner" />
        </div>
      ) : (
        <div
          className="result-block"
          style={{
            background: t.accentSoft,
            borderColor: t.accent
          }}
        >

          {/* TITLE */}
          <div
            style={{
              fontSize: "13px",
              fontWeight: 600,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              marginBottom: "8px",
              color: t.muted,
              opacity: 0.7
            }}
          >
            Animal Detection
          </div>

          <strong>Animal:</strong> {predictedAnimal}
          <br />

          <strong>Model Accuracy:</strong> {modelAccuracy}

        </div>
      )}

      {/* CARD 2 LOADING */}
      {animalReady && !emotionReady && (
        <div style={{ display: "flex", justifyContent: "center", padding: "20px" }}>
          <div className="spinner" />
        </div>
      )}

      {/* CARD 2: EMOTION DETECTION */}
      {emotionReady && (
        <div
          className="result-block"
          style={{
            background: t.accentSoft,
            borderColor: t.accent
          }}
        >

          {/* TITLE */}
          <div
            style={{
              fontSize: "13px",
              fontWeight: 600,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              marginBottom: "8px",
              color: t.muted,
              opacity: 0.7
            }}
          >
            Emotion Detection
          </div>

          <strong>Emotion:</strong> {emotion}
          <br />

          <strong>Confidence:</strong>{" "}
          {(confidence).toFixed(5)}%

          {/* PROGRESS BAR */}
          <div
            className="progress-bar"
            style={{
              background: t.border,
              marginTop: "10px"
            }}
          >
            <div
              className="progress-fill"
              style={{
                background: t.accent,
                width: `${confidence * 100}%`
              }}
            />
          </div>

        </div>
      )}

      {/* RESET BUTTON */}
      {emotionReady && (
        <button
          className="send-btn"
          style={{
            background: t.accent,
            color: "#fff",
            marginTop: "10px"
          }}
          onClick={() => {
            setShowPopup(false);
            reset();
            setSent(false);
            setAnimalReady(false);
            setEmotionReady(false);
            setEmotionFetched(false);
          }}
        >
          Check Another Audio
        </button>
      )}

    </div>
  </div>
)}
      </div>
    </>
  );
}