// A playable taste of EhYo, right on the site: answer a few questions (or say "I don't know"),
// see the mistakes caught, the weak spots EhYo sums up from them, and the lessons it lines up next.
// Everything is written in advance: the site has no backend, so the questions are multiple choice.
import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, X, HelpCircle, RotateCcw, Sparkles, BookOpen } from 'lucide-react';

type Lang = 'en' | 'zh';
type Target = 'ja' | 'en';
type Stage = 'pick' | 'quiz' | 'mistakes' | 'weak' | 'course';
type Answer = number | 'idk';

type Text2 = { zh: string; en: string };
type Question = { tag: string; prompt: string; options: string[]; correct: number; why: Text2 };
type Lesson = { title: Text2; learn: Text2; example: string; gloss: Text2 };
type Bank = { name: Text2; sample: string; questions: Question[]; tags: Record<string, Text2>; lessons: Record<string, Lesson>; advanced: Lesson[] };

const APP_STORE = 'https://apps.apple.com/us/app/ehyo/id6745819373';

const BANKS: Record<Target, Bank> = {
  ja: {
    name: { zh: '日文', en: 'Japanese' },
    sample: 'あそこに猫がいます',
    questions: [
      { tag: 'waga', prompt: 'あそこに猫（　）いますよ。', options: ['が', 'は', 'を'], correct: 0,
        why: { zh: '第一次提到、眼前看到的新事物，用「が」。', en: 'Something you notice for the first time takes が.' } },
      { tag: 'te', prompt: '昨日は映画を（　）、ご飯を食べました。', options: ['見た', '見て', '見って'], correct: 1,
        why: { zh: '兩個動作接在一起用て形：見る → 見て。', en: 'Link two actions with the te-form: 見る → 見て.' } },
      { tag: 'neg', prompt: '今朝は朝ごはんを（　）。', options: ['食べないでした', '食べませんだった', '食べませんでした'], correct: 2,
        why: { zh: '禮貌體的過去否定是「〜ませんでした」。', en: 'Polite past negative is 〜ませんでした.' } },
      { tag: 'te', prompt: 'ここで写真を（　）もいいですか。', options: ['撮って', '撮りて', '撮て'], correct: 0,
        why: { zh: '「る」結尾的五段動詞，て形變「って」：撮る → 撮って。', en: 'Godan verbs ending in る become って: 撮る → 撮って.' } },
      { tag: 'nide', prompt: '毎日、図書館（　）勉強します。', options: ['に', 'で', 'を'], correct: 1,
        why: { zh: '動作發生的地點用「で」；「に」是存在的地方或目的地。', en: 'Where an action happens takes で; に marks where something is, or where you go.' } },
    ],
    tags: {
      waga: { zh: '助詞 は／が', en: 'Particles は / が' },
      te: { zh: '動詞て形', en: 'Verb te-form' },
      neg: { zh: '過去否定', en: 'Past negative' },
      nide: { zh: '地點助詞 に／で', en: 'Place particles に / で' },
    },
    lessons: {
      te: { title: { zh: 'て形：把動作串起來', en: 'Te-form: chaining actions' }, learn: { zh: '動詞三種分組，各自怎麼變成て形', en: 'The three verb groups and how each becomes te-form' }, example: '起きて、顔を洗って、出かけます。', gloss: { zh: '起床、洗臉，然後出門。', en: 'I get up, wash my face, and head out.' } },
      waga: { title: { zh: 'は 和 が 怎麼分', en: 'は versus が' }, learn: { zh: '主題和新資訊：什麼時候用哪一個', en: 'Topic versus new information: when to use which' }, example: '私は学生です。誰が来ましたか。', gloss: { zh: '我是學生。誰來了？', en: 'I am a student. Who came?' } },
      neg: { title: { zh: '過去否定：〜ませんでした', en: 'Past negative: 〜ませんでした' }, learn: { zh: '禮貌體和普通體的過去否定', en: 'Past negative in polite and plain speech' }, example: '昨日は雨が降りませんでした。', gloss: { zh: '昨天沒有下雨。', en: 'It didn’t rain yesterday.' } },
      nide: { title: { zh: 'に 和 で：地點怎麼標', en: 'に and で for places' }, learn: { zh: '存在的地方、目的地、動作的場所', en: 'Where things are, where you go, where things happen' }, example: '公園にいます。公園で走ります。', gloss: { zh: '我在公園。我在公園跑步。', en: 'I’m at the park. I run in the park.' } },
    },
    advanced: [
      { title: { zh: '敬語入門：尊敬語和謙讓語', en: 'Keigo: honorific and humble speech' }, learn: { zh: '對長輩、客人該怎麼說', en: 'How to speak to seniors and customers' }, example: '先生がおっしゃいました。', gloss: { zh: '老師說了。', en: 'The teacher said so.' } },
      { title: { zh: '條件句：ば／たら／と', en: 'Conditionals: ば / たら / と' }, learn: { zh: '三種「如果」的語感差別', en: 'How the three ways to say "if" differ' }, example: '時間があれば、行きます。', gloss: { zh: '有時間的話就去。', en: 'If I have time, I’ll go.' } },
      { title: { zh: '用新聞練閱讀', en: 'Reading with the news' }, learn: { zh: '用真實的短新聞，練長句拆解', en: 'Breaking down long sentences in real short news' }, example: '東京では今日、桜が満開になりました。', gloss: { zh: '東京今天櫻花滿開了。', en: 'Cherry blossoms reached full bloom in Tokyo today.' } },
    ],
  },
  en: {
    name: { zh: '英文', en: 'English' },
    sample: 'I have lived here since 2019',
    questions: [
      { tag: 'perfect', prompt: 'I (　) in Taipei since 2019.', options: ['live', 'have lived', 'lived'], correct: 1,
        why: { zh: '有 since，從過去持續到現在，用現在完成式。', en: 'With since, from the past up to now: present perfect.' } },
      { tag: 'article', prompt: 'She is (　) honest person.', options: ['an', 'a', 'the'], correct: 0,
        why: { zh: 'honest 的 h 不發音，母音開頭用 an。', en: 'The h in honest is silent, so it takes an.' } },
      { tag: 'prep', prompt: 'Let’s meet (　) Monday morning.', options: ['in', 'at', 'on'], correct: 2,
        why: { zh: '特定某一天（包括那天早上）用 on。', en: 'A particular day, its morning included, takes on.' } },
      { tag: 'perfect', prompt: '(　) you ever been to Japan?', options: ['Did', 'Have', 'Were'], correct: 1,
        why: { zh: '用 ever 問經驗：Have you ever + 過去分詞。', en: 'Asking about experience with ever: Have you ever + past participle.' } },
      { tag: 'gerund', prompt: 'I’m looking forward to (　) you.', options: ['seeing', 'see', 'saw'], correct: 0,
        why: { zh: 'look forward to 的 to 是介系詞，後面接 V-ing。', en: 'The to in look forward to is a preposition, so -ing follows.' } },
    ],
    tags: {
      perfect: { zh: '現在完成式', en: 'Present perfect' },
      article: { zh: '冠詞 a／an／the', en: 'Articles' },
      prep: { zh: '時間介系詞', en: 'Prepositions of time' },
      gerund: { zh: '動名詞', en: 'Gerunds' },
    },
    lessons: {
      perfect: { title: { zh: '現在完成式：從過去到現在', en: 'Present perfect' }, learn: { zh: '經驗、持續、剛完成，三種用法一次搞懂', en: 'Experience, duration and just-finished' }, example: 'I’ve worked here for three years.', gloss: { zh: '我在這裡工作三年了。', en: '' } },
      article: { title: { zh: '冠詞 a、an、the', en: 'Articles' }, learn: { zh: '看發音選 a／an，什麼時候要用 the', en: 'a or an by sound, and when to use the' }, example: 'an hour, a university, the moon', gloss: { zh: '一小時、一所大學、月亮', en: '' } },
      prep: { title: { zh: '時間介系詞 in、on、at', en: 'in, on, at for time' }, learn: { zh: '從大到小：年月、日期、時刻', en: 'Big to small: months, days, times' }, example: 'in May, on Monday, at 7 a.m.', gloss: { zh: '在五月、在星期一、在早上七點', en: '' } },
      gerund: { title: { zh: '動名詞還是不定詞', en: 'Gerund or infinitive' }, learn: { zh: '哪些動詞後面接 V-ing，哪些接 to V', en: 'Which verbs take -ing and which take to' }, example: 'I enjoy reading. I want to read.', gloss: { zh: '我喜歡閱讀。我想要讀。', en: '' } },
    },
    advanced: [
      { title: { zh: '假設語氣', en: 'The subjunctive' }, learn: { zh: '跟事實相反的「如果」怎麼說', en: 'Saying "if" about what isn’t true' }, example: 'If I were you, I’d take the job.', gloss: { zh: '如果我是你，我會接下那份工作。', en: '' } },
      { title: { zh: '關係子句', en: 'Relative clauses' }, learn: { zh: '用 who、which、that 把句子接長', en: 'Joining sentences with who, which and that' }, example: 'The book that you lent me was great.', gloss: { zh: '你借我的那本書很好看。', en: '' } },
      { title: { zh: '用演講練聽力', en: 'Listening with talks' }, learn: { zh: '跟著真實演講，練連音和語調', en: 'Linking and intonation in real talks' }, example: 'What I want to talk about today is…', gloss: { zh: '我今天想談的是……', en: '' } },
    ],
  },
};

