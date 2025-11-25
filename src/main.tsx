import React, { useState, useEffect, useCallback } from 'react';
import ReactDOM from 'react-dom/client';
import { GoogleGenerativeAI } from "@google/generative-ai";
import './index.css';

// ----------------------------------------------------------------------
// TYPES & CONFIG
// ----------------------------------------------------------------------

interface SavedSketch {
  id: string;
  imageUrl: string;
  prompt: string;
  generatedPrompt: string;
  style: DiagramStyle;
  timestamp: number;
}

interface GenerationState {
  status: 'idle' | 'generating_prompt' | 'generating_image' | 'completed' | 'error';
  error?: string;
  imageUrl?: string;
  generatedPrompt?: string;
}

enum DiagramStyle {
  ANATOMICAL = 'Anatomical/Biological',
  MECHANICAL = 'Mechanical/Engineering',
  CARTOGRAPHIC = 'Map/Cartographic',
  ARCHITECTURAL = 'Architectural/Geometric',
  SOFTWARE = 'Software/Code Architecture'
}

// ----------------------------------------------------------------------
// GEMINI SERVICE
// ----------------------------------------------------------------------

const getAiClient = () => {
  // Use the environment variable as per strict guidelines
  return new GoogleGenerativeAI(import.meta.env.VITE_API_KEY);
};

const checkApiKey = async (): Promise<boolean> => {
  // Check if API key is available in environment
  if (import.meta.env.VITE_API_KEY) {
    return true;
  }
  const win = window as any;
  if (win.aistudio && win.aistudio.hasSelectedApiKey) {
    return await win.aistudio.hasSelectedApiKey();
  }
  return false;
};

const selectApiKey = async (): Promise<void> => {
  const win = window as any;
  if (win.aistudio && win.aistudio.openSelectKey) {
    await win.aistudio.openSelectKey();
  } else {
    console.error("AI Studio API Key selection not available.");
  }
};

/**
 * Step 1: Use the text model to convert the user's passage into a rich visual description
 * tailored for a Da Vinci style sketch using best practices for Gemini image generation.
 */
