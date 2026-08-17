import { MOCK_API_DELAY } from '../utils/constants';

function simulateApiDelay(ms = MOCK_API_DELAY) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// AI Study Management service.
//
// This service simulates an AI backend that creates structured study plans,
// flashcards, and quizzes for doctors. Because the app has no real backend,
// the generation is deterministic: a small topic library maps a topic string
// to a pre-built plan, flashcards, and quiz questions. The public API is
// asynchronous and injects MOCK_API_DELAY so it feels like a network call.
//
// In production, the generate functions would call an LLM API and parse the
// response into the same Plan/Flashcard/Quiz shapes, so the UI can remain
// unchanged.

// In-memory store of study plans. Each plan belongs to a doctor.
let plans = [];

let nextId = 1;

const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'];

const TOPICS = {
  cardiology: {
    title: 'Cardiology Fundamentals',
    description: 'A review of cardiac anatomy, common arrhythmias, and evidence-based management.',
    items: [
      { title: 'Cardiac anatomy and conduction system', resource: 'Review chapters 1–3 of a standard cardiology text.' },
      { title: 'ECG interpretation basics', resource: 'Practice 50 ECGs with a focus on rhythm identification.' },
      { title: 'Acute coronary syndromes', resource: 'Read ACC/AHA guideline summary and 3 case studies.' },
      { title: 'Heart failure classification', resource: 'Memorize NYHA class definitions and medication ladder.' },
    ],
    flashcards: [
      { question: 'What are the main layers of the heart wall?', answer: 'Epicardium, myocardium, endocardium.' },
      { question: 'Which electrolyte imbalance commonly causes peaked T waves?', answer: 'Hyperkalemia.' },
      { question: 'What is the first-line medication for stable angina?', answer: 'Nitroglycerin / beta-blockers depending on guideline.' },
      { question: 'Define NYHA Class III.', answer: 'Marked limitation of physical activity; comfortable at rest, but symptoms occur with less-than-ordinary activity.' },
    ],
    quiz: [
      { question: 'A 55-year-old man has crushing chest pain. The ECG shows ST elevation in V1–V4. What is the likely diagnosis?', options: ['Anterior STEMI', 'Inferior NSTEMI', 'Pericarditis', 'Aortic dissection'], answer: 0 },
      { question: 'Which drug class is contraindicated in acute decompensated heart failure?', options: ['Beta-blockers', 'ACE inhibitors', 'Diuretics', 'Nitrates'], answer: 0 },
      { question: 'Atrial fibrillation with rapid ventricular response should first be treated with:', options: ['Adenosine', 'Rate control and anticoagulation assessment', 'Defibrillation', 'Amiodarone only'], answer: 1 },
    ],
  },
  dermatology: {
    title: 'Dermatology Essentials',
    description: 'Identify common rashes, lesions, and skin cancers with diagnostic frameworks.',
    items: [
      { title: 'Morphology terminology', resource: 'Create a visual glossary of macule, papule, plaque, nodule, vesicle, pustule, bulla.' },
      { title: 'Common inflammatory conditions', resource: 'Compare eczema, psoriasis, and lichen planus in a table.' },
      { title: 'Skin cancer screening', resource: 'Review ABCDE criteria and practice 20 dermoscopy images.' },
      { title: 'Topical therapies', resource: 'Memorize steroid potency chart and vehicle selection.' },
    ],
    flashcards: [
      { question: 'What does the ABCDE rule stand for?', answer: 'Asymmetry, Border, Color, Diameter, Evolving.' },
      { question: 'Which condition presents with silvery scales on extensor surfaces?', answer: 'Plaque psoriasis.' },
      { question: 'What is the most common type of skin cancer?', answer: 'Basal cell carcinoma.' },
      { question: 'A dermoscopic “blue-grey veil” suggests what lesion?', answer: 'Melanoma.' },
    ],
    quiz: [
      { question: 'A scaly, salmon-pink plaque on extensor surfaces suggests:', options: ['Atopic dermatitis', 'Psoriasis', 'Tinea corporis', 'Contact dermatitis'], answer: 1 },
      { question: 'Which lesion should be biopsied based on the ABCDE rule?', options: ['A round, uniform mole unchanged for 10 years', 'A growing, asymmetric, multicolored lesion', 'A small seborrheic keratosis', 'A cherry angioma'], answer: 1 },
      { question: 'Impetigo is caused by:', options: ['Staphylococcus aureus or Streptococcus pyogenes', 'Human papillomavirus', 'Candida albicans', 'Molluscum contagiosum virus'], answer: 0 },
    ],
  },
  neurology: {
    title: 'Neurology for Clinicians',
    description: 'A practical review of the neurologic exam, common headaches, and stroke recognition.',
    items: [
      { title: 'Cranial nerve exam', resource: 'Practice a full exam on a colleague and record the checklist.' },
      { title: 'Headache red flags', resource: 'Memorize the SNOOP mnemonic and 3 thunderclap headache causes.' },
      { title: 'Stroke recognition and workup', resource: 'Review NIH stroke scale items and CT/MRI timing.' },
      { title: 'Peripheral neuropathy patterns', resource: 'Differentiate axonal vs demyelinating patterns.' },
    ],
    flashcards: [
      { question: 'What does the FAST mnemonic stand for?', answer: 'Face drooping, Arm weakness, Speech difficulty, Time to call emergency services.' },
      { question: 'Name two causes of a thunderclap headache.', answer: 'Subarachnoid hemorrhage, cerebral venous sinus thrombosis, reversible cerebral vasoconstriction syndrome.' },
      { question: 'Which cranial nerve is tested by the pupillary light reflex?', answer: 'CN II (afferent) and CN III (efferent).' },
      { question: 'What is the sensory pattern of glove-and-stocking neuropathy?', answer: 'Length-dependent symmetric loss of sensation in the distal limbs.' },
    ],
    quiz: [
      { question: 'A patient has sudden right-sided weakness and aphasia. CT shows no hemorrhage. The next step is:', options: ['Immediate thrombolysis if within window', 'MRI only', 'Aspirin and discharge', 'Lumbar puncture'], answer: 0 },
      { question: 'A severe headache peaking in one minute with neck stiffness suggests:', options: ['Migraine', 'Tension headache', 'Subarachnoid hemorrhage', 'Sinusitis'], answer: 2 },
      { question: 'Bitemporal hemianopia is classically associated with:', options: ['Optic neuritis', 'Pituitary adenoma', 'Migraine aura', 'Retinal detachment'], answer: 1 },
    ],
  },
  endocrinology: {
    title: 'Endocrinology Review',
    description: 'Diabetes, thyroid disorders, and adrenal insufficiency with guideline-based frameworks.',
    items: [
      { title: 'Diabetes mellitus types and targets', resource: 'Review HbA1c targets and medication selection by comorbidity.' },
      { title: 'Thyroid function tests', resource: 'Practice TSH/FT4 pattern interpretation for hyper, hypo, and sick euthyroid.' },
      { title: 'Adrenal insufficiency', resource: 'Memorize cortisol synthesis pathway and steroid replacement.' },
      { title: 'Electrolyte emergencies', resource: 'Review acute hyperkalemia and severe hyponatremia management.' },
    ],
    flashcards: [
      { question: 'What is the diagnostic threshold for HbA1c in diabetes?', answer: 'HbA1c ≥ 6.5%.' },
      { question: 'Which condition causes high TSH and low free T4?', answer: 'Primary hypothyroidism.' },
      { question: 'What is the classic triad of adrenal insufficiency?', answer: 'Fatigue, skin hyperpigmentation, hypotension (primary); or fatigue, weight loss, hypotension (secondary).' },
      { question: 'First-line treatment for acute symptomatic hyperkalemia?', answer: 'Calcium gluconate for membrane stabilization, then insulin/glucose and salbutamol.' },
    ],
    quiz: [
      { question: 'A patient has TSH 12 mU/L and low free T4. The likely diagnosis is:', options: ['Primary hyperthyroidism', 'Primary hypothyroidism', 'Secondary hyperthyroidism', 'Thyroiditis'], answer: 1 },
      { question: 'Diabetic ketoacidosis is marked by all EXCEPT:', options: ['Hyperglycemia', 'Ketosis', 'Metabolic alkalosis', 'Anion gap acidosis'], answer: 2 },
      { question: 'Addison disease is characterized by:', options: ['Hyperpigmentation and hyponatremia', 'Weight gain and hypoglycemia', 'Tremor and heat intolerance', 'Goiter and bradycardia'], answer: 0 },
    ],
  },
  general: {
    title: 'General Medical Review',
    description: 'A broad refresher covering clinical reasoning, common presentations, and safety checks.',
    items: [
      { title: 'History-taking framework', resource: 'Practice the Calgary-Cambridge guide with a colleague.' },
      { title: 'Common laboratory abnormalities', resource: 'Review CBC, renal function, and liver panel interpretation.' },
      { title: 'Infection control and antibiotic stewardship', resource: 'Read local antibiotic guidelines and de-escalation principles.' },
      { title: 'Patient safety checklists', resource: 'Review WHO surgical safety checklist and communication tools.' },
    ],
    flashcards: [
      { question: 'What does the Calgary-Cambridge guide cover?', answer: 'Initiating the session, gathering information, physical examination, explanation and planning, closing the session.' },
      { question: 'What does leukocytosis commonly suggest?', answer: 'Infection, inflammation, or stress response; also consider malignancy or medications.' },
      { question: 'Name one antibiotic stewardship principle.', answer: 'Use the narrowest effective spectrum and de-escalate based on culture results.' },
      { question: 'What is the purpose of the WHO surgical safety checklist?', answer: 'To reduce preventable surgical errors and improve team communication.' },
    ],
    quiz: [
      { question: 'A patient with fever and tachycardia has a WBC of 18,000. The first step is:', options: ['Start broad-spectrum antibiotics empirically and investigate source', 'Wait for cultures before any treatment', 'Give steroids immediately', 'Discharge with oral antibiotics'], answer: 0 },
      { question: 'Which electrolyte must be corrected before most anesthesia?', options: ['Potassium', 'Sodium', 'Calcium', 'Magnesium'], answer: 0 },
      { question: 'SOAP notes stand for:', options: ['Subjective, Objective, Assessment, Plan', 'Symptoms, Observations, Actions, Prevention', 'Summary, Outcomes, Analysis, Prescription', 'System, Onset, Assessment, Prognosis'], answer: 0 },
    ],
  },
};