const T = {
  zh: {
    eyebrow: '先試試看',
    title: 'EhYo 怎麼找出你不會的地方',
    sub: '不用下載。答幾題，看 EhYo 抓出錯誤、整理弱點，再幫你排好下一步。',
    steps: ['我不會', '抓出錯誤', '分析弱點', '提供課程'],
    pick: '想試哪一種語言？',
    q: (i: number, n: number) => `第 ${i} 題，共 ${n} 題`,
    fill: '選出填進空格的答案',
    idk: '我不會',
    next: '下一題',
    finish: '看結果',
    caught: (w: number, n: number) => (w === 0 ? `${n} 題全對` : `${n} 題裡，有 ${w} 題要再加強`),
    yours: '你的答案',
    idkMark: '不會',
    toWeak: '分析我的弱點',
    analyzing: '正在整理你的弱點',
    weakTitle: 'EhYo 發現你要加強的地方',
    weakNone: '這幾題都難不倒你。EhYo 會改從更進階的內容開始。',
    times: (n: number) => `${n} 題`,
    weakNote: '在 App 裡，EhYo 會從你每天的練習、寫作和閱讀持續累積這些紀錄，弱點會越抓越準。',
    toCourse: '幫我排課程',
    courseTitle: '為你排好的課程',
    courseSub: '從你最需要的地方開始，練熟了再往下走。',
    lesson: (i: number) => `第 ${i} 課`,
    learn: '你會學到',
    example: '例句',
    start: '在 EhYo 開始這堂課',
    trial: '14 天免費試用',
    again: '換一種語言再試',
  },
  en: {
    eyebrow: 'Try it here',
    title: 'How EhYo finds what you don’t know yet',
    sub: 'No download. Answer a few questions and watch EhYo catch the mistakes, sum up your weak spots, and line up what comes next.',
    steps: ['I don’t know', 'Mistakes caught', 'Weak spots', 'Your lessons'],
    pick: 'Which language do you want to try?',
    q: (i: number, n: number) => `Question ${i} of ${n}`,
    fill: 'Pick what goes in the blank',
    idk: 'I don’t know',
    next: 'Next',
    finish: 'See results',
    caught: (w: number, n: number) => (w === 0 ? `All ${n} right` : `${w} of ${n} need work`),
    yours: 'Your answer',
    idkMark: 'Didn’t know',
    toWeak: 'Find my weak spots',
    analyzing: 'Working out your weak spots',
    weakTitle: 'What EhYo found you need to work on',
    weakNone: 'None of these tripped you up. EhYo would start you on harder material.',
    times: (n: number) => `${n} ${n === 1 ? 'question' : 'questions'}`,
    weakNote: 'In the app, EhYo keeps adding to this from your daily practice, writing and reading, so it gets sharper over time.',
    toCourse: 'Line up my lessons',
    courseTitle: 'Lessons lined up for you',
    courseSub: 'Starting where you need it most, moving on once it sticks.',
    lesson: (i: number) => `Lesson ${i}`,
    learn: 'You’ll learn',
    example: 'Example',
    start: 'Start this lesson in EhYo',
    trial: 'Free 14-day trial',
    again: 'Try another language',
  },
};

