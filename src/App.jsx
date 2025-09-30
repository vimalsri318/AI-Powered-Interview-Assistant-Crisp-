import React, { useState, useEffect, useCallback, useMemo, createContext, useContext } from 'react';
import { Loader, MessageSquare, Briefcase, Users, FileText, X, Search, ChevronDown, ChevronUp } from 'lucide-react';
import './App.css'; // Tailwind CSS import
// --- 1. MOCK REDUX-LIKE STATE MANAGEMENT (Context API + localStorage) ---

// Action creator helper
const createAction = (type) => (payload) => ({ type, payload });

// Action Creators
const setCurrentCandidate = createAction('SET_CURRENT_CANDIDATE');
const startNewCandidate = createAction('START_NEW_CANDIDATE');
const updateCandidateProfile = createAction('UPDATE_CANDIDATE_PROFILE');
const updateCandidateStatus = createAction('UPDATE_CANDIDATE_STATUS');
const addQuestionToHistory = createAction('ADD_QUESTION_TO_HISTORY');
const updateLastAnswer = createAction('UPDATE_LAST_ANSWER');
const finalizeInterview = createAction('FINALIZE_INTERVIEW');
const deleteCandidate = createAction('DELETE_CANDIDATE');
const resetCandidate = createAction('RESET_CANDIDATE');

// Define the structure of the state
const initialCandidateState = {
  id: null,
  name: '',
  email: '',
  phone: '',
  status: 'new', // 'new', 'missing-fields', 'in-progress', 'completed', 'paused'
  currentQuestionIndex: 0,
  interviewHistory: [], // { type: 'easy'|'medium'|'hard', question: '', answer: '', timeLimit: 0, timeTaken: 0, aiScore: null, aiFeedback: '' }
  score: null,
  summary: null,
  jobRole: 'Full Stack Developer (React/Node)',
};

// Action to reset candidate state
const INITIAL_GLOBAL_STATE = {
  candidates: [
    // Mock Candidate for initial dashboard view
    {
      id: 'mock-123',
      name: 'Alice Johnson',
      email: 'alice@example.com',
      phone: '555-1111',
      status: 'completed',
      score: 85,
      summary: 'Strong foundational knowledge in React hooks and solid understanding of Node.js event loop. Struggled slightly with advanced performance optimization concepts.',
      currentQuestionIndex: 6,
      interviewHistory: [
        { type: 'easy', question: 'Explain the difference between state and props in React.', answer: 'Props are for passing data down, state is for internal component data.', timeLimit: 20, timeTaken: 15, aiScore: 90, aiFeedback: 'Accurate and concise definition.' },
        { type: 'medium', question: 'How does the Node.js Event Loop work, and why is it important?', answer: 'It is a mechanism that allows Node.js to perform non-blocking I/O operations.', timeLimit: 60, timeTaken: 45, aiScore: 80, aiFeedback: 'Good conceptual understanding, but could elaborate on the different phases.' },
        { type: 'hard', question: 'Design a highly performant and scalable data structure for a shared Redux store with 1M users.', answer: 'I would use a normalized state structure with IDs and lookups, combined with Immutable.js or Immer for performant updates.', timeLimit: 120, timeTaken: 90, aiScore: 95, aiFeedback: 'Excellent architectural thinking and knowledge of modern state patterns.' },
      ],
      jobRole: 'Full Stack Developer (React/Node)',
    }
  ],
  currentCandidateId: null, // The ID of the candidate currently using the chat
};

const STORAGE_KEY = 'ai-interview-assistant-v1';

// Context for global state
const GlobalStateContext = createContext(INITIAL_GLOBAL_STATE);
const GlobalDispatchContext = createContext(() => {});

// Custom hook to mimic Redux Provider and persistence (like redux-persist)
const usePersistentState = () => {
    const [state, setState] = useState(() => {
        // Initialize with default state
        return {
            ...INITIAL_GLOBAL_STATE,
            candidates: INITIAL_GLOBAL_STATE.candidates || [],
            currentCandidateId: null
        };
    });
    const [isHydrated, setIsHydrated] = useState(false);

    // Hydrate state from localStorage on mount
    useEffect(() => {
        try {
            const savedState = localStorage.getItem(STORAGE_KEY);
            if (savedState) {
                // Restore state, keeping original structure if possible
                const parsedState = JSON.parse(savedState);
                setState(prev => ({
                    ...prev,
                    ...parsedState,
                    // Ensure candidates is always an array
                    candidates: Array.isArray(parsedState.candidates) 
                        ? parsedState.candidates.map(c =>
                            c.status === 'in-progress' ? { ...c, status: 'paused' } : c
                          )
                        : INITIAL_GLOBAL_STATE.candidates
                }));
            }
        } catch (error) {
            console.error("Error reading persistence:", error);
            // Reset to initial state if there's an error
            setState(INITIAL_GLOBAL_STATE);
        } finally {
            setIsHydrated(true);
        }
    }, []);

    // Persist state to localStorage on state change
    useEffect(() => {
        if (isHydrated) {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
            } catch (error) {
                console.error("Error writing persistence:", error);
            }
        }
    }, [state, isHydrated]);

    // Simple Reducer-like dispatch function
    const dispatch = useCallback((action) => {
        setState(prevState => {
            const { type, payload } = action;
            let newState = { ...prevState };
            let candidates = [...prevState.candidates];
            const currentCandidateId = prevState.currentCandidateId;
            let candidate = candidates.find(c => c.id === currentCandidateId);

            // --- REDUCER LOGIC (Simplified Redux Reducers) ---
            switch (type) {
                case 'SET_CURRENT_CANDIDATE':
                    newState.currentCandidateId = payload;
                    break;

                case 'START_NEW_CANDIDATE':
                    const newCandidate = { ...initialCandidateState, id: crypto.randomUUID(), status: 'new' };
                    newState.candidates = [...candidates, newCandidate];
                    newState.currentCandidateId = newCandidate.id;
                    break;

                case 'RESET_CANDIDATE':
                    if (currentCandidateId) {
                        const resetCandidate = { ...initialCandidateState, id: crypto.randomUUID(), status: 'new' };
                        newState.candidates = candidates.map(c => 
                            c.id === currentCandidateId ? resetCandidate : c
                        );
                        newState.currentCandidateId = resetCandidate.id;
                    }
                    break;

                case 'UPDATE_CANDIDATE_PROFILE':
                    if (candidate) {
                        Object.assign(candidate, payload);
                        // Check if all essential fields are present and valid
                        const missingFields = [];
                        if (!candidate.name) missingFields.push('Full Name');
                        if (!candidate.email) missingFields.push('Email');
                        if (!candidate.phone) missingFields.push('Phone Number');
                        
                        if (missingFields.length === 0) {
                            candidate.status = 'in-progress';
                        } else {
                            candidate.status = 'missing-fields';
                            candidate.missingFields = missingFields;
                        }
                        newState.candidates = candidates.map(c => c.id === currentCandidateId ? candidate : c);
                    }
                    break;

                case 'UPDATE_CANDIDATE_STATUS':
                    newState.candidates = candidates.map(c => c.id === payload.id ? { ...c, status: payload.status } : c);
                    break;

                case 'ADD_QUESTION_TO_HISTORY':
                    if (candidate) {
                        candidate.interviewHistory.push(payload);
                        candidate.currentQuestionIndex += 1;
                        candidate.status = 'in-progress';
                        newState.candidates = candidates.map(c => c.id === currentCandidateId ? candidate : c);
                    }
                    break;

                case 'UPDATE_LAST_ANSWER':
                    if (candidate && candidate.interviewHistory.length > 0) {
                        const lastIndex = candidate.interviewHistory.length - 1;
                        Object.assign(candidate.interviewHistory[lastIndex], payload);
                        newState.candidates = candidates.map(c => c.id === currentCandidateId ? candidate : c);
                    }
                    break;

                case 'FINALIZE_INTERVIEW':
                    if (candidate) {
                        candidate.score = payload.score;
                        candidate.summary = payload.summary;
                        candidate.status = 'completed';
                        newState.candidates = candidates.map(c => c.id === currentCandidateId ? candidate : c);
                    }
                    break;

                case 'DELETE_CANDIDATE':
                    // Filter out the deleted candidate
                    const updatedCandidates = candidates.filter(c => c.id !== payload);
                    newState = {
                        ...prevState,
                        candidates: updatedCandidates,
                        // Reset current candidate if we're deleting the active one
                        currentCandidateId: currentCandidateId === payload ? null : currentCandidateId
                    };
                    break;

                default:
                    return prevState;
            }
            return newState;
        });
    }, []);

    return { state, dispatch, isHydrated };
};