function normalizeTopic(topic) {
  const key = topic.toLowerCase().trim();
  return TOPICS[key] ? key : 'general';
}

function buildPlanFromTopic(doctorId, doctorName, topic, difficulty) {
  const key = normalizeTopic(topic);
  const template = TOPICS[key];
  const difficultyIndex = DIFFICULTIES.indexOf(difficulty);
  const safeDifficulty = difficultyIndex >= 0 ? difficulty : 'intermediate';

  const baseId = nextId++;
  const now = new Date().toISOString();

  // Adjust quiz complexity slightly by difficulty: for advanced we keep all,
  // for beginner we may trim one question from each topic to keep the quiz short.
  let quizQuestions = [...template.quiz];
  if (safeDifficulty === 'beginner') {
    quizQuestions = quizQuestions.slice(0, 2);
  }

  const plan = {
    id: `sp-${baseId}`,
    doctorId,
    doctorName,
    topic: key,
    topicTitle: template.title,
    difficulty: safeDifficulty,
    description: template.description,
    items: template.items.map((item, index) => ({
      id: `spi-${baseId}-${index}`,
      ...item,
      completed: false,
    })),
    flashcards: template.flashcards.map((card, index) => ({
      id: `spf-${baseId}-${index}`,
      ...card,
    })),
    quiz: quizQuestions.map((q, index) => ({
      id: `spq-${baseId}-${index}`,
      ...q,
    })),
    score: null,
    notes: '',
    createdAt: now,
    updatedAt: now,
  };

  return plan;
}

