import React, { useRef, useState, useEffect } from 'react';
import Webcam from 'react-webcam';

const Proctor = ({ onViolationLimit, onTranscriptUpdate, onConfidenceUpdate }) => {
  const [alerts, setAlerts] = useState(0);
  const [reason, setReason] = useState("");
  const [showPop, setShowPop] = useState(false);
  const isTerminated = useRef(false);
  const isCooldown = useRef(false); // Prevents rapid double-triggering
  const lastAudioTime = useRef(Date.now());

  const handleTrigger = (msg) => {
    // If already ending or in a 3-second cooldown, ignore new triggers
    if (isTerminated.current || isCooldown.current) return;
    
    isCooldown.current = true;
    setReason(msg);
    setShowPop(true);

    setAlerts((prev) => {
      const nextCount = prev + 1;
      
      if (nextCount >= 2) {
        // FINAL WARNING: Show the pop-up for 3 seconds BEFORE auto-submitting
        setTimeout(() => {
          isTerminated.current = true;
          onViolationLimit(msg);
        }, 3000);
      } else {
        // FIRST WARNING: Just hide the pop-up after 3 seconds
        setTimeout(() => {
          setShowPop(false);
          isCooldown.current = false;
        }, 3000);
      }
      return nextCount;
    });
  };

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      const result = event.results[event.results.length - 1];
      onTranscriptUpdate(result[0].transcript);
      onConfidenceUpdate(Math.round(result[0].confidence * 100));
      lastAudioTime.current = Date.now();
    };
    recognition.start();

    navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      const buffer = new Uint8Array(analyser.frequencyBinCount);
      source.connect(analyser);

      const monitor = () => {
        if (isTerminated.current) return;
        analyser.getByteFrequencyData(buffer);
        const volume = buffer.reduce((a, b) => a + b) / buffer.length;

        if (Date.now() - lastAudioTime.current > 2000 && volume < 2) {
          handleTrigger("Silence Detected (>2s)");
          lastAudioTime.current = Date.now(); 
        }
        if (volume > 70) handleTrigger("Background Noise Detected");

        requestAnimationFrame(monitor);
      };
      monitor();
    });
    return () => recognition.stop();
  }, []);

  return (
    <div className="relative rounded-3xl border-4 border-slate-700 bg-black aspect-video overflow-hidden">
      {/* THE WARNING OVERLAY */}
      {showPop && (
        <div className="absolute inset-0 z-[100] flex items-center justify-center bg-red-600/90 backdrop-blur-sm animate-pulse">
          <div className="bg-white text-red-600 p-8 rounded-2xl shadow-2xl text-center border-4 border-red-600">
            <h2 className="text-5xl font-black mb-2">⚠️ WARNING</h2>
            <p className="text-2xl font-bold uppercase">{reason}</p>
            <div className="mt-4 bg-red-100 px-4 py-2 rounded-full font-bold">
               VIOLATION {alerts + 1} OF 2
            </div>
            {alerts + 1 >= 2 && (
              <p className="mt-4 text-sm animate-bounce">AUTOSUBMITTING IN 3 SECONDS...</p>
            )}
          </div>
        </div>
      )}

      <Webcam className="w-full h-full object-cover" muted />
      
      <div className="absolute top-4 left-4 flex gap-2">
        <span className="bg-red-600 text-white px-3 py-1 rounded-full text-[10px] font-bold">LIVE AI</span>
        <span className="bg-black/60 text-white px-3 py-1 rounded-full text-[10px] font-bold">ALERTS: {alerts}/2</span>
      </div>
    </div>
  );
};

export default Proctor;