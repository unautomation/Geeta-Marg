// Geeta Marg: our own layman version of each verse, and how it is used in answers.
// These are original explanations written for this app. They are NOT copies of any
// translation (Arnold, Prabhupada or others). The Gita's teaching is the source;
// wording is ours. Each entry is reviewed by Udit before going live.
//
// Krishna is used as the principle of a far-sighted leader: calm, clear about the
// goal, honest about effort and outcome, and always looking at the longer view.

export type VerseExplanation = {
  ref: string;          // chapter.verse
  layman: string;       // what the verse says, in plain modern language
  managerLens: string;  // how a far-sighted leader would read it
  practicalStep: string;// one small action a person can take today
};

export const VERSE_EXPLANATIONS: Record<string, VerseExplanation> = {
  "2.3": {
    ref: "2.3",
    layman: "When a moment calls for courage, do not drop your responsibility out of weakness or fear.",
    managerLens: "A good leader does not run when the hard decision arrives. They stay, face it, and steer.",
    practicalStep: "Name the one task you have been avoiding out of fear, and take the first small step on it today.",
  },
  "2.11": {
    ref: "2.11",
    layman: "Wise people do not mourn for what cannot be changed. Losses come and go, and the real you is not lost.",
    managerLens: "Mature leaders grieve a loss once, learn from it, and then plan the next move.",
    practicalStep: "Write down one thing you lost recently, what you learned from it, and one thing you will do differently.",
  },
  "2.14": {
    ref: "2.14",
    layman: "Joy and sorrow come and go like the seasons. Bear them patiently, because they do not last forever.",
    managerLens: "Markets, moods and people all have cycles. A steady leader does not change course on every bad week.",
    practicalStep: "When a bad feeling comes today, say to yourself: this is a phase, and I will watch it pass.",
  },
  "2.38": {
    ref: "2.38",
    layman: "Treat gain and loss, win and lose, the same way, and then do your part.",
    managerLens: "Results are uncertain. A strong leader keeps the same standards whether the quarter is good or bad.",
    practicalStep: "Before your next exam, meeting or task, decide your effort level in advance, and do not change it based on the result.",
  },
  "2.47": {
    ref: "2.47",
    layman: "Your right is to give your best effort, not to control the results. Do not work only for the reward, and do not refuse to work because of fear of failure.",
    managerLens: "Control your inputs, your preparation and your conduct. Results follow, but you cannot force them. A far-sighted leader plans carefully and then lets go of the outcome.",
    practicalStep: "Write your one task for today, and define 'done' as finishing your effort, not as getting a particular result.",
  },
  "2.48": {
    ref: "2.48",
    layman: "Do your work with a steady, balanced mind. Balance itself is the skill that the Gita calls yoga.",
    managerLens: "Panic makes poor decisions. A calm mind sees more options, and that is the real advantage in hard times.",
    practicalStep: "Before a stressful task, take three slow breaths and ask: what is the calm version of this?",
  },
  "2.62": {
    ref: "2.62",
    layman: "When you keep thinking about something you want, attachment grows. From attachment, desire grows.",
    managerLens: "Watch what you dwell on. Constant rumination about a want shapes your choices more than you realise.",
    practicalStep: "When you catch yourself repeating a wish in your head, write it down once, then return to your current task.",
  },
  "2.63": {
    ref: "2.63",
    layman: "From unchecked desire comes anger. From anger comes confusion. From confusion comes loss of memory and of good judgement.",
    managerLens: "Anger is a warning sign, not a decision. Leaders who act in anger usually regret it. Pause first.",
    practicalStep: "When you feel anger rising, wait ten minutes before you reply to a message or make a decision.",
  },
  "2.70": {
    ref: "2.70",
    layman: "A calm mind takes in desires the way the ocean takes in rivers. The rivers keep flowing in, and the ocean stays full and still.",
    managerLens: "A leader who is not ruled by every new opportunity or demand keeps focus and avoids burnout.",
    practicalStep: "Choose one new request today to say 'not now' to, and protect your time for what matters most.",
  },
  "3.8": {
    ref: "3.8",
    layman: "Doing your work is better than doing nothing. Action, done with care, keeps your life moving.",
    managerLens: "Inaction feels safe, but it is itself a decision, and usually a costly one.",
    practicalStep: "Start the task you have been putting off, for just ten minutes, right now.",
  },
  "3.19": {
    ref: "3.19",
    layman: "Do your work without clinging to its fruit. Work done freely, without grip, is work done well.",
    managerLens: "Teams that focus only on bonuses or praise often cut corners. Teams that care about the work itself build lasting results.",
    practicalStep: "Finish one task today focusing only on its quality, and leave the reward out of your mind while you work.",
  },
  "3.35": {
    ref: "3.35",
    layman: "Your own path, done imperfectly, is better than someone else's path done perfectly. Copying another person's life seldom fits yours.",
    managerLens: "A good leader builds on their own strengths instead of copying a competitor's playbook.",
    practicalStep: "Write down one strength that is uniquely yours, and one way to use it this week.",
  },
  "4.38": {
    ref: "4.38",
    layman: "Nothing cleans the mind like true understanding. Learning clears confusion.",
    managerLens: "Decisions improve when the facts are clear. Invest time in understanding before acting.",
    practicalStep: "Spend 20 minutes today learning one thing you have been unsure about.",
  },
  "5.10": {
    ref: "5.10",
    layman: "Act like a lotus leaf on water: the water touches it, but does not soak it.",
    managerLens: "A leader can be deeply involved in the work and still not be consumed by every outcome.",
    practicalStep: "At the end of your workday, close the loop on one task, and write 'done for today' to mark the boundary.",
  },
  "6.5": {
    ref: "6.5",
    layman: "Lift yourself by your own effort. Do not let yourself sink. You are your own best support, and your own worst critic.",
    managerLens: "Self-belief is a resource a leader must protect. Encourage yourself the way you would encourage a good team member.",
    practicalStep: "Write one honest sentence of encouragement to yourself, and read it before you start work.",
  },
  "6.6": {
    ref: "6.6",
    layman: "The self can be your friend or your enemy. Your mind, when mastered, is your best ally.",
    managerLens: "Your habits and self-talk either build your team or drain it.",
    practicalStep: "Notice one negative thing you say to yourself today, and rewrite it as a fair, kind statement.",
  },
  "6.16": {
    ref: "6.16",
    layman: "Steady practice depends on balance. Eating too much or too little, sleeping too much or too little, will disturb the mind.",
    managerLens: "Health is the base of every long-term plan. A leader who burns out loses everything.",
    practicalStep: "Set one fixed bedtime for tonight and keep it.",
  },
  "6.35": {
    ref: "6.35",
    layman: "The mind is restless, and that is natural. It can be steadied by regular practice and by letting go of the need to control every thought.",
    managerLens: "Distraction is the enemy of long-term plans. Build small routines that bring attention back.",
    practicalStep: "Put your phone out of reach for the first 20 minutes of your next task.",
  },
  "9.26": {
    ref: "9.26",
    layman: "Offer something simple with a sincere heart: a leaf, a flower, fruit or water. The sincerity matters more than the gift.",
    managerLens: "Small, sincere gestures build more trust than grand, empty ones.",
    practicalStep: "Thank one person today, in a specific and sincere way.",
  },
  "9.22": {
    ref: "9.22",
    layman: "Those who stay devoted to their purpose, and keep steady, find that what they truly need is carried for them.",
    managerLens: "A far-sighted leader plans for the long run and trusts that steady, honest work sustains the organisation.",
    practicalStep: "Write down one need you are worried about, then the one step you can take to meet it this week.",
  },
  "10.20": {
    ref: "10.20",
    layman: "The same inner self lives in every being. Seeing this makes it easier to treat others with respect.",
    managerLens: "People who feel respected give their best. Treat every team member as a whole person.",
    practicalStep: "Speak to one person you usually ignore today, and ask one sincere question about their day.",
  },
  "12.13": {
    ref: "12.13",
    layman: "Be friendly and compassionate to all living beings, and free yourself from ego and possessiveness.",
    managerLens: "The best leaders combine warmth with firmness. Their ego does not get in the way of their team.",
    practicalStep: "Next time you disagree with someone, first say one thing you appreciate about their view.",
  },
  "12.15": {
    ref: "12.15",
    layman: "Do not trouble others, and do not let others trouble your peace.",
    managerLens: "Stay calm in other people's drama. Do not join it, and do not spread it.",
    practicalStep: "If you are about to forward a complaint or gossip today, stop and ask: does this help anyone?",
  },
  "16.21": {
    ref: "16.21",
    layman: "Three gates lead to ruin: desire, anger and greed. Close these gates and you protect yourself.",
    managerLens: "Most costly mistakes come from one of these three. A wise leader sets rules that guard against them.",
    practicalStep: "Name the one area where greed or anger has cost you most, and set one rule to guard against it this week.",
  },
  "18.47": {
    ref: "18.47",
    layman: "Your own duty, done imperfectly, is better than another's duty done well. Doing what is truly yours brings the most peace.",
    managerLens: "Stay in your lane when you are building something, and do it with conviction.",
    practicalStep: "List your three main responsibilities, and drop one thing that belongs to someone else.",
  },
  "18.63": {
    ref: "18.63",
    layman: "Reflect fully on what you have heard, and then act as you choose.",
    managerLens: "Good leaders gather the facts, think it through, and then decide with ownership.",
    practicalStep: "For your next big decision, write down the options and the one fact you still need, then set a deadline to decide.",
  },
  "18.66": {
    ref: "18.66",
    layman: "Let go of the anxious need to control everything. Place your trust in what is higher, and act without fear.",
    managerLens: "A far-sighted leader plans carefully and then trusts the process, instead of micromanaging every outcome.",
    practicalStep: "Write down the one worry you cannot control today, and consciously set it aside for the day.",
  },
};
