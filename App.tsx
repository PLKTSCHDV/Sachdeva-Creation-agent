
import React, { useState, useEffect, useRef } from 'react';
import { UploadStep, AppState } from './types';
import { generateSuitImages, editSuitImage } from './services/geminiService';
import Header from './components/Header';

const GROK_VIDEO_PROMPT = `Use the uploaded image of the model wearing the Punjabi suit as the exact visual reference.

Generate a 10-second realistic fashion display video suitable for a Punjabi suit shop / boutique.

The model, suit, embroidery, fabric texture, colors, and fit must remain 100% unchanged from the uploaded image.
Do NOT add, remove, or modify any karai / embroidery / design elements.

Motion & Posing:
• Very subtle, elegant movements only
• Slow natural breathing
• Slight hand movement or gentle dupatta adjustment
• Minimal head turn or soft eye movement
• No walking, no dramatic poses

Camera Movement:
• Slow cinematic zoom-in OR slight left-to-right pan
• Smooth and steady camera motion
• Focus remains on suit details (neck, sleeves, dupatta)

Use same background

Quality Requirements:
• Ultra-realistic video
• Natural skin texture
• Real fabric flow and folds
• No AI shimmer, no warping, no flickering
• No face distortion or body proportion changes

The final output should look like a real fashion model video shoot, suitable for shop display screens, Instagram reels, or website banners.`;

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    currentStep: UploadStep.SHIRT,
    suitData: {},
    generatedImages: [],
    selectedImageIndex: null,
    error: null,
  });

  const [editInstruction, setEditInstruction] = useState('');
  const [progress, setProgress] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');
  
  const timerRef = useRef<number | null>(null);
  const progressRef = useRef<number | null>(null);

  useEffect(() => {
    if (state.currentStep === UploadStep.GENERATING || state.currentStep === UploadStep.EDITING) {
      setElapsedSeconds(0);
      setProgress(0);
      
      // Timer for seconds display
      timerRef.current = window.setInterval(() => {
        setElapsedSeconds(prev => prev + 1);
      }, 1000);

      // Progress bar simulation - starts fast, slows down as it reaches 99%
      progressRef.current = window.setInterval(() => {
        setProgress(prev => {
          if (prev < 40) return prev + 2.5;
          if (prev < 80) return prev + 0.6;
          if (prev < 99) return prev + 0.1;
          return prev;
        });
      }, 200);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      if (progressRef.current) clearInterval(progressRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (progressRef.current) clearInterval(progressRef.current);
    };
  }, [state.currentStep]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'shirt' | 'dupatta' | 'salwar') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      setState(prev => ({
        ...prev,
        suitData: {
          ...prev.suitData,
          [`${type}Image`]: base64
        }
      }));
    };
    reader.readAsDataURL(file);
  };

  const nextStep = () => {
    if (state.currentStep === UploadStep.SHIRT) setState(prev => ({ ...prev, currentStep: UploadStep.DUPATTA }));
    else if (state.currentStep === UploadStep.DUPATTA) setState(prev => ({ ...prev, currentStep: UploadStep.SALWAR }));
    else if (state.currentStep === UploadStep.SALWAR) generateImages();
  };

  const handleBack = () => {
    if (state.currentStep === UploadStep.DUPATTA) setState(prev => ({ ...prev, currentStep: UploadStep.SHIRT }));
    else if (state.currentStep === UploadStep.SALWAR) setState(prev => ({ ...prev, currentStep: UploadStep.DUPATTA }));
    else if (state.currentStep === UploadStep.REVIEW) setState(prev => ({ ...prev, currentStep: UploadStep.SALWAR }));
    else if (state.currentStep === UploadStep.FINAL) setState(prev => ({ ...prev, currentStep: UploadStep.REVIEW }));
    else if (state.currentStep === UploadStep.SHIRT) reset();
  };

  const generateImages = async () => {
    setState(prev => ({ ...prev, currentStep: UploadStep.GENERATING, error: null }));
    try {
      const images = await generateSuitImages(state.suitData);
      // Ensure progress hits 100 before transition
      setProgress(100);
      setTimeout(() => {
        setState(prev => ({
          ...prev,
          generatedImages: images,
          currentStep: UploadStep.REVIEW
        }));
      }, 400);
    } catch (err: any) {
      setState(prev => ({ 
        ...prev, 
        error: "Failed to generate images. Please try again. / इमेज बनाने में विफल।",
        currentStep: UploadStep.SALWAR 
      }));
    }
  };

  const handleEditLook = async () => {
    if (state.selectedImageIndex === null || !editInstruction.trim()) return;
    
    setState(prev => ({ ...prev, currentStep: UploadStep.EDITING, error: null }));
    try {
      const currentImageUrl = state.generatedImages[state.selectedImageIndex].url;
      const newImageUrl = await editSuitImage(currentImageUrl, editInstruction);
      
      const updatedImages = [...state.generatedImages];
      updatedImages[state.selectedImageIndex] = {
        ...updatedImages[state.selectedImageIndex],
        url: newImageUrl,
        id: `edit-${Date.now()}`
      };

      setProgress(100);
      setTimeout(() => {
        setState(prev => ({
          ...prev,
          generatedImages: updatedImages,
          currentStep: UploadStep.FINAL
        }));
        setEditInstruction('');
      }, 400);
    } catch (err: any) {
      setState(prev => ({ 
        ...prev, 
        error: "Failed to update design. / डिजाइन अपडेट करने में विफल।",
        currentStep: UploadStep.FINAL 
      }));
    }
  };

  const approveImage = (index: number) => {
    setState(prev => ({ 
      ...prev, 
      selectedImageIndex: index,
      currentStep: UploadStep.FINAL 
    }));
  };

  const downloadImage = () => {
    if (state.selectedImageIndex === null) return;
    const link = document.createElement('a');
    link.href = state.generatedImages[state.selectedImageIndex].url;
    link.download = `sachdeva-creation-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSaveLookbook = () => {
    state.generatedImages.forEach((img, idx) => {
      setTimeout(() => {
        const link = document.createElement('a');
        link.href = img.url;
        link.download = `sachdeva-lookbook-var-${idx + 1}-${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }, idx * 400);
    });
  };

  const copyVideoPrompt = () => {
    navigator.clipboard.writeText(GROK_VIDEO_PROMPT);
    setCopyStatus('copied');
    setTimeout(() => setCopyStatus('idle'), 2000);
  };

  const reset = () => {
    setState({
      currentStep: UploadStep.SHIRT,
      suitData: {},
      generatedImages: [],
      selectedImageIndex: null,
      error: null,
    });
    setEditInstruction('');
    setProgress(0);
    setElapsedSeconds(0);
  };

  const renderBackButton = () => (
    <button 
      onClick={handleBack}
      className="absolute top-4 left-4 p-1.5 bg-gray-100 hover:bg-gray-200 rounded-full text-gray-600 shadow-sm transition-all active:scale-95 z-40"
      aria-label="Go Back"
    >
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
      </svg>
    </button>
  );

  const renderUploadStep = (title: string, hindiTitle: string, type: 'shirt' | 'dupatta' | 'salwar', isOptional = false) => {
    const hasImage = !!(state.suitData as any)[`${type}Image`];
    return (
      <div className="flex flex-col items-center bg-white p-4 rounded-2xl shadow-sm border border-gray-100 max-w-[340px] mx-auto w-full relative">
        {renderBackButton()}
        
        <div className="w-10 h-10 bg-amber-50 rounded-full flex items-center justify-center mb-3 mt-1">
          <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
        <h2 className="text-lg font-bold text-gray-800 mb-0.5">{title}</h2>
        <h3 className="text-base font-medium text-amber-700 mb-2">{hindiTitle}</h3>
        <p className="text-gray-500 text-center mb-1 text-[11px] px-2 leading-tight">
          Upload fabric photo focusing on design.
        </p>

        <div className="w-full relative group">
          <input
            type="file"
            accept="image/*"
            onChange={(e) => handleFileUpload(e, type)}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
          />
          {hasImage ? (
            <div className="relative w-full aspect-square rounded-xl overflow-hidden border-2 border-amber-500">
              <img 
                src={(state.suitData as any)[`${type}Image`]} 
                alt={title} 
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center opacity-100 transition-opacity">
                <p className="text-white text-xs font-medium text-center">Change Photo<br/>फोटो बदलें</p>
              </div>
            </div>
          ) : (
            <div className="w-full aspect-square border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center bg-gray-50 hover:border-amber-400 hover:bg-amber-50 transition-all">
              <span className="text-gray-400 font-medium text-xs">Click to upload</span>
              <span className="text-gray-300 text-[9px] mt-0.5">अपलोड के लिए क्लिक करें</span>
            </div>
          )}
        </div>

        <div className="mt-4 flex gap-2 w-full">
          {isOptional && !hasImage && (
            <button 
              onClick={() => generateImages()}
              className="flex-1 py-2.5 px-2 rounded-xl border border-gray-200 text-gray-600 font-semibold text-xs flex flex-col items-center leading-tight hover:bg-gray-50 active:scale-95 transition-all"
            >
              <span>Skip</span>
              <span className="text-[9px] font-normal opacity-70">छोड़ें</span>
            </button>
          )}
          <button
            disabled={!hasImage}
            onClick={nextStep}
            className={`flex-1 py-2.5 px-2 rounded-xl font-bold text-white shadow-lg transition-all flex flex-col items-center justify-center leading-tight ${
              hasImage ? 'bg-amber-600 hover:bg-amber-700 active:scale-95' : 'bg-gray-300 cursor-not-allowed'
            }`}
          >
            <span className="text-xs">{type === 'salwar' ? 'Generate' : 'Next'}</span>
            <span className="text-[9px] font-normal opacity-90">{type === 'salwar' ? 'बनाएं' : 'अगला'}</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col pb-8 bg-gray-50 overflow-x-hidden">
      <Header />
      
      <main className="flex-grow container mx-auto px-4">
        {state.error && (
          <div className="max-w-[340px] mx-auto mb-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-xl flex items-center shadow-sm">
            <span className="text-[10px]">{state.error}</span>
          </div>
        )}

        {(state.currentStep === UploadStep.GENERATING || state.currentStep === UploadStep.EDITING) && (
          <div className="flex flex-col items-center justify-center p-6 text-center bg-white rounded-3xl shadow-sm border border-gray-100 max-w-[340px] mx-auto relative">
            {renderBackButton()}
            <div className="relative mb-4 mt-2">
               <div className="w-14 h-14 border-4 border-amber-100 border-t-amber-600 rounded-full animate-spin"></div>
               <div className="absolute inset-0 flex items-center justify-center font-bold text-amber-700 text-[10px]">
                  {Math.round(progress)}%
               </div>
            </div>
            <h2 className="text-lg font-bold text-amber-800 mb-0.5">
              {state.currentStep === UploadStep.EDITING ? 'Updating Design...' : 'Creating Lookbook...'}
            </h2>
            <p className="text-gray-500 text-[10px] leading-relaxed mb-4">
               {state.currentStep === UploadStep.EDITING ? 'Refining embroidery and details.' : 'Matching fabric and preparing models.'}
               <br/><span className="font-mono text-amber-600">{elapsedSeconds}s elapsed</span>
            </p>
            <div className="h-2.5 w-full bg-amber-50 rounded-full overflow-hidden border border-amber-100">
               <div 
                  className="h-full bg-amber-600 transition-all duration-300 ease-out shadow-inner" 
                  style={{ width: `${progress}%` }}
               ></div>
            </div>
          </div>
        )}

        {state.currentStep === UploadStep.SHIRT && renderUploadStep("Upload Shirt", "शर्ट अपलोड करें", "shirt")}
        {state.currentStep === UploadStep.DUPATTA && renderUploadStep("Upload Dupatta", "दुपट्टा अपलोड करें", "dupatta")}
        {state.currentStep === UploadStep.SALWAR && renderUploadStep("Upload Salwar (Optional)", "सलवार अपलोड (वैकल्पिक)", "salwar", true)}

        {state.currentStep === UploadStep.REVIEW && (
          <div className="max-w-5xl mx-auto relative px-2">
            {renderBackButton()}
            <div className="text-center mb-4 mt-2">
              <h2 className="text-xl font-bold text-gray-800 leading-tight">Variations / विविधताएं</h2>
              <p className="text-gray-400 mt-0.5 text-[10px] italic leading-tight">Select a look to approve / अनुमोदित करने के लिए चुनें</p>
            </div>

            <div className="flex flex-col gap-4 mb-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {state.generatedImages.map((img, idx) => (
                  <div key={img.id} className="group relative bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 flex flex-col">
                    <img src={img.url} alt={`Option ${idx + 1}`} className="w-full aspect-[3/4] object-cover" />
                    <div className="p-2.5 mt-auto">
                      <button
                        onClick={() => approveImage(idx)}
                        className="w-full py-2.5 bg-amber-600 text-white rounded-xl font-bold text-xs shadow-md hover:bg-amber-700 active:scale-95 transition-all flex flex-col items-center leading-tight"
                      >
                        <span>Approve Look</span>
                        <span className="text-[9px] font-normal opacity-90">लुक को अनुमोदित करें</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <button 
                onClick={handleSaveLookbook}
                className="w-full max-w-[340px] mx-auto py-2.5 px-4 bg-emerald-600 text-white rounded-xl font-bold shadow-lg flex items-center justify-center gap-2 hover:bg-emerald-700 active:scale-95 transition-all"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                <div className="flex flex-col items-center leading-tight">
                  <span className="text-xs">Save Lookbook</span>
                  <span className="text-[9px] font-normal">लुकबुक सेव करें</span>
                </div>
              </button>
            </div>
            
            <div className="flex justify-center gap-4 py-2">
               <button onClick={reset} className="text-gray-500 text-[11px] font-semibold underline underline-offset-4">Start Over</button>
            </div>
          </div>
        )}

        {state.currentStep === UploadStep.FINAL && state.selectedImageIndex !== null && (
          <div className="max-w-[340px] mx-auto flex flex-col items-center relative px-1">
            {renderBackButton()}
            <div className="bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-xl mb-3 mt-1 flex items-center w-full shadow-sm">
               <svg className="w-4 h-4 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
               </svg>
               <span className="font-bold text-[11px]">Look Approved! / अनुमोदित!</span>
            </div>
            
            <div className="w-full space-y-4">
              <div className="w-full aspect-[3/4] bg-gray-100 rounded-[24px] overflow-hidden shadow-lg border-2 border-white relative">
                <img 
                  src={state.generatedImages[state.selectedImageIndex].url} 
                  alt="Approved look"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="bg-white p-3 rounded-2xl border border-gray-100 shadow-sm w-full">
                <label className="block text-[10px] font-bold text-gray-700 mb-1">
                   Slight Updates (Embroidery / Design)
                </label>
                <textarea 
                  value={editInstruction}
                  onChange={(e) => setEditInstruction(e.target.value)}
                  placeholder="e.g. Add golden lace to dupatta"
                  className="w-full text-xs p-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-1 focus:ring-amber-500 outline-none resize-none h-16"
                />
                <button 
                  onClick={handleEditLook}
                  disabled={!editInstruction.trim()}
                  className="w-full mt-2 py-2 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg text-xs font-bold hover:bg-amber-100 transition-colors disabled:opacity-50 active:scale-95"
                >
                  Update Look / डिजाइन बदलें
                </button>
              </div>

              <div className="bg-amber-50 p-3 rounded-2xl border border-amber-100 shadow-sm w-full">
                <h4 className="text-[10px] font-bold text-amber-900 mb-1 flex items-center gap-1">
                   <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" /></svg>
                   Professional Video Generation
                </h4>
                <p className="text-[9px] text-amber-800 mb-3 leading-tight opacity-80">
                   1. Download image <br/>
                   2. Copy Prompt <br/>
                   3. Paste in Grok AI
                </p>
                <div className="flex flex-col gap-1.5">
                   <button 
                     onClick={copyVideoPrompt}
                     className="py-2 bg-white text-amber-800 border border-amber-200 rounded-lg text-xs font-bold flex items-center justify-center gap-2 hover:bg-amber-50 active:scale-95 transition-all"
                   >
                     {copyStatus === 'copied' ? 'Prompt Copied!' : 'Copy Video Prompt'}
                   </button>
                   <a 
                     href="https://grok.com/?referrer=website" 
                     target="_blank" 
                     rel="noopener noreferrer"
                     className="py-2 bg-gray-900 text-white rounded-lg text-xs font-bold text-center hover:bg-black active:scale-95 transition-all"
                   >
                     Open Grok AI (grok.com)
                   </a>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <button 
                  onClick={downloadImage}
                  className="w-full py-3.5 bg-amber-600 text-white rounded-2xl font-bold shadow-md hover:bg-amber-700 flex flex-col items-center justify-center leading-tight gap-0.5 active:scale-95 transition-all"
                >
                  <span className="text-xs">Download Image</span>
                  <span className="text-[9px] font-normal opacity-90">इमेज डाउनलोड करें</span>
                </button>

                <div className="flex justify-center gap-6 mt-1">
                  <button onClick={reset} className="text-gray-500 text-[10px] font-semibold underline">New Suit</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