// Custom hooks to access state/dispatch (mimicking useSelector/useDispatch)
const useSelector = (selector) => {
    const context = useContext(GlobalStateContext);
    return selector(context);
};

const useDispatch = () => useContext(GlobalDispatchContext);

// --- 2. REUSABLE COMPONENTS & HOOKS ---

// Hook to find the current active candidate
const useCurrentCandidate = () => {
  const currentId = useSelector(state => state.currentCandidateId);
  const candidates = useSelector(state => state.candidates);
  return useMemo(() => candidates.find(c => c.id === currentId), [currentId, candidates]);
};

// Simple Tab Component
const TabButton = ({ isActive, onClick, children }) => (
    <button
        className={`px-6 py-3 text-sm font-semibold transition-colors duration-200 border-b-2 ${
            isActive
                ? 'text-indigo-600 border-indigo-600'
                : 'text-gray-500 border-transparent hover:text-indigo-500 hover:border-gray-300'
        } focus:outline-none`}
        onClick={onClick}
    >
        {children}
    </button>
);

// Loader component
const LoadingSpinner = () => (
    <div className="flex items-center justify-center p-8 text-indigo-500">
        <Loader className="w-8 h-8 animate-spin" />
    </div>
);

// --- 3. AI API CALLER FUNCTION ---

