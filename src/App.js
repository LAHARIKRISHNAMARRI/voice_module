import React, { useState, useEffect, useRef } from 'react';
import Proctor from './components/Proctor';

function App() {
  // --- STATE MANAGEMENT ---
  const [page, setPage] = useState('landing'); // 'landing', 'interview', 'result'
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [confidence, setConfidence] = useState(0);
  const [answers, setAnswers] = useState(["", ""]);
  const [result, setResult] = useState({ 
    status: '', 
    reason: '', 
    feedback: '', 
    score: 0 
  });

  const [questions] = useState([
    "1. Please introduce yourself and explain your final year project architecture.",
    "2. What was the most challenging technical part of your project?"
  ]);

  // --- INTERVIEW COMPLETION LOGIC ---
  const finishInterview = async (isMalpractice, reason = "") => {
    setLoading(true);
    let aiScore = 0;
    let aiFeedback = "";

    try {
      // Send transcripts to Python FastAPI backend (Port 8082)
      const res = await fetch("http://localhost:8082/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers })
      });
      const data = await res.json();
      aiScore = data.score || 0;
      aiFeedback = data.feedback || "Evaluation successful.";
    } catch (err) {
      console.error("Backend Error:", err);
      aiScore = 0;
      aiFeedback = "Could not reach AI scoring server.";
    }

    setResult({
      status: isMalpractice ? 'Unsuccessful' : 'Successful',
      reason: isMalpractice ? reason : 'Integrity Check Passed',
      feedback: isMalpractice 
        ? `Auto-submitted due to: ${reason}.` 
        : aiFeedback,
      score: aiScore
    });

    setPage('result');
    setLoading(false);
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      finishInterview(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-white font-sans selection:bg-cyan-500/30">
      
      {/* --- SLIDE 1: LANDING / INSTRUCTIONS --- */}
      {page === 'landing' && (
        <div className="flex flex-col items-center justify-center min-h-screen py-20 px-4 text-center animate-in fade-in zoom-in duration-700">
          <div className="mb-8 p-3 bg-cyan-500/10 rounded-2xl border border-cyan-500/20">
            <span className="text-cyan-400 font-bold uppercase tracking-widest text-xs">AI Recruitment v2.0</span>
          </div>
          <h1 className="text-7xl font-black mb-6 bg-gradient-to-b from-white to-gray-500 bg-clip-text text-transparent">
            Ready for your <br/> AI Interview?
          </h1>
          <div className="max-w-xl bg-slate-900/50 border border-white/5 p-8 rounded-[2.5rem] mb-10 text-left backdrop-blur-md">
            <h3 className="text-white font-bold mb-4 flex items-center gap-2">
               <span className="w-2 h-2 bg-emerald-500 rounded-full animate-ping"></span> Important Instructions:
            </h3>
            <ul className="space-y-3 text-gray-400 text-sm">
              <li className="flex gap-3"><span>•</span> AI will speak the questions; ensure your volume is up.</li>
              <li className="flex gap-3"><span>•</span> Silence for more than 2 seconds will trigger a warning.</li>
              <li className="flex gap-3"><span>•</span> 2 warnings will result in automatic submission.</li>
              <li className="flex gap-3"><span>•</span> Your voice consistency and sentence quality are scored.</li>
            </ul>
          </div>
          <button 
            onClick={() => setPage('interview')}
            className="group relative px-12 py-5 bg-white text-black rounded-2xl font-black text-xl hover:scale-105 transition-all active:scale-95 overflow-hidden shadow-[0_0_30px_rgba(255,255,255,0.2)]"
          >
            START INTERVIEW
          </button>
        </div>
      )}

      {/* --- SLIDE 2: INTERVIEW INTERFACE --- */}
      {page === 'interview' && (
        <div className="max-w-7xl mx-auto p-6 md:p-10 grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in slide-in-from-bottom-10 duration-700">
          <div className="lg:col-span-2 bg-[#0f172a] rounded-[3rem] p-8 md:p-12 flex flex-col justify-between shadow-2xl border border-white/5 min-h-[650px]">
            <div>
              <div className="flex justify-between items-center mb-8">
                <span className="text-cyan-400 text-sm font-black uppercase tracking-[0.3em]">
                  Live Assessment
                </span>
                <span className="bg-white/5 px-4 py-1 rounded-full text-xs font-medium text-gray-400">
                  Question {currentIndex + 1} of {questions.length}
                </span>
              </div>
              
              <div className="bg-black/40 p-10 rounded-[2.5rem] my-6 min-h-[180px] border border-white/5 flex items-center justify-center">
                <p className="text-3xl md:text-4xl font-bold text-gray-100 text-center leading-tight tracking-tight">
                  "{questions[currentIndex]}"
                </p>
              </div>

              <div className="bg-cyan-500/5 border border-cyan-500/10 p-8 rounded-[2rem]">
                <div className="flex items-center gap-2 mb-4">
                   <div className="w-2 h-2 bg-cyan-500 rounded-full animate-pulse"></div>
                   <p className="text-xs font-bold text-cyan-400 uppercase tracking-widest">Live Answer Transcript</p>
                </div>
                <p className="text-gray-300 italic text-lg leading-relaxed min-h-[100px]">
                  {answers[currentIndex] || "Awaiting your response... Start speaking clearly."}
                </p>
              </div>
            </div>

            <button 
              onClick={handleNext}
              className="mt-10 w-full bg-white text-black py-5 rounded-[1.5rem] font-black uppercase tracking-widest hover:bg-cyan-400 transition-all shadow-xl active:scale-95"
            >
              {currentIndex === questions.length - 1 ? "Finalize Interview" : "Next Question"}
            </button>
          </div>

          {/* AI PROCTORING SIDEBAR */}
          <div className="space-y-6">
            <div className="bg-[#0f172a] rounded-[3rem] border border-white/5 p-4 shadow-2xl overflow-hidden">
               <Proctor 
                  onViolationLimit={(msg) => finishInterview(true, msg)} 
                  onTranscriptUpdate={(text) => {
                    const newAnswers = [...answers];
                    newAnswers[currentIndex] = text;
                    setAnswers(newAnswers);
                  }}
                  onConfidenceUpdate={(val) => setConfidence(val)}
               />
            </div>
            <div className="bg-slate-900/80 backdrop-blur-xl p-8 rounded-[2rem] border border-white/5">
                <h4 className="text-gray-500 text-[10px] font-black uppercase tracking-[0.2em] mb-4 text-center">System Health</h4>
                <div className="flex justify-around items-center">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-emerald-400">{confidence}%</p>
                    <p className="text-[8px] text-gray-500 uppercase">Clarity</p>
                  </div>
                  <div className="w-[1px] h-8 bg-white/10"></div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-cyan-400">Stable</p>
                    <p className="text-[8px] text-gray-500 uppercase">Latency</p>
                  </div>
                </div>
            </div>
          </div>
        </div>
      )}

      {/* --- SLIDE 3: COLORFUL ANALYTICS RESULT --- */}
     /* --- SLIDE 3: REFINED ANALYTICS RESULT --- */
{page === 'result' && (
  <div className="min-h-screen bg-[#020617] p-6 md:p-10 flex flex-col items-center justify-center animate-in fade-in zoom-in duration-1000">
    <h2 className="text-7xl md:text-8xl font-black mb-16 bg-gradient-to-r from-emerald-400 via-cyan-400 to-blue-600 bg-clip-text text-transparent uppercase italic tracking-tighter text-center">
      Final Assessment
    </h2>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-10 w-full max-w-6xl">
      
      {/* 1. AUDIO CONFIDENCE SCORING (CLARITY) */}
      <div className="group bg-slate-900/40 p-12 rounded-[4rem] border border-emerald-500/20 hover:border-emerald-500/50 transition-all shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-6 opacity-10">
          <svg width="100" height="100" viewBox="0 0 24 24" fill="white"><path d="M12 2c1.103 0 2 .897 2 2v7c0 1.103-.897 2-2 2s-2-.897-2-2V4c0-1.103.897-2 2-2zM7 11c0 2.757 2.243 5 5 5s5-2.243 5-5h2c0 3.52-2.613 6.432-6 6.92V20H9v-2.08c-3.387-.488-6-3.4-6-6.92h2z"/></svg>
        </div>
        <h3 className="text-emerald-400 text-sm font-bold uppercase tracking-[0.3em] mb-8">Audio Confidence</h3>
        <div className="flex items-baseline gap-2">
          <p className="text-9xl font-black text-white transition-transform duration-500 group-hover:scale-105">
            {confidence}
          </p>
          <span className="text-4xl font-bold text-emerald-500">%</span>
        </div>
        <p className="text-gray-500 mt-4 text-xs font-bold uppercase tracking-widest">Speech Recognition Reliability</p>
        <div className="w-full bg-gray-800 h-3 mt-10 rounded-full overflow-hidden">
          <div 
            className="bg-emerald-500 h-full shadow-[0_0_20px_#10b981] transition-all duration-1000" 
            style={{ width: `${confidence}%` }}
          ></div>
        </div>
      </div>

      {/* 2. SENTENCE FORMATION SCORING (AI EVALUATION) */}
      <div className="group bg-slate-900/40 p-12 rounded-[4rem] border border-cyan-500/20 hover:border-cyan-500/50 transition-all shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-6 opacity-10">
          <svg width="100" height="100" viewBox="0 0 24 24" fill="white"><path d="M20 2H4c-1.103 0-2 .897-2 2v18l4-4h14c1.103 0 2-.897 2-2V4c0-1.103-.897-2-2-2zM4 4h16v12H5.172L4 17.172V4z"/></svg>
        </div>
        <h3 className="text-cyan-400 text-sm font-bold uppercase tracking-[0.3em] mb-8">Sentence Formation</h3>
        <div className="flex items-baseline gap-2">
          <p className="text-9xl font-black text-white transition-transform duration-500 group-hover:scale-105">
            {result.score}
          </p>
          <span className="text-4xl font-bold text-cyan-500">%</span>
        </div>
        <p className="text-gray-500 mt-4 text-xs font-bold uppercase tracking-widest">Linguistic Structure & Logic</p>
        <div className="w-full bg-gray-800 h-3 mt-10 rounded-full overflow-hidden">
          <div 
            className="bg-cyan-500 h-full shadow-[0_0_20px_#06b6d4] transition-all duration-1000" 
            style={{ width: `${result.score}%` }}
          ></div>
        </div>
      </div>

      {/* AI PERFORMANCE FEEDBACK */}
      <div className="md:col-span-2 bg-gradient-to-br from-[#0f172a] to-[#020617] p-12 rounded-[4.5rem] border border-white/10 shadow-inner">
        <div className="flex justify-between items-center mb-10">
          <h3 className="text-gray-500 text-xs font-bold uppercase tracking-[0.4em]">Comprehensive AI Feedback</h3>
          <span className={`px-6 py-2 rounded-full font-black text-[10px] uppercase tracking-[0.2em] ${result.status === 'Successful' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'}`}>
            {result.status}
          </span>
        </div>
        <p className="text-3xl md:text-4xl font-medium text-gray-200 leading-tight italic">
          <span className="text-cyan-500 text-6xl mr-2 font-serif">"</span>
          {result.feedback}
          <span className="text-cyan-500 text-6xl ml-2 font-serif">"</span>
        </p>
      </div>
    </div>

    <button 
      onClick={() => window.location.reload()}
      className="mt-16 px-16 py-6 bg-white text-black rounded-[2rem] font-black uppercase tracking-widest hover:bg-cyan-400 hover:scale-110 transition-all shadow-2xl"
    >
      Restart Application
    </button>
  </div>
)}
    </div>
  );
}
export default App;