const generateVisualPrompt = async (passage: string, style: DiagramStyle): Promise<string> => {
  const ai = getAiClient();

  // Using gemini-3-pro-preview for complex reasoning to build the perfect prompt
  const model = ai.getGenerativeModel({
    model: "gemini-3-pro-preview",
    systemInstruction: `You are an expert in Leonardo Da Vinci's visual documentation style and Gemini image generation prompting.

CRITICAL PROMPTING PRINCIPLES:
1. Write as a NARRATIVE SCENE DESCRIPTION, not a keyword list
2. Use PHOTOGRAPHIC LANGUAGE: camera angle, lighting, composition, perspective
3. Be EXTREMELY SPECIFIC about text rendering and legibility
4. Describe the scene as if directing a photographer

DA VINCI VISUAL CHARACTERISTICS:
- Aged parchment paper (cream/beige, with subtle stains and wear)
- Brown ink technical drawings with fine cross-hatching for shading
- Multiple views: top, side, cross-section, detail callouts
- Handwritten annotations in Italian Renaissance script (must be CRYSTAL CLEAR and LEGIBLE)
- Mirror writing style in margins (but still readable)
- Numbered reference points (1, 2, 3, etc.) connecting text to diagram elements
- Clean, precise linework showing engineering understanding
- Geometric construction lines visible

TEXT CONTENT REQUIREMENTS (CRITICAL):
ALL text must be:
- LEGIBLE in clear handwritten Italian Renaissance style
- RELEVANT to the specific concept being illustrated
- LOGICALLY ORGANIZED following a mnemonic pattern:
  * Title at top center (the main concept name)
  * Key components labeled with numbers (1, 2, 3...)
  * Corresponding numbered notes in margins explaining each component
  * Function descriptions next to relevant parts
  * Material specifications where applicable
  * Measurements or proportions noted
  * Operating principles explained in side notes
- STRATEGICALLY PLACED to avoid overlapping with diagrams
- Written in mixed Italian/Latin terms appropriate to Da Vinci's era

MNEMONIC ORGANIZATION PATTERN:
1. Top section: Title and overview description
2. Left margin: Components list (numbered 1-5+)
3. Right margin: Functions and principles
4. Bottom: Summary notes or alternative designs
5. Labels should connect to diagram with thin leader lines

COMPOSITION GUIDELINES:
- Flat lay, directly overhead view of an open notebook page
- Even, soft lighting as if photographed in a museum
- High contrast between brown ink and cream paper
- Sharp focus on ALL text making every word readable
- Professional archival photography style
- All handwritten text should be clear enough to read individual words

OUTPUT FORMAT:
Create a single coherent paragraph describing the complete scene. Start with the camera/viewing perspective, describe the page layout, then the main diagram, then SPECIFICALLY describe what text appears WHERE and what it says (be detailed about text content and placement).`,
  });

  const styleGuide = {
    [DiagramStyle.ANATOMICAL]: "showing anatomical cross-sections, muscle groups, skeletal structure with labeled parts",
    [DiagramStyle.MECHANICAL]: "showing mechanical components, gears, levers, movement arrows, and force diagrams",
    [DiagramStyle.CARTOGRAPHIC]: "showing topographical features, compass rose, scale markers, and geographical annotations",
    [DiagramStyle.ARCHITECTURAL]: "showing floor plans, elevations, geometric proportions, and structural details",
    [DiagramStyle.SOFTWARE]: "showing flowcharts, system architecture, data flows, and algorithm logic as technical blueprints"
  };

  const userPrompt = `Create a detailed Gemini image generation prompt for this concept:

"${passage}"

Style focus: ${styleGuide[style]}

CRITICAL REQUIREMENTS:
1. Write as a COMPLETE NARRATIVE SCENE with photographic language
2. Ensure ALL text is LEGIBLE, CLEAR, and READABLE - describe exactly what words appear
3. Specify a LOGICAL, MNEMONIC organization of text:
   - Title at top
   - Numbered component list in left margin (1, 2, 3...)
   - Function notes in right margin
   - Labels with leader lines pointing to diagram parts
   - All text must be RELEVANT to "${passage}"
4. Describe it like directing a museum photographer capturing a real Da Vinci page
5. Be SPECIFIC about what text content appears in each location - don't just say "annotations", say what the annotations actually say

Example of good text specification: "In the left margin, numbered notes read: '1. Ala principale - main wing structure', '2. Giuntura mobile - flexible joint', '3. Telaio in legno - wooden frame'"`;


  const result = await model.generateContent(userPrompt);
  const response = await result.response;

  return response.text() || "A photograph of an aged parchment page from Leonardo da Vinci's notebook, showing a detailed technical sketch in brown ink with legible handwritten annotations.";
};

/**
 * Step 2: Generate the actual image using gemini-3-pro-image-preview.
 * This model supports high-resolution 2K generation.
 */
const generateDavinciDiagram = async (visualPrompt: string): Promise<string> => {
  const ai = getAiClient();

  console.log("Attempting image generation with prompt:", visualPrompt.substring(0, 200) + "...");

  // Using gemini-3-pro-image-preview for image generation
  const model = ai.getGenerativeModel({
    model: "gemini-3-pro-image-preview",
  });

  console.log("Generating image with gemini-3-pro-image-preview...");

  const result = await model.generateContent(visualPrompt);
  const response = await result.response;

  console.log("Response received, extracting image data...");

  // Extract image from response
  const candidates = response.candidates;
  if (candidates && candidates.length > 0) {
    const parts = candidates[0].content.parts;
    for (const part of parts) {
      if (part.inlineData) {
        console.log("Image successfully generated!");
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
  }

  throw new Error("No image data found in response");
};

// ----------------------------------------------------------------------
// LOCALSTORAGE UTILITIES
// ----------------------------------------------------------------------

const STORAGE_KEY = 'davinci_saved_sketches';

const saveSketches = (sketches: SavedSketch[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sketches));
  } catch (error) {
    console.error('Failed to save sketches:', error);
  }
};