const API_KEY = "AIzaSyBXX-fWTyM3KnWpjn0NdZ5R8a-USFQXSL0"; // User provided API Key
const API_URL_BASE = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${API_KEY}`;
const MAX_RETRIES = 3;

/**
 * Executes a Gemini API call with exponential backoff.
 * @param {string} prompt - The user prompt/query.
 * @param {string} systemInstruction - The persona/role for the model.
 * @param {object} structure - Optional JSON schema for structured output.
 * @param {boolean} useGrounding - Whether to use Google Search grounding.
 */
async function callGeminiAPI(prompt, systemInstruction, structure = null, useGrounding = false) {
    let delay = 1000;
    for (let i = 0; i < MAX_RETRIES; i++) {
        try {
            const headers = { 'Content-Type': 'application/json' };

            const generationConfig = {};
            if (structure) {
                generationConfig.responseMimeType = "application/json";
                generationConfig.responseSchema = structure;
            }

            const payload = {
                contents: [{ parts: [{ text: prompt }] }],
                systemInstruction: { parts: [{ text: systemInstruction }] },
                generationConfig: Object.keys(generationConfig).length > 0 ? generationConfig : undefined,
                tools: useGrounding ? [{ "google_search": {} }] : undefined,
            };

            const response = await fetch(API_URL_BASE, {
                method: 'POST',
                headers: headers,
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                throw new Error(`API call failed with status: ${response.status}`);
            }

            const result = await response.json();
            const text = result.candidates?.[0]?.content?.parts?.[0]?.text;

            if (!text) {
                throw new Error("API response content is empty.");
            }

            if (structure) {
                return JSON.parse(text);
            }

            return text;

        } catch (error) {
            console.error(`Attempt ${i + 1} failed:`, error);
            if (i < MAX_RETRIES - 1) {
                await new Promise(resolve => setTimeout(resolve, delay));
                delay *= 2; // Exponential backoff
            } else {
                throw new Error(`Failed to call AI service after ${MAX_RETRIES} attempts.`);
            }
        }
    }
}

// --- 4. INTERVIEWEE VIEW (Chat Flow) ---

const IntervieweeView = ({ setActiveTab }) => {
    const dispatch = useDispatch();
    const candidate = useCurrentCandidate();
    const isHydrated = useSelector(state => state.isHydrated); // Use hydration status

    const [chatMessages, setChatMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isResumeModalOpen, setIsResumeModalOpen] = useState(true);
    const [countdown, setCountdown] = useState(0);
    const [isWelcomeModalOpen, setIsWelcomeModalOpen] = useState(false); // Default to false

    // Initial setup or resuming logic
    useEffect(() => {
        if (!candidate && isHydrated) {
            dispatch(startNewCandidate());
        } else if (candidate?.status === 'completed') {
            setChatMessages([{ 
                sender: 'AI', 
                text: `Interview completed! Final Score: ${candidate.score}/100. View full results in the Interviewer Dashboard.` 
            }]);
            // Automatically switch to dashboard view after completion
            setActiveTab('interviewer');
        }
    }, [dispatch, candidate, isHydrated, setActiveTab]);
    
    // Logic to set the welcome modal state *after* render
    useEffect(() => {
        if (candidate?.status === 'paused') {
            setIsWelcomeModalOpen(true);
        }
    }, [candidate?.status]);

    // Initial Chat greeting
    useEffect(() => {
        if (candidate && chatMessages.length === 0) {
            // Check if the current candidate is new or paused
            if (candidate.status === 'new') {
                setChatMessages([{ sender: 'AI', text: 'Welcome to the AI Interview Assistant! To start, please upload your resume (PDF/DOCX) below.' }]);
            } else if (candidate.status === 'paused' || candidate.status === 'missing-fields') {
                // If paused, the Welcome Back Modal handles the state transition.
                // We'll populate chat history based on current candidate's interviewHistory
                const history = candidate.interviewHistory;
                const messages = history.flatMap((q, index) => [
                    { sender: 'AI', text: `[${q.type.toUpperCase()}] Q${index + 1}: ${q.question}` },
                    { sender: 'User', text: q.answer || '(No answer submitted)', isTimeout: q.answer === "" },
                    ...(q.aiFeedback ? [{ sender: 'AI', text: `\n--- AI Feedback (Score: ${q.aiScore}/100) ---\n${q.aiFeedback}` }] : []),
                ]);
                setChatMessages(messages);
                // Set countdown for the current question if it exists and hasn't been answered
                if (history.length > 0 && !history[history.length - 1].aiScore) {
                     setCountdown(history[history.length - 1].timeLimit);
                }
            } else if (candidate.status === 'completed') {
                setChatMessages([{ sender: 'AI', text: `Interview completed. Final Score: ${candidate.score}/100. Review the full report in the Interviewer tab.` }]);
            }
        }
    }, [candidate, chatMessages.length]);

    // Scrolls to the bottom of the chat window
    const scrollToBottom = () => {
        const chatBottom = document.getElementById('chat-bottom');
        if (chatBottom) {
            chatBottom.scrollIntoView({ behavior: 'smooth' });
        }
    };

    useEffect(scrollToBottom, [chatMessages]);

    // --- Core AI Logic Implementation ---

    const AI_SYSTEM_INSTRUCTION = "You are a specialized interviewer for a Full Stack (React/Node) Developer role. You MUST adhere to the following rules: 1. Generate questions one at a time. 2. Your questions must match the requested difficulty (Easy: conceptual, Medium: architectural/design, Hard: performance/deep dive). 3. When judging an answer, provide a score (0-100) and concise, professional feedback focused on technical accuracy and depth. 4. Responses must be formatted as requested (plain text for questions, JSON for scoring/summaries).";

    // 1. Fetch the next question
    const fetchQuestion = useCallback(async (type) => {
        if (candidate?.status === 'completed') return;

        setIsLoading(true);
        const timeLimit = type === 'easy' ? 120 : type === 'medium' ? 180 : 300; // Increased time limits
        // Don't set countdown yet, wait for question generation

        const prompt = `Generate a new, unique technical interview question for a Full Stack (React/Node) role at the ${type.toUpperCase()} difficulty level. The interview has currently covered ${candidate.interviewHistory.length} questions.`;

        try {
            const qText = await callGeminiAPI(prompt, AI_SYSTEM_INSTRUCTION);

            const questionData = {
                type,
                question: qText,
                timeLimit,
                answer: '',
                timeTaken: 0,
                aiScore: null,
                aiFeedback: '',
            };

            dispatch(addQuestionToHistory(questionData));
            setChatMessages(prev => [...prev, { sender: 'AI', text: `[${type.toUpperCase()} - ${timeLimit}s]

