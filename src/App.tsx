import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, ArrowLeft, RefreshCcw, Globe2, CheckCircle2, XCircle, Check } from 'lucide-react';
import confetti from 'canvas-confetti';
import { countries, continents } from './data/countries';
import { Country, Continent, ContinentInfo } from './types';

const CORRECT_SOUND = 'https://assets.mixkit.co/active_storage/sfx/2000/2000-preview.mp3';
const WRONG_SOUND = 'https://assets.mixkit.co/active_storage/sfx/2003/2003-preview.mp3';
const QUESTIONS_PER_SESSION = 10;

export default function App() {
  const [view, setView] = useState<'home' | 'quiz' | 'result'>('home');
  const [selectedContinent, setSelectedContinent] = useState<Continent | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [options, setOptions] = useState<Country[]>([]);
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; selectedCode: string } | null>(null);
  const [quizCountries, setQuizCountries] = useState<Country[]>([]);
  const [correctlyAnswered, setCorrectlyAnswered] = useState<Set<string>>(new Set());

  // Load progress from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('correct_flags');
    if (saved) {
      try {
        setCorrectlyAnswered(new Set(JSON.parse(saved) as string[]));
      } catch (e) {
        console.error('Failed to load progress', e);
      }
    }
  }, []);

  // Save progress to localStorage
  const saveProgress = (codes: Set<string>) => {
    localStorage.setItem('correct_flags', JSON.stringify(Array.from(codes)));
  };

  const playSound = (url: string) => {
    const audio = new Audio(url);
    audio.play().catch(e => console.log('Audio play failed', e));
  };

  const triggerCelebration = () => {
    const duration = 3 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

    const interval: any = setInterval(function() {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
    }, 250);
  };

  const startQuiz = (continent: Continent) => {
    const filtered = countries.filter(c => c.continent === continent);
    const shuffled = [...filtered].sort(() => Math.random() - 0.5).slice(0, QUESTIONS_PER_SESSION);
    setQuizCountries(shuffled);
    setSelectedContinent(continent);
    setCurrentQuestion(0);
    setScore(0);
    setView('quiz');
    generateOptions(shuffled[0], filtered);
  };

  const generateOptions = (correct: Country, allContinentCountries: Country[]) => {
    let others = allContinentCountries.filter(c => c.code !== correct.code);
    others = others.sort(() => Math.random() - 0.5).slice(0, 3);
    const newOptions = [...others, correct].sort(() => Math.random() - 0.5);
    setOptions(newOptions);
  };

  const handleAnswer = (selected: Country) => {
    if (feedback) return;

    const correctCountry = quizCountries[currentQuestion];
    const isCorrect = selected.code === correctCountry.code;
    setFeedback({ isCorrect, selectedCode: selected.code });

    if (isCorrect) {
      setScore(s => s + 1);
      playSound(CORRECT_SOUND);
      
      // Update progress
      setCorrectlyAnswered((prev: Set<string>) => {
        const next = new Set<string>(prev);
        next.add(correctCountry.code);
        saveProgress(next);
        return next;
      });
    } else {
      playSound(WRONG_SOUND);
    }

    setTimeout(() => {
      if (currentQuestion + 1 < quizCountries.length) {
        const nextIdx = currentQuestion + 1;
        setCurrentQuestion(nextIdx);
        setFeedback(null);
        generateOptions(quizCountries[nextIdx], countries.filter(c => c.continent === selectedContinent));
      } else {
        setView('result');
        triggerCelebration();
      }
    }, 2000);
  };

  const reset = () => {
    setView('home');
    setSelectedContinent(null);
    setFeedback(null);
  };

  const getContinentProgress = (continentId: string) => {
    const continentCountries = countries.filter(c => c.continent === continentId);
    const correctCount = continentCountries.filter(c => correctlyAnswered.has(c.code)).length;
    return {
      correct: correctCount,
      total: continentCountries.length
    };
  };

  const getMotivationalMessage = () => {
    if (score === QUESTIONS_PER_SESSION) return "আপনি সেরা করছেন! অসাধারণ!";
    if (score >= 8) return "চমৎকার! আপনি খুব ভালো করছেন।";
    if (score >= 5) return "ভালো চেষ্টা! আপনি এগিয়ে যাচ্ছেন।";
    return "হাল ছাড়বেন না! অনুশীলন চালিয়ে যান।";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 text-white font-sans selection:bg-blue-500/30">
      <div className="max-w-4xl mx-auto px-4 py-8">
        
        {/* Header */}
        <header className="mb-12 text-center">
          <motion.div 
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="flex items-center justify-center gap-3 mb-4"
          >
            <Globe2 className="w-10 h-10 text-blue-400" />
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
              ফ্ল্যাগ কুইজ <span className="text-blue-400">-</span> Flag Quiz
            </h1>
          </motion.div>
          <p className="text-slate-400 text-lg">আপনার মহাদেশ নির্বাচন করুন এবং খেলা শুরু করুন</p>
        </header>

        <AnimatePresence mode="wait">
          {view === 'home' && (
            <motion.div 
              key="home"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {continents.map((continent) => {
                const progress = getContinentProgress(continent.id);
                return (
                  <button
                    key={continent.id}
                    onClick={() => startQuiz(continent.id as Continent)}
                    className="group relative overflow-hidden bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl transition-all duration-300 text-left flex flex-col"
                  >
                    <div className="p-6 pb-2 relative z-10">
                      <h3 className="text-xl font-bold mb-1 group-hover:text-blue-400 transition-colors">
                        {continent.nameBn} – {continent.nameEn}
                      </h3>
                      <div className="flex items-center gap-2 text-blue-400 font-medium text-sm">
                        <Check className="w-4 h-4" />
                        <span>Progress: {progress.correct} / {progress.total}</span>
                      </div>
                    </div>
                    
                    <div className="px-6 pb-6 mt-auto">
                      <div className="relative h-32 w-full rounded-xl overflow-hidden mb-4">
                        <img 
                          src={continent.map} 
                          alt={continent.nameEn}
                          className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity duration-500"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 to-transparent" />
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{progress.total} টি দেশ</span>
                      </div>
                    </div>
                    
                    <div className="absolute top-0 right-0 -mr-4 -mt-4 w-24 h-24 bg-blue-500/10 rounded-full blur-2xl group-hover:bg-blue-500/20 transition-all" />
                  </button>
                );
              })}
            </motion.div>
          )}

          {view === 'quiz' && quizCountries[currentQuestion] && (
            <motion.div 
              key="quiz"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-2xl mx-auto"
            >
              <div className="flex justify-between items-center mb-8">
                <button 
                  onClick={reset}
                  className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                  <span>ফিরে যান</span>
                </button>
                
                <div className="flex items-center gap-4">
                  <div className="bg-blue-500/20 text-blue-400 px-4 py-1 rounded-full text-sm font-bold border border-blue-500/30">
                    স্কোর: {score}
                  </div>
                  <div className="bg-white/10 px-4 py-1 rounded-full text-sm font-mono">
                    {currentQuestion + 1} / {quizCountries.length}
                  </div>
                </div>
              </div>

              <div className="text-center mb-12">
                <motion.h2 
                  key={currentQuestion}
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="text-3xl md:text-4xl font-bold mb-2"
                >
                  {quizCountries[currentQuestion].nameBn} — {quizCountries[currentQuestion].nameEn}
                </motion.h2>
                <p className="text-slate-400">সঠিক পতাকাটি নির্বাচন করুন</p>
              </div>

              <div className="grid grid-cols-2 gap-4 md:gap-6">
                {options.map((option) => {
                  const isSelected = feedback?.selectedCode === option.code;
                  const isCorrect = option.code === quizCountries[currentQuestion].code;
                  
                  let borderClass = "border-white/10";
                  let bgClass = "bg-white/5 hover:bg-white/10";
                  
                  if (feedback) {
                    if (isCorrect) {
                      borderClass = "border-green-500 shadow-[0_0_20px_rgba(34,197,94,0.4)] z-10";
                      bgClass = "bg-green-500/20";
                    } else if (isSelected) {
                      borderClass = "border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.4)] z-10";
                      bgClass = "bg-red-500/20";
                    }
                  }

                  return (
                    <motion.button
                      key={option.code}
                      whileHover={!feedback ? { scale: 1.02 } : {}}
                      whileTap={!feedback ? { scale: 0.98 } : {}}
                      animate={
                        feedback && isCorrect ? { scale: 1.08 } : 
                        feedback && isSelected && !isCorrect ? { x: [0, -10, 10, -10, 10, 0] } : 
                        { scale: 1 }
                      }
                      transition={
                        feedback && isSelected && !isCorrect 
                          ? { duration: 0.4 } 
                          : { type: 'spring', stiffness: 300, damping: 20 }
                      }
                      onClick={() => handleAnswer(option)}
                      disabled={!!feedback}
                      className={`relative aspect-[3/2] rounded-xl border-2 overflow-hidden transition-all duration-300 ${borderClass} ${bgClass}`}
                    >
                      <img 
                        src={`https://flagcdn.com/w320/${option.code}.png`}
                        alt={option.nameEn}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      {feedback && isCorrect && (
                        <motion.div 
                          initial={{ opacity: 0, scale: 0.5 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="absolute inset-0 flex items-center justify-center bg-green-500/20"
                        >
                          <CheckCircle2 className="w-16 h-16 text-green-500 drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]" />
                        </motion.div>
                      )}
                      {feedback && isSelected && !isCorrect && (
                        <motion.div 
                          initial={{ opacity: 0, scale: 0.5 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="absolute inset-0 flex items-center justify-center bg-red-600/70 backdrop-blur-[1px]"
                        >
                          <XCircle className="w-24 h-24 text-white drop-shadow-[0_0_15px_rgba(0,0,0,0.5)]" />
                        </motion.div>
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {view === 'result' && (
            <motion.div 
              key="result"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-w-md mx-auto text-center bg-white/5 border border-white/10 rounded-3xl p-12"
            >
              <Trophy className="w-20 h-20 text-yellow-400 mx-auto mb-6" />
              <h2 className="text-3xl font-bold mb-2">অভিনন্দন!</h2>
              <p className="text-xl text-blue-400 font-medium mb-2">{getMotivationalMessage()}</p>
              <p className="text-slate-400 mb-8">আপনি কুইজটি সম্পন্ন করেছেন</p>
              
              <div className="text-6xl font-black text-blue-400 mb-8">
                {score} <span className="text-2xl text-slate-500">/ {QUESTIONS_PER_SESSION}</span>
              </div>

              <div className="flex flex-col gap-4">
                <button
                  onClick={() => startQuiz(selectedContinent!)}
                  className="w-full py-4 bg-blue-600 hover:bg-blue-500 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <RefreshCcw className="w-5 h-5" />
                  আবার খেলুন
                </button>
                <button
                  onClick={reset}
                  className="w-full py-4 bg-white/10 hover:bg-white/20 rounded-xl font-bold transition-colors"
                >
                  হোম পেজে ফিরে যান
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer */}
        <footer className="mt-20 text-center text-slate-500 text-sm">
          <p>© ২০২৬ ফ্ল্যাগ কুইজ - সকল দেশের পতাকা শিখুন</p>
        </footer>
      </div>
    </div>
  );
}