const loadSketches = (): SavedSketch[] => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Failed to load sketches:', error);
    return [];
  }
};

const saveNewSketch = (sketch: Omit<SavedSketch, 'id' | 'timestamp'>): SavedSketch => {
  const sketches = loadSketches();
  const newSketch: SavedSketch = {
    ...sketch,
    id: crypto.randomUUID(),
    timestamp: Date.now()
  };
  sketches.unshift(newSketch); // Add to beginning
  saveSketches(sketches);
  return newSketch;
};

const deleteSketch = (id: string): void => {
  const sketches = loadSketches();
  saveSketches(sketches.filter(s => s.id !== id));
};

// ----------------------------------------------------------------------
// COMPONENTS
// ----------------------------------------------------------------------

interface ParchmentProps {
  children: React.ReactNode;
  className?: string;
}

const Parchment: React.FC<ParchmentProps> = ({ children, className = '' }) => {
  return (
    <div className={`relative p-4 sm:p-6 md:p-8 lg:p-12 shadow-2xl rounded-sm overflow-hidden ${className}`}
         style={{
           backgroundColor: '#f3e5ab', // Base parchment color
           backgroundImage: `
             linear-gradient(to right, rgba(0,0,0,0.05) 1px, transparent 1px),
             linear-gradient(to bottom, rgba(0,0,0,0.05) 1px, transparent 1px),
             radial-gradient(circle, rgba(139, 69, 19, 0.05) 1px, transparent 1px)
           `,
           backgroundSize: '40px 40px, 40px 40px, 4px 4px',
           boxShadow: 'inset 0 0 120px rgba(88, 59, 30, 0.2), 0 10px 30px rgba(0,0,0,0.5)'
         }}>
      {/* Ragged edge effect at top */}
      <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-b from-[#8b5a2b33] to-transparent pointer-events-none" />

      {/* Content */}
      <div className="relative z-10">
        {children}
      </div>

      {/* Watermark/Texture overlay */}
      <div className="absolute inset-0 pointer-events-none opacity-10"
           style={{
             filter: 'contrast(150%) brightness(90%) sepia(50%)',
             backgroundImage: 'url("https://www.transparenttextures.com/patterns/aged-paper.png")'
           }}
      />
    </div>
  );
};

interface BookPageProps {
  sketch: SavedSketch;
  onDelete: (id: string) => void;
  onDownload: (url: string) => void;
  side: 'left' | 'right';
}

const BookPage: React.FC<BookPageProps> = ({ sketch, onDelete, onDownload, side }) => {
  return (
    <div className={`h-full w-full p-2 sm:p-4 md:p-6 flex flex-col ${side === 'left' ? 'border-r-2' : 'border-l-2'} border-[#8b5a2b]`}
         style={{
           backgroundColor: '#fdf5e6',
           backgroundImage: `
             linear-gradient(to right, rgba(139, 90, 43, 0.03) 1px, transparent 1px),
             linear-gradient(to bottom, rgba(139, 90, 43, 0.03) 1px, transparent 1px)
           `,
           backgroundSize: '20px 20px'
         }}>
      <div className="flex-1 flex flex-col">
        <img
          src={sketch.imageUrl}
          alt="Sketch"
          className="w-full flex-1 object-contain mb-4 sepia filter contrast-[0.9] brightness-[0.95]"
          style={{ maxHeight: '60%' }}
        />
        <div className="space-y-1 sm:space-y-2 border-t-2 border-[#8b5a2b66] pt-2 sm:pt-3">
          <p className="font-hand text-xs sm:text-sm text-[#3e2b1d] line-clamp-2 sm:line-clamp-3">{sketch.prompt}</p>
          <p className="font-serif text-[10px] sm:text-xs text-[#8b5a2b] italic">{sketch.style}</p>
          <p className="font-serif text-[10px] sm:text-xs text-[#8b5a2b]">
            {new Date(sketch.timestamp).toLocaleDateString()}
          </p>
        </div>
      </div>
      <div className="flex gap-1 sm:gap-2 mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-[#8b5a2b33]">
        <button
          onClick={() => onDownload(sketch.imageUrl)}
          className="flex-1 px-2 sm:px-3 py-1 sm:py-2 text-[10px] sm:text-xs border border-[#8b5a2b] text-[#5c4033] hover:bg-[#8b5a2b11] font-davinci transition-colors"
        >
          Download
        </button>
        <button
          onClick={() => onDelete(sketch.id)}
          className="flex-1 px-2 sm:px-3 py-1 sm:py-2 text-[10px] sm:text-xs border border-red-800 text-red-900 hover:bg-red-900/10 font-davinci transition-colors"
        >
          Delete
        </button>
      </div>
    </div>
  );
};

interface NotebookProps {
  sketches: SavedSketch[];
  onDelete: (id: string) => void;
  onDownload: (url: string) => void;
}

const Notebook: React.FC<NotebookProps> = ({ sketches, onDelete, onDownload }) => {
  const [currentPage, setCurrentPage] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);
  const [flipDirection, setFlipDirection] = useState<'forward' | 'backward'>('forward');

  // Organize sketches into pages (2 per spread)
  const pages: (SavedSketch | null)[][] = [];
  for (let i = 0; i < sketches.length; i += 2) {
    pages.push([sketches[i], sketches[i + 1] || null]);
  }

  const totalPages = pages.length;

  const flipToNext = () => {
    if (currentPage < totalPages - 1 && !isFlipping) {
      setFlipDirection('forward');
      setIsFlipping(true);
      setTimeout(() => {
        setCurrentPage(prev => prev + 1);
        setIsFlipping(false);
      }, 600);
    }
  };

  const flipToPrevious = () => {
    if (currentPage > 0 && !isFlipping) {
      setFlipDirection('backward');
      setIsFlipping(true);
      setTimeout(() => {
        setCurrentPage(prev => prev - 1);
        setIsFlipping(false);
      }, 600);
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        flipToNext();
      } else if (e.key === 'ArrowLeft') {
        flipToPrevious();
      }
    };
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [currentPage, isFlipping, totalPages]);

  if (sketches.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center opacity-50 py-12">
          <p className="font-davinci text-xl text-[#8b5a2b]">No saved sketches yet...</p>
          <p className="font-serif text-[#8b5a2b] mt-2">Create your first masterpiece!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col items-center justify-center p-2 sm:p-4">
      {/* Book Container */}
      <div className="relative w-full max-w-6xl" style={{ perspective: '2000px' }}>
        {/* Book */}
        <div className="relative flex shadow-2xl w-full aspect-[4/3] max-h-[80vh]"
             style={{
               transformStyle: 'preserve-3d'
             }}>

          {/* Book Spine/Binding */}
          <div className="absolute left-1/2 top-0 bottom-0 w-8 -ml-4 bg-gradient-to-r from-[#3e2b1d] via-[#5c4033] to-[#3e2b1d] z-20 shadow-lg"
               style={{
                 boxShadow: 'inset 0 0 20px rgba(0,0,0,0.5), 0 0 10px rgba(0,0,0,0.3)'
               }}>
            {/* Binding rings */}
            {[...Array(5)].map((_, i) => (
              <div key={i}
                   className="absolute left-1/2 w-3 h-3 bg-[#8b5a2b] rounded-full -ml-1.5 border border-[#3e2b1d]"
                   style={{ top: `${15 + i * 18}%` }}
              />
            ))}
          </div>

          {/* Left Page */}
          <div className="w-1/2 h-full relative"
               style={{
                 transformStyle: 'preserve-3d',
                 transform: isFlipping && flipDirection === 'backward'
                   ? 'rotateY(-25deg)'
                   : 'rotateY(0deg)',
                 transition: 'transform 0.6s ease-in-out',
                 transformOrigin: 'right center'
               }}>
            {pages[currentPage]?.[0] && (
              <BookPage
                sketch={pages[currentPage][0]!}
                onDelete={onDelete}
                onDownload={onDownload}
                side="left"
              />
            )}
          </div>

          {/* Right Page */}
          <div className="w-1/2 h-full relative"
               style={{
                 transformStyle: 'preserve-3d',
                 transform: isFlipping && flipDirection === 'forward'
                   ? 'rotateY(25deg)'
                   : 'rotateY(0deg)',
                 transition: 'transform 0.6s ease-in-out',
                 transformOrigin: 'left center'
               }}>
            {pages[currentPage]?.[1] && (
              <BookPage
                sketch={pages[currentPage][1]!}
                onDelete={onDelete}
                onDownload={onDownload}
                side="right"
              />
            )}
          </div>

          {/* Page turning animation overlay */}
          {isFlipping && (
            <div className="absolute inset-0 pointer-events-none z-10"
                 style={{
                   background: flipDirection === 'forward'
                     ? 'linear-gradient(to right, transparent 45%, rgba(0,0,0,0.1) 50%, transparent 55%)'
                     : 'linear-gradient(to left, transparent 45%, rgba(0,0,0,0.1) 50%, transparent 55%)',
                   animation: 'shimmer 0.6s ease-in-out'
                 }}
            />
          )}
        </div>

        {/* Navigation Controls */}
        <div className="absolute top-1/2 -translate-y-1/2 left-0 right-0 flex justify-between px-2"
             style={{ width: '100%', pointerEvents: 'none' }}>
          <button
            onClick={flipToPrevious}
            disabled={currentPage === 0 || isFlipping}
            className="font-davinci text-2xl sm:text-3xl md:text-4xl text-[#5c4033] hover:text-[#3e2b1d] disabled:opacity-30 disabled:cursor-not-allowed transition-all transform hover:scale-125 active:scale-95 bg-[#f3e5ab] rounded-full w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 flex items-center justify-center shadow-lg disabled:hover:scale-100"
            style={{
              pointerEvents: 'auto',
              marginLeft: '-16px'
            }}
          >
            ‹
          </button>
          <button
            onClick={flipToNext}
            disabled={currentPage >= totalPages - 1 || isFlipping}
            className="font-davinci text-2xl sm:text-3xl md:text-4xl text-[#5c4033] hover:text-[#3e2b1d] disabled:opacity-30 disabled:cursor-not-allowed transition-all transform hover:scale-125 active:scale-95 bg-[#f3e5ab] rounded-full w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 flex items-center justify-center shadow-lg disabled:hover:scale-100"
            style={{
              pointerEvents: 'auto',
              marginRight: '-16px'
            }}
          >
            ›
          </button>
        </div>

        {/* Page Counter */}
        <div className="text-center mt-2 sm:mt-4 md:mt-6 font-hand text-[#5c4033] text-sm sm:text-base md:text-lg">
          Page {currentPage * 2 + 1}-{Math.min(currentPage * 2 + 2, sketches.length)} of {sketches.length}
        </div>
      </div>

      {/* Keyboard hints */}
      <div className="mt-4 text-center text-xs text-[#8b5a2b] font-serif opacity-70">
        Use arrow keys ← → to flip pages
      </div>
    </div>
  );
};