${qText}` }]);
            // Start the timer only after question is generated and displayed
            setCountdown(timeLimit);
        } catch (error) {
            setChatMessages(prev => [...prev, { sender: 'AI', text: `ERROR: Could not fetch question. Please check your network connection and try again. (${error.message})` }]);
            setCountdown(0);
        } finally {
            setIsLoading(false);
        }
    }, [dispatch, candidate?.interviewHistory.length, candidate?.status]);


    // 2. Judge the answer
    const judgeAnswer = useCallback(async (answerText, currentQuestion) => {
        const structure = {
            type: "OBJECT",
            properties: {
                aiScore: { type: "NUMBER", description: "A score from 0 to 100 representing the quality of the answer." },
                aiFeedback: { type: "STRING", description: "A concise, professional feedback summary of the answer." }
            }
        };

        const prompt = `Evaluate the candidate's answer based on the question. Question: "${currentQuestion.question}". Candidate Answer: "${answerText}". Return only the score and feedback in JSON format.`;

        try {
            const result = await callGeminiAPI(prompt, AI_SYSTEM_INSTRUCTION, structure);

            // Save the AI result
            dispatch(updateLastAnswer({
                aiScore: result.aiScore,
                aiFeedback: result.aiFeedback,
            }));

            // Determine next step
            const totalQuestions = 6;
            const nextIndex = candidate.currentQuestionIndex;

            // Update chat with feedback
            setChatMessages(prev => [...prev, { sender: 'AI', text: `\n--- AI Feedback (Score: ${result.aiScore}/100) ---\n${result.aiFeedback}` }]);


            if (nextIndex < totalQuestions) {
                const nextType = nextIndex < 2 ? 'easy' : nextIndex < 4 ? 'medium' : 'hard';
                setChatMessages(prev => [...prev, { sender: 'AI', text: `\n\nPreparing Question ${nextIndex + 1} (${nextType.toUpperCase()})...` }]);
                fetchQuestion(nextType);
            } else {
                // Finalize Interview
                setChatMessages(prev => [...prev, { sender: 'AI', text: `\n\nInterview completed! Calculating final score and summary...` }]);
                finalizeAssessment();
            }

        } catch (error) {
            setChatMessages(prev => [...prev, { sender: 'AI', text: `ERROR: Could not evaluate answer. Skipping question. (${error.message})` }]);
            // Move to next question if scoring fails
            const nextIndex = candidate.currentQuestionIndex;
            const totalQuestions = 6; // Total 6 questions: 2 easy, 2 medium, 2 hard
            if (nextIndex < totalQuestions) {
                // 2 questions each: easy (0-1), medium (2-3), hard (4-5)
                const nextType = nextIndex < 2 ? 'easy' : nextIndex < 4 ? 'medium' : 'hard';
                setChatMessages(prev => [...prev, { sender: 'AI', text: `

Preparing ${nextType.toUpperCase()} level Question ${nextIndex + 1}/6...` }]);
                fetchQuestion(nextType);
            } else {
                finalizeAssessment();
            }
        } finally {
            setIsLoading(false);
        }
    }, [dispatch, candidate, fetchQuestion]);


    // 3. Finalize Assessment
    const finalizeAssessment = useCallback(async () => {
        const history = candidate.interviewHistory;
        const totalScore = history.reduce((sum, q) => sum + (q.aiScore || 0), 0);
        const finalScore = Math.round(totalScore / history.length) || 0;

        const summaryPrompt = `Based on the following Q&A history, generate a final summary and score (0-100) for the candidate. The history is: ${JSON.stringify(history)}. Focus on overall technical strength, weaknesses, and potential for the Full Stack role.`;

        const structure = {
            type: "OBJECT",
            properties: {
                score: { type: "NUMBER", description: "The final overall score from 0 to 100." },
                summary: { type: "STRING", description: "A one-paragraph summary of the candidate's performance." }
            }
        };

        try {
            const finalResult = await callGeminiAPI(summaryPrompt, AI_SYSTEM_INSTRUCTION, structure);

            dispatch(finalizeInterview({ score: finalResult.score, summary: finalResult.summary }));
            setChatMessages(prev => [...prev, { sender: 'AI', text: `\n--- FINAL ASSESSMENT (Score: ${finalResult.score}/100) ---\n${finalResult.summary}\n\nThank you for your time. You can view the full results in the Interviewer tab.` }]);
            dispatch(updateCandidateStatus({ id: candidate.id, status: 'completed' }));
        } catch (error) {
            setChatMessages(prev => [...prev, { sender: 'AI', text: `ERROR: Could not generate final summary. Manually setting score to ${finalScore}. (${error.message})` }]);
            dispatch(finalizeInterview({ score: finalScore, summary: "Automated scoring failed. Check individual question feedback for assessment." }));
            dispatch(updateCandidateStatus({ id: candidate.id, status: 'completed' }));
        } finally {
             setIsLoading(false);
        }
    }, [dispatch, candidate]);


    // Handle user submission (manual or timed-out)
    const handleSubmit = useCallback(async (answerText, timeTaken, isTimeout = false) => {
        if (!candidate || isLoading) return;

        setCountdown(0); // Stop the timer
        setIsLoading(true);

        const currentQuestion = candidate.interviewHistory[candidate.interviewHistory.length - 1];

        // 1. Update the chat with the user's answer
        setChatMessages(prev => [...prev, { sender: 'User', text: answerText, isTimeout: isTimeout }]);

        // 2. Save the answer and time taken to the Redux store (pre-evaluation)
        dispatch(updateLastAnswer({
            answer: answerText,
            timeTaken: timeTaken,
        }));

        // 3. Start AI Judging
        judgeAnswer(answerText, currentQuestion);

    }, [candidate, isLoading, dispatch, judgeAnswer]);


    // Timer logic
    useEffect(() => {
        let timer;
        if (countdown > 0 && candidate?.status === 'in-progress') {
            timer = setInterval(() => {
                setCountdown(prev => {
                    if (prev <= 1) {
                        clearInterval(timer);
                        const answerText = input || "No answer submitted (Time out)";
                        const lastQuestion = candidate.interviewHistory[candidate.interviewHistory.length - 1];
                        const timeTaken = lastQuestion?.timeLimit || 0;
                        handleSubmit(answerText, timeTaken, true);
                        setInput('');
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => {
            if (timer) clearInterval(timer);
        };
    }, [countdown, candidate, input, handleSubmit]);


    const handleUserChat = (e) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        // Check if we are in the missing fields collection state
        if (candidate?.status === 'missing-fields' && !candidate?.phone) {
            const phone = input.trim();
            // Basic phone number validation (simple 10 digit check)
            if (/^\d{10}$/.test(phone)) {
                dispatch(updateCandidateProfile({ name: candidate.name, email: candidate.email, phone: phone }));
                setChatMessages(prev => [...prev, { sender: 'User', text: phone }]);
                setInput('');
                startInterviewFlow();
            } else {
                setChatMessages(prev => [...prev, { sender: 'AI', text: 'That doesn\'t look like a valid 10-digit phone number. Please enter it now.' }]);
            }
        }
         else if (candidate?.status === 'in-progress') {
            // Handling interview answer submission
            const lastQuestion = candidate.interviewHistory[candidate.interviewHistory.length - 1];
            if (lastQuestion && !lastQuestion.aiScore) { // Only submit if the last question hasn't been scored yet
                const timeLimit = lastQuestion.timeLimit || 0;
                const timeSpent = timeLimit - countdown;
                handleSubmit(input, timeSpent, false);
                setInput('');
            } else {
                 setChatMessages(prev => [...prev, { sender: 'AI', text: 'Please wait for the next question to be generated before submitting an answer.' }]);
                 setInput('');
            }
        }
    };


    // Starts the main 6-question flow
    const startInterviewFlow = () => {
        setChatMessages(prev => [...prev, { sender: 'AI', text: `Profile complete! The interview for the Full Stack Developer role will now begin.

You will be asked 6 questions:
- 2 Easy questions (2 minutes each)
- 2 Medium questions (3 minutes each)
- 2 Hard questions (5 minutes each)

Preparing your first question...` }]);
        fetchQuestion('easy');
    }


    const isInterviewActive = candidate?.status === 'in-progress' && candidate.currentQuestionIndex <= 6 && countdown > 0;
    const isCompleted = candidate?.status === 'completed';
    const isPaused = candidate?.status === 'paused';

    if (!isHydrated) {
        return <LoadingSpinner />;
    }

    if (candidate && isPaused && isWelcomeModalOpen) {
        return (
            <WelcomeBackModal
                onResume={() => {
                    dispatch(updateCandidateStatus({ id: candidate.id, status: 'in-progress' }));
                    setIsWelcomeModalOpen(false);
                    // The useEffect hook will restart the timer/flow automatically
                }}
                onNew={() => {
                    dispatch(setCurrentCandidate(null)); // Clear current session
                    dispatch(startNewCandidate());
                    setIsWelcomeModalOpen(false);
                    setChatMessages([]);
                }}
            />
        );
    }


    // Resume Parsing with Gemini API (PDF/DOCX)
    const handleResumeUpload = async (event) => {
        event.preventDefault();
        const file = event.target.files?.[0];
        if (!file) return;

        // Reset state for new upload
        setChatMessages([]);
        setInput('');
        setCountdown(0);

        // Validate file type
        const validTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
        if (!validTypes.includes(file.type)) {
            setChatMessages(prev => [...prev, { sender: 'AI', text: 'Please upload only PDF or DOCX files.' }]);
            return;
        }

        setIsLoading(true);

        try {
            // First, validate if it's a resume
            const reader = new FileReader();
            reader.onload = async (e) => {
                const base64File = e.target.result.split(',')[1];
                
                // First, verify if it's a resume
                const validationPrompt = `Analyze this document and determine if it's a professional resume/CV. 
                Return ONLY a JSON response with format: { "isResume": boolean, "reason": string }
                Consider these factors:
                - Contains typical resume sections (education, experience, skills)
                - Professional formatting
                - Personal/contact information
                - Career-related content`;

                const validationStructure = {
                    type: "OBJECT",
                    properties: {
                        isResume: { type: "BOOLEAN" },
                        reason: { type: "STRING" }
                    }
                };

                try {
                    const validationPayload = {
                        contents: [{ 
                            parts: [
                                { text: validationPrompt },
                                { inlineData: { mimeType: file.type, data: base64File } }
                            ] 
                        }],
                        systemInstruction: { parts: [{ text: "You are a resume validation expert. Be strict in identifying proper resumes." }] },
                        generationConfig: { responseMimeType: "application/json", responseSchema: validationStructure }
                    };

                    const validationResponse = await fetch(API_URL_BASE, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(validationPayload)
                    });

                    if (!validationResponse.ok) throw new Error('API validation failed');
                    const validationResult = await validationResponse.json();
                    const validation = JSON.parse(validationResult.candidates[0].content.parts[0].text);

                    if (!validation.isResume) {
                        setIsLoading(false);
                        setChatMessages(prev => [...prev, { 
                            sender: 'AI', 
                            text: `This doesn't appear to be a valid resume. ${validation.reason} Please upload a proper professional resume.` 
                        }]);
                        return;
                    }

                    // If it's a valid resume, proceed with normal upload process
                    setIsResumeModalOpen(false);
                } catch (error) {
                    setIsLoading(false);
                    setChatMessages(prev => [...prev, { 
                        sender: 'AI', 
                        text: `Error validating resume: ${error.message}. Please try again.` 
                    }]);
                }
            };
            reader.readAsDataURL(file);
        } catch (error) {
            setIsLoading(false);
            setChatMessages(prev => [...prev, { 
                sender: 'AI', 
                text: `Error reading file: ${error.message}. Please try again.` 
            }]);
        }

        try {
            // Read PDF as base64
            const reader = new FileReader();
            reader.onload = async (e) => {
                const base64PDF = e.target.result.split(',')[1];
                // Gemini API prompt for extraction
                const prompt = `Please analyze this resume and extract the following information:
                    1. Full Name of the candidate
                    2. Email address
                    3. Phone/Mobile number (any format)
                    
                    Important: 
                    - Extract ONLY these three pieces of information
                    - Ensure the email is in valid format
                    - Phone can be in any standard format
                    - Return ONLY as JSON with keys: name, email, phone
                    - Do not include any other text in your response`;
                
                const structure = {
                    type: "OBJECT",
                    properties: {
                        name: { type: "STRING", description: "Full name of the candidate" },
                        email: { type: "STRING", description: "Valid email address" },
                        phone: { type: "STRING", description: "Phone number in any standard format" }
                    },
                    required: ["name", "email", "phone"]
                };
                // Gemini API expects file as part of content parts
                const payload = {
                    contents: [{ parts: [
                        { text: prompt },
                        { inlineData: { mimeType: "application/pdf", data: base64PDF } }
                    ] }],
                    systemInstruction: { parts: [{ text: "You are an expert resume parser. Only return JSON." }] },
                    generationConfig: { responseMimeType: "application/json", responseSchema: structure }
                };
                try {
                    const response = await fetch(API_URL_BASE, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(payload)
                    });
                    if (!response.ok) throw new Error(`API call failed: ${response.status}`);
                    const result = await response.json();
                    const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
                    let extracted;
                    try {
                        extracted = JSON.parse(text);
                    } catch {
                        throw new Error("Could not parse Gemini response.");
                    }
                    dispatch(updateCandidateProfile(extracted));
                    setIsLoading(false);
                    if (!extracted.phone) {
                        setChatMessages(prev => [...prev, { sender: 'AI', text: `Hello ${extracted.name || 'Candidate'}! Before we start your interview, I need to collect your missing **Phone Number**. Please provide it now.` }]);
                    } else {
                        startInterviewFlow();
                    }
                } catch (err) {
                    setIsLoading(false);
                    setChatMessages(prev => [...prev, { sender: 'AI', text: `ERROR: Could not extract resume details. (${err.message})` }]);
                }
            };
            reader.readAsDataURL(file);
        } catch (error) {
            setIsLoading(false);
            setChatMessages(prev => [...prev, { sender: 'AI', text: `ERROR: Resume upload failed. (${error.message})` }]);
        }
    };

    return (
        <div className="flex flex-col h-full overflow-hidden bg-white shadow-2xl rounded-xl">
            {/* Chat Header */}
            <div className="flex items-center justify-between p-4 border-b border-indigo-100 bg-indigo-50">
                <h2 className="flex items-center text-xl font-bold text-indigo-700">
                    <MessageSquare className="w-5 h-5 mr-2" />
                    Interview Chat ({candidate?.jobRole || 'Loading...'})
                </h2>
                {isInterviewActive && (
                    <div className="px-4 py-1 font-mono text-lg text-white bg-red-500 rounded-full shadow-lg">
                        Time: {Math.max(0, countdown)}s
                    </div>
                )}
                {isCompleted && (
                    <div className="px-4 py-1 text-lg font-semibold text-green-700 bg-green-100 rounded-full shadow-lg">
                        Interview Completed
                    </div>
                )}
                {isPaused && (
                     <div className="px-4 py-1 text-lg font-semibold text-yellow-700 bg-yellow-100 rounded-full shadow-lg">
                        Paused
                    </div>
                )}
                {candidate && (candidate.status !== 'new' && candidate.status !== 'completed' && candidate.status !== 'paused') && (
                     <button
                        onClick={() => dispatch(updateCandidateStatus({ id: candidate.id, status: 'paused' }))}
                        className="text-sm font-semibold text-gray-500 transition-colors hover:text-red-500"
                     >
                        <X className="inline-block w-5 h-5 mr-1" /> Pause Session
                    </button>
                )}
            </div>

            {/* Chat History */}
            <div className="flex-1 p-4 space-y-4 overflow-y-auto custom-scrollbar">
                {chatMessages.map((msg, index) => (
                    <ChatMessage key={index} msg={msg} />
                ))}
                {isLoading && (
                    <div className="flex justify-start">
                        <div className="max-w-xs p-3 text-sm bg-gray-100 rounded-tl-none shadow-sm rounded-xl">
                            <Loader className="inline-block w-4 h-4 mr-2 animate-spin" /> AI is thinking...
                        </div>
                    </div>
                )}
                <div id="chat-bottom" />
            </div>

            {/* Resume Upload Modal */}
            {(candidate?.status === 'new' || candidate?.status === 'completed') && isResumeModalOpen && (
                <div className="absolute inset-0 z-10 flex items-center justify-center p-4 bg-gray-900 bg-opacity-70">
                    <div className="w-full max-w-md p-8 bg-white shadow-2xl rounded-xl">
                        <h3 className="mb-4 text-2xl font-bold text-indigo-700">Upload Your Resume</h3>
                        <p className="mb-6 text-gray-600">Please upload your resume (PDF or DOCX) to extract your profile details and begin the assessment.</p>
                        <form className="space-y-4" onSubmit={e => e.preventDefault()}>
                            <input
                                type="file"
                                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                                className="block w-full p-2 border border-gray-300 rounded-lg"
                                onChange={handleResumeUpload}
                                disabled={isLoading}
                            />
                        </form>
                        <div className="mt-6 text-center">
                            <FileText className="w-8 h-8 mx-auto mb-2 text-indigo-500" />
                            <p className="text-sm font-medium text-gray-700">Upload PDF or DOCX format. Your data is processed securely.</p>
                        </div>
                        {isLoading && (
                            <div className="w-full py-2 mt-6 font-semibold text-indigo-600">Processing...</div>
                        )}
                    </div>
                </div>
            )}


            {/* Input Area */}
            <div className="p-4 border-t border-gray-200 bg-gray-50">
                <form onSubmit={handleUserChat} className="flex space-x-3">
                    <input
                        type="text"
                        className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 disabled:bg-gray-200"
                        placeholder={isCompleted ? "Interview finished." : isPaused ? "Resume to continue..." : "Type your answer or profile detail here..."}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        disabled={isLoading || isCompleted || candidate?.status === 'new' || isPaused}
                    />
                    <button
                        type="submit"
                        className="px-6 py-3 font-semibold text-white transition-colors bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:bg-indigo-300"
                        disabled={!input.trim() || isLoading || isCompleted || candidate?.status === 'new' || isPaused}
                    >
                        Submit
                    </button>
                </form>
            </div>
        </div>
    );
};

// Chat Message Display Component
const ChatMessage = ({ msg }) => {
    const isUser = msg.sender === 'User';
    const baseClasses = "max-w-4/5 p-3 rounded-xl shadow-md";

    return (
        <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
            <div className={`${baseClasses} ${isUser
                ? 'bg-indigo-500 text-white rounded-br-none'
                : 'bg-gray-100 text-gray-800 rounded-tl-none whitespace-pre-line'
            } ${msg.isTimeout ? 'border-2 border-red-500 opacity-80 italic' : ''}`}>
                {msg.isTimeout && <p className="mb-1 text-xs font-bold text-yellow-300"> (Timed Out) </p>}
                {msg.text}
            </div>
        </div>
    );
};


// Welcome Back Modal Component
const WelcomeBackModal = ({ onResume, onNew }) => (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900 bg-opacity-80">
        <div className="w-full max-w-lg p-8 transition-all transform bg-white shadow-2xl rounded-xl">
            <h3 className="mb-4 text-3xl font-extrabold text-indigo-700">Welcome Back!</h3>
            <p className="mb-6 text-gray-600">
                It looks like you have an interview session in progress. Would you like to resume where you left off or start a new interview?
            </p>
            <div className="flex space-x-4">
                <button
                    onClick={onResume}
                    className="flex-1 py-3 font-semibold text-white transition-colors bg-indigo-600 rounded-lg shadow-lg hover:bg-indigo-700"
                >
                    Resume Interview
                </button>
                <button
                    onClick={onNew}
                    className="flex-1 py-3 font-semibold text-gray-700 transition-colors border border-gray-300 rounded-lg shadow-lg hover:bg-gray-100"
                >
                    Start New Session
                </button>
            </div>
        </div>
    </div>
);


// --- 5. INTERVIEWER VIEW (Dashboard) ---

const InterviewerDashboard = ({ setActiveTab }) => {
    const dispatch = useDispatch();
    const candidates = useSelector(state => state.candidates);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortKey, setSortKey] = useState('score');
    const [sortOrder, setSortOrder] = useState('desc'); // 'asc' or 'desc'
    const [selectedCandidateId, setSelectedCandidateId] = useState(null);

    const filteredCandidates = useMemo(() => {
        const completedCandidates = candidates.filter(c => c.status === 'completed');

        const filtered = completedCandidates.filter(c =>
            (c.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
             c.email?.toLowerCase().includes(searchTerm.toLowerCase()))
        );

        return filtered.sort((a, b) => {
            let aValue = a[sortKey] || 0;
            let bValue = b[sortKey] || 0;

            if (sortKey === 'name') {
                aValue = a.name || '';
                bValue = b.name || '';
                return sortOrder === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
            }

            return sortOrder === 'asc' ? aValue - bValue : bValue - aValue;
        });
    }, [candidates, searchTerm, sortKey, sortOrder]);

    const selectedCandidate = candidates.find(c => c.id === selectedCandidateId);


    const handleSort = (key) => {
        if (key === sortKey) {
            setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
        } else {
            setSortKey(key);
            setSortOrder('desc');
        }
    };

    const SortIcon = ({ keyName }) => {
        if (keyName !== sortKey) return null;
        return sortOrder === 'asc' ? <ChevronUp className="inline w-4 h-4 ml-1" /> : <ChevronDown className="inline w-4 h-4 ml-1" />;
    };

    if (selectedCandidate) {
        return <CandidateDetailView candidate={selectedCandidate} onBack={() => setSelectedCandidateId(null)} />;
    }

    return (
        <div className="flex flex-col h-full p-6 bg-white shadow-2xl rounded-xl">
            <div className="flex items-center justify-between mb-6">
                <h2 className="flex items-center text-3xl font-bold text-gray-800">
                    <Users className="w-6 h-6 mr-2 text-indigo-600" /> Interviewer Dashboard
                </h2>
                {/* <button
                    onClick={() => {
                        dispatch(setCurrentCandidate(null));
                        dispatch(startNewCandidate());
                        navigate('/interview');
                    }}
                    className="px-4 py-2 font-semibold text-white transition-colors bg-indigo-600 rounded-lg hover:bg-indigo-700"
                >
                    
                </button> */}
            </div>

            {/* Search and Filter */}
            <div className="flex mb-6 space-x-4">
                <div className="relative flex-1">
                    <Search className="absolute w-5 h-5 text-gray-400 transform -translate-y-1/2 left-3 top-1/2" />
                    <input
                        type="text"
                        placeholder="Search candidates by name or email..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full py-3 pl-10 pr-4 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                    />
                </div>
                {/* Status Filter Placeholder */}
                <div className="p-3 text-gray-500 border border-gray-300 rounded-lg bg-gray-50">
                    Filter: Completed Only
                </div>
            </div>

            {/* Candidate Table */}
            <div className="flex-1 overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-xs font-medium tracking-wider text-left text-gray-500 uppercase cursor-pointer" onClick={() => handleSort('name')}>
                                Candidate <SortIcon keyName="name" />
                            </th>
                            <th className="px-6 py-3 text-xs font-medium tracking-wider text-left text-gray-500 uppercase">
                                Email
                            </th>
                            <th className="px-6 py-3 text-xs font-medium tracking-wider text-left text-gray-500 uppercase cursor-pointer" onClick={() => handleSort('score')}>
                                Final Score <SortIcon keyName="score" />
                            </th>
                            <th className="px-6 py-3 text-xs font-medium tracking-wider text-left text-gray-500 uppercase">
                                Summary
                            </th>
                            <th className="px-6 py-3 text-xs font-medium tracking-wider text-center text-gray-500 uppercase">
                                Actions
                            </th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {filteredCandidates.map((c) => (
                            <tr key={c.id} className="transition-colors hover:bg-indigo-50">
                                <td className="px-6 py-4 text-sm font-medium text-gray-900 whitespace-nowrap">{c.name}</td>
                                <td className="px-6 py-4 text-sm text-gray-500 whitespace-nowrap">{c.email}</td>
                                <td className="px-6 py-4 text-sm font-bold whitespace-nowrap">
                                    <span className={`px-3 py-1 inline-flex text-xs leading-5 rounded-full ${c.score >= 80 ? 'bg-green-100 text-green-800' : c.score >= 50 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>
                                        {c.score || 'N/A'}
                                    </span>
                                </td>
                                <td className="max-w-xs px-6 py-4 text-sm text-gray-500 truncate">
                                    {c.summary || 'Awaiting completion...'}
                                </td>
                                <td className="px-6 py-4 text-sm font-medium text-right whitespace-nowrap">
                                    <div className="flex items-center justify-end space-x-4">
                                        <button
                                            onClick={() => setSelectedCandidateId(c.id)}
                                            className="font-semibold text-indigo-600 transition-colors hover:text-indigo-900"
                                        >
                                            View Details
                                        </button>
                                        <button
                                            onClick={() => {
                                                if (window.confirm('Are you sure you want to delete this candidate\'s record? This action cannot be undone.')) {
                                                    dispatch(deleteCandidate(c.id));
                                                }
                                            }}
                                            className="px-3 py-1 font-semibold text-red-600 transition-colors border border-red-600 rounded-lg hover:bg-red-600 hover:text-white"
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {filteredCandidates.length === 0 && (
                             <tr>
                                <td colSpan="5" className="px-6 py-8 text-center text-gray-500">
                                    No completed interviews match your search criteria.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

// Candidate Detail View Component
const CandidateDetailView = ({ candidate, onBack }) => {
    const [emailDraft, setEmailDraft] = useState(null);
    const [isGeneratingEmail, setIsGeneratingEmail] = useState(false);
    const [emailType, setEmailType] = useState('offer'); // Tracks desired email type

    const generateEmailDraft = async (type) => {
        setIsGeneratingEmail(true);
        setEmailType(type);
        setEmailDraft(null);

        const prompt = `Based on the candidate's performance (Score: ${candidate.score}/100, Summary: "${candidate.summary}"), draft a professional follow-up email.
        The candidate's name is ${candidate.name}, for the role of ${candidate.jobRole}.
        The tone of the email should reflect a decision of: ${type === 'offer' ? 'A strong job offer, highlighting their fit and next steps.' : type === 'rejection' ? 'A polite rejection, offering brief, constructive feedback.' : 'A request for a second, deeper interview to discuss their advanced skills.'}
        Include placeholders for sender/date/signature.`;

        const systemInstruction = "You are an HR professional. Draft a concise, professional, and empathetic email. DO NOT use JSON output.";

        try {
            const draft = await callGeminiAPI(prompt, systemInstruction);
            setEmailDraft(draft);
        } catch (error) {
            setEmailDraft("Failed to generate email draft due to an API error. Please try again.");
            console.error(error);
        } finally {
            setIsGeneratingEmail(false);
        }
    };

    const EmailButton = ({ type, label, icon, onClick, disabled }) => (
        <button
            onClick={() => onClick(type)}
            disabled={disabled}
            className={`flex items-center justify-center px-4 py-2 text-sm font-semibold rounded-lg transition-colors shadow-md disabled:opacity-50
                ${type === 'offer' ? 'bg-green-600 text-white hover:bg-green-700' :
                  type === 'rejection' ? 'bg-red-500 text-white hover:bg-red-600' :
                  'bg-indigo-600 text-white hover:bg-indigo-700'
                }`}
        >
            {icon}
            {label}
        </button>
    );

    return (
        <div className="flex flex-col p-6 bg-white shadow-2xl s0pxpace-y-6 h-500px rounded-xl">
            <div className="flex items-center justify-between pb-4 border-b">
                <button onClick={onBack} className="flex items-center font-semibold text-indigo-600 hover:text-indigo-800">
                    &larr; Back to Dashboard
                </button>
                {/* FIX: Removed extra closing curly brace '}' after candidate.name */}
                <h3 className="text-2xl font-bold text-gray-800">{candidate.name}'s Full Report</h3>
            </div>

            {/* Profile and Final Summary */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                <div className="col-span-1 p-4 rounded-lg shadow-inner md:col-span-2 bg-indigo-50">
                    <h4 className="mb-2 text-xl font-semibold text-indigo-700">Final AI Summary</h4>
                    <p className="text-gray-700">{candidate.summary}</p>
                </div>
                <div className="p-4 space-y-1 rounded-lg shadow-inner bg-gray-50">
                    <h4 className="mb-2 text-xl font-semibold text-gray-700">Profile</h4>
                    <p><strong>Role:</strong> {candidate.jobRole}</p>
                    <p><strong>Email:</strong> {candidate.email}</p>
                    <p><strong>Phone:</strong> {candidate.phone || 'N/A'}</p>
                    <p><strong>Final Score:</strong> <span className="text-lg font-bold text-green-600">{candidate.score}/100</span></p>
                </div>
            </div>

            {/* AI-Powered Email Drafting Feature */}
            <div className="p-4 space-y-4 border border-indigo-200 shadow-inner rounded-xl bg-indigo-50">
                <h4 className="flex items-center text-xl font-bold text-indigo-700">
                    ✨ AI Follow-up Draft Generator
                </h4>
                <p className="text-sm text-gray-700">Select the type of email you would like to draft based on the candidate's performance.</p>
                <div className="flex flex-wrap gap-2 space-x-3">
                    <EmailButton
                        type="offer"
                        label="Draft Offer Email"
                        icon={<Briefcase className="w-4 h-4 mr-1" />}
                        onClick={generateEmailDraft}
                        disabled={isGeneratingEmail}
                    />
                    <EmailButton
                        type="second_interview"
                        label="Draft 2nd Interview Request"
                        icon={<Search className="w-4 h-4 mr-1" />}
                        onClick={generateEmailDraft}
                        disabled={isGeneratingEmail}
                    />
                    <EmailButton
                        type="rejection"
                        label="Draft Rejection Email"
                        icon={<X className="w-4 h-4 mr-1" />}
                        onClick={generateEmailDraft}
                        disabled={isGeneratingEmail}
                    />
                </div>

                {/* Email Draft Display */}
                {(isGeneratingEmail || emailDraft) && (
                    <div className="p-4 mt-4 bg-white border border-indigo-300 rounded-lg">
                        <p className="mb-2 font-semibold text-indigo-800">
                            {isGeneratingEmail ? `Generating ${emailType} draft...` : `Generated ${emailType} Draft:`}
                        </p>
                        {isGeneratingEmail ? (
                            <div className="flex items-center text-indigo-500">
                                <Loader className="w-4 h-4 mr-2 animate-spin" />
                                Synthesizing interview data...
                            </div>
                        ) : (
                            <pre className="p-3 overflow-x-auto font-mono text-sm whitespace-pre-wrap border border-gray-200 rounded-md bg-gray-50">
                                {emailDraft}
                            </pre>
                        )}
                    </div>
                )}
            </div>
            
            {/* Interview History */}
            <h4 className="pb-2 text-xl font-bold text-gray-800 border-b">Detailed Q&A History ({candidate.interviewHistory.length} Questions)</h4>
            <div className="flex-1 p-2 space-y-6 overflow-y-auto">
                {candidate.interviewHistory.map((q, index) => (
                    <div key={index} className="p-4 border border-gray-200 rounded-lg shadow-sm">
                        <div className="flex items-start justify-between mb-2">
                            <p className={`font-extrabold text-lg ${q.type === 'easy' ? 'text-green-600' : q.type === 'medium' ? 'text-yellow-600' : 'text-red-600'}`}>
                                Q{index + 1}: {q.type.toUpperCase()}
                            </p>
                            <p className="text-sm font-semibold text-gray-600">
                                Score: <span className="font-mono text-xl">{q.aiScore || 'N/A'}</span> / 100
                            </p>
                        </div>

                        <div className="mb-3">
                            <p className="font-semibold text-gray-700">Question:</p>
                            <p className="ml-2 italic text-gray-600">{q.question}</p>
                        </div>

                        <div className="p-3 mb-3 rounded-md bg-gray-50">
                            <p className="font-semibold text-gray-700">Candidate Answer (Time: {q.timeTaken || q.timeLimit}s):</p>
                            <p className="ml-2 text-gray-800 whitespace-pre-line">{q.answer || 'No answer submitted.'}</p>
                        </div>

                        <div className="pt-3 border-t">
                            <p className="font-semibold text-indigo-700">AI Feedback:</p>
                            <p className="ml-2 italic text-indigo-500">{q.aiFeedback || 'Awaiting evaluation...'}</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

// --- 6. MAIN APP COMPONENT ---

// Navigation context
const NavigationContext = createContext();

const useNavigation = () => {
  const context = useContext(NavigationContext);
  if (!context) {
    throw new Error('useNavigation must be used within NavigationProvider');
  }
  return context;
};

const App = () => {
  const [activeTab, setActiveTab] = useState('interviewer'); // Default to interviewer view
  const isHydrated = useSelector(state => state.isHydrated);
  const dispatch = useDispatch();
  
  // Define max width based on active tab
  const mainContentWidth = activeTab === 'interviewer' ? 'max-w-[95vw]' : 'max-w-5xl';
  
  const navigate = (tab) => {
    setActiveTab(tab);
  };

  // Apply Tailwind classes for base styling
  return (
    <div className="min-h-screen p-4 font-sans bg-gray-100 sm:p-8">
      <style>{`
        /* Custom scrollbar for chat history */
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f1f1;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #ccc;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #888;
        }
      `}</style>
      <header className="mb-6">
        <h1 className="flex items-center mb-1 text-4xl font-extrabold text-gray-900">
          <Briefcase className="w-8 h-8 mr-3 text-indigo-600" /> Crisp AI Interview Assistant
        </h1>
        <p className="text-gray-500">AI-Powered Full Stack Interview Simulation (React/Node)</p>
      </header>

      {/* Tab Navigation */}
      <div className="mb-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-x-4">
            <button
              onClick={() => {
                dispatch(startNewCandidate());
                setActiveTab('interviewee');
              }}
              className="px-6 py-2 font-semibold text-white transition-colors bg-green-600 rounded-lg hover:bg-green-700"
            >
              Start New Interview
            </button>
            <button
              onClick={() => setActiveTab('interviewer')}
              className="px-6 py-2 font-semibold text-white transition-colors bg-indigo-600 rounded-lg hover:bg-indigo-700"
            >
              View Dashboard
            </button>
          </div>
        </div>
        <nav className="border-b border-gray-200">
          <TabButton isActive={activeTab === 'interviewee'} onClick={() => setActiveTab('interviewee')}>
              Interviewee (Chat)
          </TabButton>
          <TabButton isActive={activeTab === 'interviewer'} onClick={() => setActiveTab('interviewer')}>
              Interviewer (Dashboard)
          </TabButton>
        </nav>
      </div>

      {/* Main Content Area */}
      <main className={`h-[75vh] w-full ${mainContentWidth} mx-auto`}>
        {isHydrated ? (
            activeTab === 'interviewee' ? 
              <IntervieweeView setActiveTab={setActiveTab} /> : 
              <InterviewerDashboard setActiveTab={setActiveTab} />
        ) : (
            <LoadingSpinner />
        )}
      </main>
    </div>
  );
};


// Root component wrapper for state management
const Root = () => {
    const { state, dispatch, isHydrated } = usePersistentState();

    return (
        <GlobalStateContext.Provider value={{...state, isHydrated}}>
            <GlobalDispatchContext.Provider value={dispatch}>
                <App />
            </GlobalDispatchContext.Provider>
        </GlobalStateContext.Provider>
    );
};

export default Root;


//i want to add css to this code 
