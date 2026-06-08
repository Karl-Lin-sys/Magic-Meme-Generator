import { useState, useRef } from "react";
import html2canvas from "html2canvas";
import { Download, Sparkles, ImagePlus, Loader2, Type, LayoutTemplate } from "lucide-react";
import { MemeCaption, TEMPLATES, MemeTemplate } from "./types";

export default function App() {
  const [image, setImage] = useState<{ base64: string; mimeType: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetchingTemplate, setFetchingTemplate] = useState(false);
  const [captions, setCaptions] = useState<MemeCaption[]>([]);
  const [currentTopText, setCurrentTopText] = useState("");
  const [currentBottomText, setCurrentBottomText] = useState("");
  const memeRef = useRef<HTMLDivElement>(null);
  
  // Handle file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please upload an image file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result && typeof event.target.result === "string") {
        setImage({ base64: event.target.result, mimeType: file.type });
        setCaptions([]);
        setCurrentTopText("");
        setCurrentBottomText("");
      }
    };
    reader.readAsDataURL(file);
    // Reset file input
    e.target.value = '';
  };

  // Handle template selection
  const handleTemplateSelect = async (template: MemeTemplate) => {
    setFetchingTemplate(true);
    try {
      const res = await fetch("/api/proxy-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: template.url })
      });
      if (!res.ok) throw new Error("Failed to load template");
      
      const data = await res.json();
      setImage({ base64: data.base64, mimeType: data.mimeType });
      setCaptions([]);
      setCurrentTopText("");
      setCurrentBottomText("");
    } catch (err) {
      console.error(err);
      alert("Error loading template image.");
    } finally {
      setFetchingTemplate(false);
    }
  };

  // Generate captions using AI
  const handleMagicCaption = async () => {
    if (!image) return;
    setLoading(true);
    setCaptions([]);
    try {
      const res = await fetch("/api/generate-captions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          imageBase64: image.base64, 
          mimeType: image.mimeType 
        }),
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate captions.");
      }
      
      if (data.captions && data.captions.length > 0) {
        setCaptions(data.captions);
      }
    } catch (err: any) {
      console.error(err);
      alert(err.message || "An error occurred generating captions.");
    } finally {
      setLoading(false);
    }
  };

  // Apply caption to image
  const applyCaption = (caption: MemeCaption) => {
    setCurrentTopText(caption.top.toUpperCase());
    setCurrentBottomText(caption.bottom.toUpperCase());
  };

  // Download meme image
  const handleDownload = async () => {
    if (!memeRef.current) return;
    
    try {
      const canvas = await html2canvas(memeRef.current, {
        useCORS: true,
        backgroundColor: null,
      });
      
      const url = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = url;
      a.download = "magic-meme.png";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      console.error("Failed to download meme:", err);
      alert("Failed to download meme.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-fuchsia-500 p-2 rounded-xl">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Magic Meme</h1>
          </div>
          <button 
            onClick={handleDownload}
            disabled={!image}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors font-medium text-sm"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Export Meme</span>
          </button>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Main Editor Section */}
          <section className="lg:col-span-8 flex flex-col space-y-6">
            
            {/* Canvas / Preview */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl flex flex-col pt-6 px-6 pb-8 items-center min-h-[400px]">
              
              {!image ? (
                <div className="w-full h-full flex flex-col items-center justify-center space-y-4 my-auto min-h-[300px]">
                  <div className="bg-slate-800 p-4 rounded-full">
                    <ImagePlus className="w-8 h-8 text-slate-400" />
                  </div>
                  <p className="text-slate-400 font-medium text-center">Select a template or upload an image<br/>to start creating</p>
                </div>
              ) : (
                <div className="w-full flex justify-center">
                  <div 
                    ref={memeRef} 
                    className="relative inline-block overflow-hidden rounded-md group"
                    style={{ maxWidth: '100%' }}
                  >
                    <img 
                      src={image.base64} 
                      alt="Meme template" 
                      className="max-w-full h-auto object-contain pointer-events-none"
                      style={{ maxHeight: '600px' }}
                    />
                    
                    {/* Top Text */}
                    <div 
                      className="absolute top-4 left-0 w-full px-4 break-words whitespace-pre-wrap text-center font-bold uppercase"
                      style={{
                        fontFamily: "Impact, Arial Black, sans-serif",
                        fontSize: "clamp(24px, 5vw, 42px)",
                        color: "white",
                        textShadow: "2px 2px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 4px 4px 5px rgba(0,0,0,0.5)",
                        letterSpacing: "1px",
                        lineHeight: "1.1"
                      }}
                    >
                      {currentTopText}
                    </div>
                    
                    {/* Bottom Text */}
                    <div 
                      className="absolute bottom-4 left-0 w-full px-4 break-words whitespace-pre-wrap text-center font-bold uppercase"
                      style={{
                        fontFamily: "Impact, Arial Black, sans-serif",
                        fontSize: "clamp(24px, 5vw, 42px)",
                        color: "white",
                        textShadow: "2px 2px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 4px 4px 5px rgba(0,0,0,0.5)",
                        letterSpacing: "1px",
                        lineHeight: "1.1"
                      }}
                    >
                      {currentBottomText}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Manual Controls */}
            {image && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-900 border border-slate-800 p-4 rounded-xl">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wide">Top Text</label>
                  <input 
                    type="text" 
                    value={currentTopText}
                    onChange={(e) => setCurrentTopText(e.target.value)}
                    placeholder="Enter top text..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-fuchsia-500 focus:border-transparent transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wide">Bottom Text</label>
                  <input 
                    type="text" 
                    value={currentBottomText}
                    onChange={(e) => setCurrentBottomText(e.target.value)}
                    placeholder="Enter bottom text..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-fuchsia-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>
            )}
            
          </section>

          {/* Sidebar Area */}
          <aside className="lg:col-span-4 flex flex-col space-y-6">
            
            {/* Input Selection */}
            <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
              <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4 flex items-center gap-2">
                <LayoutTemplate className="w-4 h-4" />
                Image Source
              </h2>
              
              <div className="grid grid-cols-2 gap-3 mb-4">
                {TEMPLATES.slice(0, 4).map((template) => (
                  <button
                    key={template.id}
                    onClick={() => handleTemplateSelect(template)}
                    disabled={fetchingTemplate || loading}
                    className="relative aspect-video rounded-lg overflow-hidden border border-slate-700 hover:border-fuchsia-500 focus:outline-none focus:ring-2 focus:ring-fuchsia-500 group transition-all"
                    title={template.name}
                  >
                    <img src={template.url} alt={template.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  </button>
                ))}
              </div>
              
              <div className="relative">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="w-full border-t border-slate-700"></div>
                </div>
                <div className="relative flex justify-center">
                  <span className="px-2 bg-slate-900 text-xs text-slate-500 uppercase font-medium tracking-wide">Or custom image</span>
                </div>
              </div>

              <div className="mt-4">
                <label className="flex items-center justify-center w-full bg-slate-800 hover:bg-slate-700 text-slate-200 py-3 px-4 rounded-xl cursor-pointer border border-dashed border-slate-600 hover:border-fuchsia-500 transition-colors font-medium">
                  <ImagePlus className="w-4 h-4 mr-2" />
                  Upload Image
                  <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                </label>
              </div>
            </div>

            {/* Magic Captions Section */}
            <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800 flex-1 min-h-[300px] flex flex-col">
              <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Type className="w-4 h-4" />
                Auto Captions
              </h2>
              
              {image ? (
                <>
                  <button
                    onClick={handleMagicCaption}
                    disabled={loading}
                    className="w-full py-3 px-4 bg-gradient-to-r from-fuchsia-600 to-indigo-600 hover:from-fuchsia-500 hover:to-indigo-500 disabled:opacity-50 text-white rounded-xl font-bold flex flex-row items-center justify-center shadow-lg hover:shadow-fuchsia-500/20 transition-all mb-4"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5 mr-2" />
                        Generate Magic Captions
                      </>
                    )}
                  </button>

                  <div className="space-y-3 flex-1 overflow-y-auto pr-2 custom-scrollbar">
                    {captions.length === 0 && !loading ? (
                      <div className="h-full flex items-center justify-center text-center text-slate-500 p-4 border border-dashed border-slate-800 rounded-xl">
                        Click "Generate Magic Captions"<br/>to let AI find the perfect punchline.
                      </div>
                    ) : (
                      captions.map((cap, idx) => (
                        <button
                          key={idx}
                          onClick={() => applyCaption(cap)}
                          className="w-full text-left p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-500 hover:bg-slate-800/80 transition-all group flex flex-col space-y-1"
                        >
                          {cap.top && <span className="text-slate-300 font-medium text-sm">Top: {cap.top}</span>}
                          {cap.bottom && <span className="text-slate-400 text-sm">Bottom: {cap.bottom}</span>}
                          {!cap.top && !cap.bottom && <span className="text-slate-500 italic text-sm">Empty style</span>}
                        </button>
                      ))
                    )}
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-center text-slate-500 border border-dashed border-slate-800 rounded-xl">
                  Add an image first to<br/>generate AI captions.
                </div>
              )}
            </div>

          </aside>
        </main>
      </div>
    </div>
  );
}