function requireDoctor(currentUser) {
  if (!currentUser) {
    throw new Error('You must be logged in to use AI Study.');
  }
  if (currentUser.role !== 'doctor') {
    throw new Error('Only doctors can use AI Study.');
  }
}

export async function getStudyPlans(currentUser) {
  requireDoctor(currentUser);
  await simulateApiDelay(MOCK_API_DELAY);
  return plans.filter((plan) => plan.doctorId === currentUser.email).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function getStudyPlanById(planId, currentUser) {
  requireDoctor(currentUser);
  await simulateApiDelay(MOCK_API_DELAY);
  const plan = plans.find((p) => p.id === planId);
  if (!plan) throw new Error('Study plan not found.');
  if (plan.doctorId !== currentUser.email) throw new Error('You can only view your own study plans.');
  return plan;
}

export async function generateStudyPlan(topic, difficulty, currentUser) {
  requireDoctor(currentUser);
  await simulateApiDelay(MOCK_API_DELAY * 1.5);
  const plan = buildPlanFromTopic(currentUser.email, currentUser.fullName, topic, difficulty);
  plans.push(plan);
  return plan;
}

export async function updateStudyPlan(planId, updates, currentUser) {
  requireDoctor(currentUser);
  await simulateApiDelay(MOCK_API_DELAY);
  const index = plans.findIndex((p) => p.id === planId);
  if (index === -1) throw new Error('Study plan not found.');
  const plan = plans[index];
  if (plan.doctorId !== currentUser.email) throw new Error('You can only update your own study plans.');

  const allowed = ['items', 'score', 'notes'];
  const filteredUpdates = Object.fromEntries(Object.entries(updates).filter(([key]) => allowed.includes(key)));

  plans[index] = {
    ...plan,
    ...filteredUpdates,
    updatedAt: new Date().toISOString(),
  };
  return plans[index];
}

export async function deleteStudyPlan(planId, currentUser) {
  requireDoctor(currentUser);
  await simulateApiDelay(MOCK_API_DELAY);
  const index = plans.findIndex((p) => p.id === planId);
  if (index === -1) throw new Error('Study plan not found.');
  if (plans[index].doctorId !== currentUser.email) throw new Error('You can only delete your own study plans.');
  plans.splice(index, 1);
  return { success: true };
}

export function getSupportedTopics() {
  return Object.entries(TOPICS).map(([key, value]) => ({
    key,
    label: value.title,
    description: value.description,
  }));
}

export function getDifficulties() {
  return [...DIFFICULTIES];
}