interface InkButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary';
  isLoading?: boolean;
}

const InkButton: React.FC<InkButtonProps> = ({
  children,
  variant = 'primary',
  isLoading,
  className = '',
  disabled,
  ...props
}) => {
  const baseClasses = "relative px-4 sm:px-6 py-2 sm:py-3 font-davinci text-base sm:text-lg md:text-xl tracking-wider transition-all duration-300 transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed group";

  const variants = {
    primary: "text-[#3e2b1d] border-2 border-[#5c4033] hover:bg-[#5c4033] hover:text-[#f3e5ab]",
    secondary: "text-[#5c4033] border border-[#8b5a2b] hover:bg-[#8b5a2b11]"
  };

  return (
    <button
      className={`${baseClasses} ${variants[variant]} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {/* Sketchy border effect */}
      <span className="absolute inset-0 border border-[#3e2b1d] opacity-50 transform translate-x-1 translate-y-1 pointer-events-none group-hover:translate-x-0 group-hover:translate-y-0 transition-transform"></span>

      <span className="relative flex items-center justify-center gap-2">
        {isLoading && (
          <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        )}
        {children}
      </span>
    </button>
  );
};

// ----------------------------------------------------------------------
// MAIN APP COMPONENT
// ----------------------------------------------------------------------

const App: React.FC = () => {
  const [hasKey, setHasKey] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'create' | 'gallery'>('create');
  const [savedSketches, setSavedSketches] = useState<SavedSketch[]>([]);
  const [inputText, setInputText] = useState<string>("");
  const [selectedStyle, setSelectedStyle] = useState<DiagramStyle>(DiagramStyle.MECHANICAL);
  const [state, setState] = useState<GenerationState>({ status: 'idle' });

  // Check for API key on mount
  useEffect(() => {
    const verifyKey = async () => {
      const exists = await checkApiKey();
      setHasKey(exists);
    };
    verifyKey();
  }, []);

  // Load saved sketches on mount
  useEffect(() => {
    setSavedSketches(loadSketches());
  }, []);

  // Keyboard navigation for gallery
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (viewMode === 'gallery' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault();
        // The Notebook component will handle this through its own useEffect
      }
    };
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [viewMode]);

  const handleKeySelection = async () => {
    try {
      await selectApiKey();
      // Assume success if no error thrown, or re-verify
      setHasKey(true);
    } catch (e) {
      console.error("Failed to select API key", e);
      // If user cancelled or failed, we might need to reset
      setHasKey(false);
    }
  };

  const handleGenerate = useCallback(async () => {
    if (!inputText.trim()) return;

    console.log("Starting generation process...");
    setState({ status: 'generating_prompt' });

    try {
      // 1. Convert text to visual prompt
      console.log("Step 1: Generating visual prompt...");
      const visualPrompt = await generateVisualPrompt(inputText, selectedStyle);
      console.log("Visual prompt generated:", visualPrompt);
      setState({ status: 'generating_image', generatedPrompt: visualPrompt });

      // 2. Generate image
      console.log("Step 2: Generating image...");
      const imageUrl = await generateDavinciDiagram(visualPrompt);
      console.log("Image generated successfully");

      // 3. Save to localStorage
      const savedSketch = saveNewSketch({
        imageUrl,
        prompt: inputText,
        generatedPrompt: visualPrompt,
        style: selectedStyle
      });
      setSavedSketches(prev => [savedSketch, ...prev]);

      setState({ status: 'completed', imageUrl, generatedPrompt: visualPrompt });

    } catch (error: any) {
      console.error("Generation error:", error);
      console.error("Error details:", {
        message: error.message,
        status: error.status,
        statusText: error.statusText,
        stack: error.stack
      });

      let errorMsg = "An error occurred while creating your masterpiece.";

      if (error.message?.includes("Requested entity was not found") || error.message?.includes("404")) {
        errorMsg = "Model not found. The specified Gemini model may not be available.";
      } else if (error.message?.includes("API key")) {
        errorMsg = "API Key error. Please check your API key configuration.";
        setHasKey(false);
      } else if (error.message) {
        errorMsg = `Error: ${error.message}`;
      }

      setState({ status: 'error', error: errorMsg });
    }
  }, [inputText, selectedStyle]);

  const handleDownload = (imageUrl?: string) => {
    const url = imageUrl || state.imageUrl;
    if (url) {
      const link = document.createElement('a');
      link.href = url;
      link.download = `davinci-sketch-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleDeleteSketch = (id: string) => {
    deleteSketch(id);
    setSavedSketches(prev => prev.filter(s => s.id !== id));
  };

  if (!hasKey) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[#2a2520]">
        <Parchment className="max-w-xl w-full text-center">
          <h1 className="text-4xl font-davinci text-[#3e2b1d] mb-4">DaVinci Flow</h1>
          <p className="text-[#5c4033] font-serif italic text-lg mb-8">
            "Simplicity is the ultimate sophistication." <br/>
            To begin your sketches, please grant access to your studio.
          </p>
          <div className="flex flex-col items-center gap-4">
            <InkButton onClick={handleKeySelection}>Select API Key</InkButton>
            <p className="text-xs text-[#8b5a2b] mt-4 max-w-sm">
              Note: This application requires a paid Google Cloud Project for the Gemini Pro Image model (Veo/Imagen equivalent).
              <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="underline hover:text-[#3e2b1d]"> Read Billing Docs</a>.
            </p>
          </div>
        </Parchment>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      {/* Navigation Bar */}
      <div className="flex gap-2 sm:gap-4 p-2 sm:p-4 justify-center bg-[#2a2520] z-10">
        <InkButton
          variant={viewMode === 'create' ? 'primary' : 'secondary'}
          onClick={() => setViewMode('create')}
        >
          Create New
        </InkButton>
        <InkButton
          variant={viewMode === 'gallery' ? 'primary' : 'secondary'}
          onClick={() => setViewMode('gallery')}
        >
          Gallery ({savedSketches.length})
        </InkButton>
      </div>

      {/* Gallery View - Fullscreen with Graph Paper */}
      {viewMode === 'gallery' && (
        <div className="flex-1 overflow-hidden"
             style={{
               backgroundColor: '#f3e5ab',
               backgroundImage: `
                 linear-gradient(to right, rgba(0,0,0,0.05) 1px, transparent 1px),
                 linear-gradient(to bottom, rgba(0,0,0,0.05) 1px, transparent 1px),
                 radial-gradient(circle, rgba(139, 69, 19, 0.05) 1px, transparent 1px)
               `,
               backgroundSize: '40px 40px, 40px 40px, 4px 4px',
               boxShadow: 'inset 0 0 120px rgba(88, 59, 30, 0.2)'
             }}>
          <Notebook
            sketches={savedSketches}
            onDelete={handleDeleteSketch}
            onDownload={handleDownload}
          />
        </div>
      )}

      {/* Create View */}
      {viewMode === 'create' && (
        <div className="flex-1 bg-[#2a2520] p-2 sm:p-4 overflow-hidden">
          <div className="h-full grid grid-cols-1 lg:grid-cols-2 gap-2 sm:gap-4">

            {/* Left Column: Input */}
            <div className="flex flex-col h-full min-h-0">
              <Parchment className="flex-1 overflow-auto">
                <header className="mb-4 sm:mb-6 border-b border-[#8b5a2b33] pb-3 sm:pb-4">
                  <h1 className="text-2xl sm:text-3xl md:text-4xl font-davinci text-[#3e2b1d]">The Notebook</h1>
                  <p className="text-[#5c4033] font-hand text-base sm:text-lg md:text-xl mt-1">Describe your invention or idea...</p>
                </header>

            <div className="space-y-4 sm:space-y-6">
              <div>
                <label className="block font-davinci text-base sm:text-lg text-[#3e2b1d] mb-2">Subject Matter</label>
                <textarea
                  className="w-full h-32 sm:h-40 bg-transparent border-2 border-[#8b5a2b] p-3 sm:p-4 font-hand text-base sm:text-lg md:text-xl text-[#2a2520] placeholder-[#8b5a2b88] focus:outline-none focus:border-[#3e2b1d] focus:ring-0 resize-none rounded-sm"
                  placeholder="E.g. A flying machine that uses the principles of a bat's wing structure to glide through the air..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                />
              </div>

              <div>
                <label className="block font-davinci text-base sm:text-lg text-[#3e2b1d] mb-2">Artistic Direction</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                  {Object.entries(DiagramStyle).map(([key, value]) => (
                    <button
                      key={key}
                      onClick={() => setSelectedStyle(value)}
                      className={`p-2 sm:p-3 text-left font-serif text-xs sm:text-sm border transition-all ${
                        selectedStyle === value
                          ? 'bg-[#5c4033] text-[#f3e5ab] border-[#3e2b1d]'
                          : 'bg-transparent text-[#5c4033] border-[#8b5a2b66] hover:border-[#8b5a2b]'
                      }`}
                    >
                      {value}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 sm:pt-4 flex justify-end">
                <InkButton
                  onClick={handleGenerate}
                  isLoading={state.status === 'generating_prompt' || state.status === 'generating_image'}
                  disabled={!inputText.trim()}
                >
                  {state.status === 'generating_prompt' ? 'Studying Text...' :
                   state.status === 'generating_image' ? 'Sketching...' : 'Generate Diagram'}
                </InkButton>
              </div>

              {state.error && (
                <div className="bg-red-900/10 border border-red-800/20 p-4 rounded text-red-900 font-serif">
                  {state.error}
                </div>
              )}
            </div>
          </Parchment>
        </div>

        {/* Right Column: Output */}
        <div className="flex flex-col h-full min-h-0">
          <Parchment className="flex-1 flex flex-col justify-center items-center relative">
            {state.status === 'idle' && (
              <div className="text-center opacity-50">
                <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 mx-auto border-2 sm:border-4 border-[#8b5a2b] rounded-full flex items-center justify-center mb-3 sm:mb-4">
                  <span className="font-davinci text-2xl sm:text-3xl md:text-4xl text-[#8b5a2b]">?</span>
                </div>
                <p className="font-davinci text-base sm:text-lg md:text-xl text-[#8b5a2b]">Awaiting your input...</p>
              </div>
            )}

            {(state.status === 'generating_prompt' || state.status === 'generating_image') && (
              <div className="text-center">
                 <div className="animate-pulse mb-4 sm:mb-6">
                    {/* Simple geometric drawing animation */}
                    <svg width="80" height="80" viewBox="0 0 100 100" className="mx-auto text-[#5c4033] sm:w-[100px] sm:h-[100px]">
                      <circle cx="50" cy="50" r="40" stroke="currentColor" strokeWidth="2" fill="none" className="animate-[spin_4s_linear_infinite]" />
                      <rect x="27" y="27" width="46" height="46" stroke="currentColor" strokeWidth="2" fill="none" className="animate-[spin_3s_reverse_infinite]" />
                      <path d="M50 10 L90 90 L10 90 Z" stroke="currentColor" strokeWidth="2" fill="none" className="animate-[spin_5s_linear_infinite]" />
                    </svg>
                 </div>
                 <p className="font-hand text-lg sm:text-xl md:text-2xl text-[#3e2b1d]">
                   {state.status === 'generating_prompt' ? "Analyzing the structure..." : "Inking the parchment..."}
                 </p>
              </div>
            )}

            {state.status === 'completed' && state.imageUrl && (
              <div className="w-full h-full flex flex-col">
                <div className="relative group flex-1 flex items-center justify-center overflow-hidden border-2 sm:border-4 border-double border-[#5c4033] p-1 sm:p-2 bg-[#fdf5e6]">
                  <img
                    src={state.imageUrl}
                    alt="Generated Da Vinci Diagram"
                    className="max-w-full max-h-full object-contain sepia filter contrast-[0.9] brightness-[0.95]"
                  />
                  {/* Overlay for actions */}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 sm:gap-4">
                     <button
                      onClick={handleDownload}
                      className="bg-[#f3e5ab] text-[#3e2b1d] px-3 sm:px-4 py-2 text-sm sm:text-base font-davinci rounded hover:bg-white transition-colors"
                     >
                       Download Sketch
                     </button>
                  </div>
                </div>

                <div className="mt-2 sm:mt-4 border-t border-[#8b5a2b33] pt-2">
                  <p className="font-davinci text-[#5c4033] text-xs sm:text-sm opacity-70">
                    Figure 1.1: Automated Visualization
                  </p>
                </div>
              </div>
            )}
          </Parchment>
        </div>

          </div>
        </div>
      )}

    </div>
  );
};

// ----------------------------------------------------------------------
// ROOT MOUNT
// ----------------------------------------------------------------------

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