const STAGE_STEP: Record<Stage, number> = { pick: 0, quiz: 0, mistakes: 1, weak: 2, course: 3 };

export const TryDemo: React.FC<{ lang: Lang }> = ({ lang }) => {
  const t = T[lang];
  const reduce = !!useReducedMotion();
  const targets: Target[] = lang === 'zh' ? ['ja', 'en'] : ['ja'];
  const [target, setTarget] = useState<Target | null>(null);
  const [stage, setStage] = useState<Stage>('pick');
  const [qi, setQi] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [chosen, setChosen] = useState<Answer | null>(null);
  const [thinking, setThinking] = useState(false);

  const bank = target ? BANKS[target] : null;
  const missed = useMemo(() => (bank ? bank.questions.filter((q, i) => answers[i] !== q.correct) : []), [bank, answers]);
  // weak spots: the tags of missed questions, most missed first
  const weak = useMemo(() => {
    const m = new Map<string, number>();
    missed.forEach((q) => m.set(q.tag, (m.get(q.tag) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [missed]);
  // weak spots first, then what comes after them, three in all
  const lessons = bank ? [...weak.map(([tag]) => bank.lessons[tag]), ...bank.advanced].slice(0, 3) : [];

  const begin = (tg: Target) => { setTarget(tg); setStage('quiz'); setQi(0); setAnswers([]); setChosen(null); };
  const restart = () => { setTarget(null); setStage('pick'); setAnswers([]); setChosen(null); };
  const commit = () => {
    if (chosen === null || !bank) return;
    const next = [...answers, chosen];
    setAnswers(next); setChosen(null);
    if (qi + 1 < bank.questions.length) setQi(qi + 1); else setStage('mistakes');
  };
  const toWeak = () => { setThinking(true); setStage('weak'); };
  useEffect(() => {
    if (!thinking) return;
    const id = setTimeout(() => setThinking(false), reduce ? 0 : 1300);
    return () => clearTimeout(id);
  }, [thinking, reduce]);

  const step = STAGE_STEP[stage];
  const fade = reduce ? {} : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -10 }, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] as const } };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
      {/* Left: what this is, and where you are in the four steps */}
      <div className="lg:col-span-4 lg:sticky lg:top-28">
        <p className="text-sm font-semibold tracking-wide text-ehyo-indigo mb-3">{t.eyebrow}</p>
        <h2 className="font-serif text-4xl md:text-5xl text-ehyo-text leading-tight mb-5">{t.title}</h2>
        <p className="text-lg text-stone-600 leading-relaxed mb-10">{t.sub}</p>
        <ol className="flex lg:flex-col gap-2 lg:gap-0 list-none p-0 m-0" aria-label={t.title}>
          {t.steps.map((s, i) => {
            const done = i < step, now = i === step;
            return (
              <li key={s} className="flex-1 lg:flex-none flex flex-col lg:flex-row items-center lg:items-stretch gap-2 lg:gap-4">
                <div className="flex lg:flex-col items-center w-full lg:w-auto">
                  <span aria-current={now ? 'step' : undefined}
                    className={`w-9 h-9 flex-shrink-0 rounded-full flex items-center justify-center text-sm font-bold transition-colors duration-300 ${now ? 'bg-ehyo-indigo text-white' : done ? 'bg-ehyo-indigo/15 text-ehyo-indigo' : 'bg-white border border-stone-200 text-stone-400'}`}>
                    {done ? <Check size={16} /> : i + 1}
                  </span>
                  {i < t.steps.length - 1 && <span className={`flex-1 h-px lg:h-auto lg:w-px lg:min-h-8 mx-1 lg:mx-0 lg:my-1 transition-colors duration-300 ${done ? 'bg-ehyo-indigo/40' : 'bg-stone-200'}`} aria-hidden="true" />}
                </div>
                <span className={`text-xs lg:text-base text-center lg:text-left lg:pt-1.5 whitespace-nowrap transition-colors duration-300 ${now ? 'text-ehyo-text font-semibold' : 'text-stone-500'}`}>{s}</span>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Right: the playable card */}
      <div className="lg:col-span-8 bg-white rounded-3xl shadow-[0_1px_2px_rgba(45,42,38,0.04),0_12px_40px_-12px_rgba(45,42,38,0.12)] p-6 md:p-10 min-h-[520px]" aria-live="polite">
        <AnimatePresence mode="wait">
          {stage === 'pick' && (
            <motion.div key="pick" {...fade} className="h-full flex flex-col justify-center py-8">
              <p className="font-serif text-2xl md:text-3xl text-ehyo-text mb-8">{t.pick}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {targets.map((tg) => (
                  <button key={tg} type="button" onClick={() => begin(tg)}
                    className="group text-left rounded-2xl border border-stone-200 p-6 hover:border-ehyo-indigo hover:bg-ehyo-indigo/[0.03] transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ehyo-indigo/50">
                    <span className="block text-2xl font-bold text-ehyo-text mb-2">{BANKS[tg].name[lang]}</span>
                    <span className="block text-stone-500 mb-6">{BANKS[tg].sample}</span>
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ehyo-indigo">
                      {BANKS[tg].questions.length} {lang === 'zh' ? '題' : 'questions'}
                      <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-1" />
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {stage === 'quiz' && bank && (
            <motion.div key={`q${qi}`} {...fade}>
              <div className="flex items-center justify-between mb-10">
                <p className="text-sm text-stone-500">{t.q(qi + 1, bank.questions.length)}</p>
                <div className="flex gap-1.5" aria-hidden="true">
                  {bank.questions.map((_, i) => <span key={i} className={`h-1.5 w-6 rounded-full ${i < qi ? 'bg-ehyo-indigo' : i === qi ? 'bg-ehyo-indigo/40' : 'bg-stone-200'}`} />)}
                </div>
              </div>
              <p className="text-sm text-stone-500 mb-3">{t.fill}</p>
              <p className="text-2xl md:text-[2rem] leading-snug font-medium text-ehyo-text mb-10" lang={target === 'ja' ? 'ja' : 'en'}>{bank.questions[qi].prompt}</p>
              <div role="radiogroup" aria-label={t.fill} className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                {bank.questions[qi].options.map((o, i) => (
                  <button key={o} type="button" role="radio" aria-checked={chosen === i} onClick={() => setChosen(i)} lang={target === 'ja' ? 'ja' : 'en'}
                    className={`rounded-2xl border px-5 py-4 text-xl text-left transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ehyo-indigo/50 ${chosen === i ? 'border-ehyo-indigo bg-ehyo-indigo/5 text-ehyo-indigo font-semibold' : 'border-stone-200 text-ehyo-text hover:border-stone-300'}`}>
                    {o}
                  </button>
                ))}
              </div>
              <button type="button" role="radio" aria-checked={chosen === 'idk'} onClick={() => setChosen('idk')}
                className={`w-full rounded-2xl border border-dashed px-5 py-3.5 flex items-center justify-center gap-2 transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ehyo-indigo/50 ${chosen === 'idk' ? 'border-ehyo-coral bg-ehyo-coral/10 text-[#9E2F52] font-semibold' : 'border-stone-300 text-stone-500 hover:border-stone-400'}`}>
                <HelpCircle size={18} aria-hidden="true" />{t.idk}
              </button>
              <div className="mt-10 flex justify-end">
                <button type="button" onClick={commit} disabled={chosen === null}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-ehyo-text text-white font-medium transition-colors duration-200 hover:bg-ehyo-indigo disabled:bg-stone-200 disabled:text-stone-400 disabled:cursor-not-allowed">
                  {qi + 1 < bank.questions.length ? t.next : t.finish}<ArrowRight size={18} aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          )}

          {stage === 'mistakes' && bank && (
            <motion.div key="mistakes" {...fade}>
              <p className="font-serif text-2xl md:text-3xl text-ehyo-text mb-8">{t.caught(missed.length, bank.questions.length)}</p>
              <ul className="list-none p-0 m-0 divide-y divide-stone-100">
                {bank.questions.map((q, i) => {
                  const a = answers[i];
                  const ok = a === q.correct;
                  const [before, after] = q.prompt.split(/（\u3000）|\(\u3000\)/);
                  return (
                    <motion.li key={i} className="py-4 flex gap-4" initial={reduce ? false : { opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: reduce ? 0 : 0.08 * i }}>
                      <span className={`mt-1 w-7 h-7 flex-shrink-0 rounded-full flex items-center justify-center ${ok ? 'bg-ehyo-sage/20 text-[#5B6B45]' : 'bg-ehyo-coral/20 text-[#9E2F52]'}`}>
                        {ok ? <Check size={15} /> : <X size={15} />}
                      </span>
                      <div className="min-w-0">
                        <p className="text-lg text-ehyo-text" lang={target === 'ja' ? 'ja' : 'en'}>{before}<span className={`font-semibold underline decoration-2 underline-offset-4 ${ok ? 'decoration-ehyo-sage' : 'text-ehyo-indigo decoration-ehyo-indigo/40'}`}>{q.options[q.correct]}</span>{after}</p>
                        {!ok && (
                          <>
                            <p className="text-sm text-[#9E2F52] mt-1">{t.yours}：{a === 'idk' ? t.idkMark : <span className="line-through">{q.options[a]}</span>}</p>
                            <p className="text-sm text-stone-600 mt-1 leading-relaxed">{q.why[lang]}</p>
                          </>
                        )}
                      </div>
                    </motion.li>
                  );
                })}
              </ul>
              <div className="mt-8 flex justify-end">
                <button type="button" onClick={toWeak} className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-ehyo-text text-white font-medium transition-colors duration-200 hover:bg-ehyo-indigo">
                  {t.toWeak}<ArrowRight size={18} aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          )}

          {stage === 'weak' && bank && thinking && (
            <motion.div key="thinking" {...fade} className="min-h-[440px] flex flex-col items-center justify-center gap-4 text-center">
              <Sparkles className="text-ehyo-indigo" size={28} aria-hidden="true" />
              <motion.span role="status" className="text-lg font-semibold text-transparent bg-clip-text"
                style={{ backgroundImage: 'linear-gradient(90deg, #A8A29E 0%, #A8A29E 38%, #6B7FD7 50%, #A8A29E 62%, #A8A29E 100%)', backgroundSize: '250% 100%', WebkitBackgroundClip: 'text' }}
                animate={{ backgroundPosition: ['100% 0%', '-150% 0%'] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'linear' }}>
                {t.analyzing}
              </motion.span>
            </motion.div>
          )}

          {stage === 'weak' && bank && !thinking && (
            <motion.div key="weak" {...fade}>
              <p className="font-serif text-2xl md:text-3xl text-ehyo-text mb-8">{t.weakTitle}</p>
              {weak.length === 0 ? (
                <p className="text-lg text-stone-600">{t.weakNone}</p>
              ) : (
                <ul className="list-none p-0 m-0 space-y-6">
                  {weak.map(([tag, n], i) => (
                    <li key={tag}>
                      <div className="flex items-baseline justify-between mb-2">
                        <span className="text-lg font-semibold text-ehyo-text">{bank.tags[tag][lang]}</span>
                        <span className="text-sm text-stone-500">{t.times(n)}</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-stone-100 overflow-hidden">
                        <motion.div className="h-full rounded-full bg-ehyo-coral" initial={reduce ? false : { width: 0 }}
                          animate={{ width: `${Math.round((n / bank.questions.length) * 100) + 20}%` }} transition={{ duration: 0.8, delay: reduce ? 0 : 0.15 * i, ease: [0.16, 1, 0.3, 1] }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-10 text-sm text-stone-500 leading-relaxed max-w-lg">{t.weakNote}</p>
              <div className="mt-8 flex justify-end">
                <button type="button" onClick={() => setStage('course')} className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-ehyo-text text-white font-medium transition-colors duration-200 hover:bg-ehyo-indigo">
                  {t.toCourse}<ArrowRight size={18} aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          )}

          {stage === 'course' && bank && (
            <motion.div key="course" {...fade}>
              <p className="font-serif text-2xl md:text-3xl text-ehyo-text mb-2">{t.courseTitle}</p>
              <p className="text-stone-500 mb-8">{t.courseSub}</p>
              <ol className="list-none p-0 m-0 space-y-3">
                {lessons.map((l, i) => (
                  <motion.li key={l.title.zh} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : 0.1 * i }}
                    className={`rounded-2xl ${i === 0 ? 'bg-ehyo-bg p-6' : 'px-6 py-4 flex items-center gap-4'}`}>
                    {i === 0 ? (
                      <>
                        <p className="text-sm font-semibold text-ehyo-indigo mb-1">{t.lesson(1)}</p>
                        <p className="text-2xl font-bold text-ehyo-text mb-4">{l.title[lang]}</p>
                        <p className="text-sm text-stone-500 mb-1">{t.learn}</p>
                        <p className="text-stone-700 mb-4">{l.learn[lang]}</p>
                        <p className="text-sm text-stone-500 mb-1">{t.example}</p>
                        <p className="text-lg text-ehyo-text" lang={target === 'ja' ? 'ja' : 'en'}>{l.example}</p>
                        {l.gloss[lang] && <p className="text-stone-500">{l.gloss[lang]}</p>}
                      </>
                    ) : (
                      <>
                        <span className="w-9 h-9 rounded-full border border-stone-200 flex items-center justify-center text-sm font-bold text-stone-400 flex-shrink-0">{i + 1}</span>
                        <span className="text-lg text-stone-600">{l.title[lang]}</span>
                      </>
                    )}
                  </motion.li>
                ))}
              </ol>
              <div className="mt-10 flex flex-col sm:flex-row sm:items-center gap-4">
                <a href={APP_STORE} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-ehyo-text text-white font-medium transition-colors duration-200 hover:bg-ehyo-indigo">
                  <BookOpen size={18} aria-hidden="true" />{t.start}
                </a>
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#9E2F52]">
                  <span className="w-2 h-2 rounded-full bg-ehyo-coral" aria-hidden="true" />{t.trial}
                </span>
                <button type="button" onClick={restart} className="sm:ml-auto inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-ehyo-text transition-colors">
                  <RotateCcw size={14} aria-hidden="true" />{t.again}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
