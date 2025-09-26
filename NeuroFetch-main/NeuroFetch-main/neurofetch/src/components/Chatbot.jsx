import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { heroBackground, forLight } from "../assets";
import curve from "../assets/hero/curve.png";
import chatgptLogo from "../assets/hero/ChatGPT Image Jun 30, 2025, 12_02_36 AM.png";
import ReactMarkdown from "react-markdown";

// Error Boundary Component
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Error caught by boundary:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-4 bg-red-100 border border-red-400 text-red-700">
          <h2>Something went wrong.</h2>
          <p>{this.state.error.message}</p>
          <button onClick={() => this.setState({ hasError: false, error: null })}>
            Try Again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const Chatbot = () => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [isConversationReady, setIsConversationReady] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isThinking, setIsThinking] = useState(false);
  const [currentAgent, setCurrentAgent] = useState(null);
  const [processedImages, setProcessedImages] = useState([]);
  const [agents, setAgents] = useState({});
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const recognitionRef = useRef(null);
  const speechSynthRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Initialize speech recognition and synthesis
  useEffect(() => {
    const initializeSpeech = () => {
      // Check if speech recognition is supported
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const speechSynthesis = window.speechSynthesis;
      
      if (SpeechRecognition && speechSynthesis) {
        setSpeechSupported(true);
        
        // Initialize speech recognition
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';
        
        recognition.onstart = () => {
          setIsListening(true);
          console.log('Speech recognition started');
        };
        
        recognition.onresult = (event) => {
          const transcript = event.results[0][0].transcript;
          console.log('Speech recognition result:', transcript);
          setInput(transcript);
          setIsListening(false);
        };
        
        recognition.onerror = (event) => {
          console.error('Speech recognition error:', event.error);
          setIsListening(false);
          
          // Show user-friendly error messages
          let errorMessage = 'Voice recognition failed. ';
          switch (event.error) {
            case 'not-allowed':
              errorMessage += 'Please allow microphone access.';
              break;
            case 'no-speech':
              errorMessage += 'No speech detected. Please try again.';
              break;
            case 'network':
              errorMessage += 'Network error. Please check your connection.';
              break;
            default:
              errorMessage += 'Please try again.';
          }
          
          setMessages((prev) => [
            ...prev,
            {
              role: "system",
              content: `🎤 ${errorMessage}`,
            },
          ]);
        };
        
        recognition.onend = () => {
          setIsListening(false);
          console.log('Speech recognition ended');
        };
        
        recognitionRef.current = recognition;
        
        // Initialize speech synthesis
        speechSynthRef.current = speechSynthesis;
        
        // Load voices when available
        const loadVoices = () => {
          const voices = speechSynthesis.getVoices();
          console.log('Available voices:', voices.length);
        };
        
        if (speechSynthesis.onvoiceschanged !== undefined) {
          speechSynthesis.onvoiceschanged = loadVoices;
        }
        loadVoices();
        
      } else {
        setSpeechSupported(false);
        console.warn('Speech recognition or synthesis not supported in this browser');
      }
    };
    
    initializeSpeech();
    
    // Cleanup
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      if (speechSynthRef.current) {
        speechSynthRef.current.cancel();
      }
    };
  }, []);

  const handleFileUpload = (event) => {
    const files = Array.from(event.target.files);
    const newFiles = files.filter(
      (file) => !uploadedFiles.some((f) => f.name === file.name && f.size === file.size)
    );
    setUploadedFiles((prev) => [...prev, ...newFiles]);
  };

  const processDocuments = async () => {
    if (uploadedFiles.length === 0) {
      alert("Please upload at least one document file.");
      return;
    }

    setIsProcessing(true);
    const formData = new FormData();
    uploadedFiles.forEach((file) => {
      formData.append("files", file);
    });

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
      }
      
      const data = await response.json();
      if (data.success) {
        setIsConversationReady(true);
        setProcessedImages(data.images || []);
        setMessages((prev) => [
          ...prev,
          {
          role: "system", 
          content: "Documents processed successfully! You can now ask questions.",
            agentsStatus: true,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
          role: "system", 
            content: `Failed to process documents: ${data.error || "Unknown error"}`,
          },
        ]);
      }
    } catch (error) {
      console.error("Upload error:", error);
      setMessages((prev) => [
        ...prev,
        {
        role: "system", 
          content: `Error processing documents: ${error.message}`,
        },
      ]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSendMessage = async (retryCount = 0) => {
    if (!input.trim() || isThinking) return;
    
    const userInput = input.trim();
    setInput("");

    const userMessage = { role: "user", content: userInput };
    setMessages((prev) => [...prev, userMessage]);

    if (!isConversationReady) {
      setTimeout(() => {
        const botMessage = {
        role: "bot",
          content: "Please upload and process documents first before asking questions!",
        };
        setMessages((prev) => [...prev, botMessage]);
      }, 500);
      return;
    }

    setIsThinking(true);
    setCurrentAgent(retryCount > 0 ? `Retrying... (${retryCount}/3)` : "Thinking...");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ message: userInput }),
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.status} ${response.statusText}`);
      }

      let data;
      const responseText = await response.text();

      if (!responseText.trim()) {
        throw new Error("Empty response from server");
      }

      try {
        data = JSON.parse(responseText);
      } catch (parseError) {
        console.error("JSON parse error:", parseError);
        console.error("Response text:", responseText);
        throw new Error("Invalid JSON response from server");
      }

      if (data.success) {
        const botMessage = {
          role: "bot",
          content: data.response || "Sorry, I couldn't process your request.",
          agent_name: data.agent_name || "NeuroFetch",
        };
        setMessages((prev) => [...prev, botMessage]);
        
        // Auto-speak bot responses if voice is enabled
        if (voiceEnabled && speechSupported) {
          setTimeout(() => {
            speakText(botMessage.content);
          }, 500);
        }

        if (data.chat_history && Array.isArray(data.chat_history)) {
          console.log("Server chat history:", data.chat_history.length, "messages");
        }
      } else {
        const errorMessage = {
        role: "bot",
          content: data.response || data.error || "Sorry, there was an error processing your message.",
        };
        setMessages((prev) => [...prev, errorMessage]);
      }
    } catch (error) {
      console.error("Chat error:", error);

      if (
        (error.message.includes("Failed to fetch") || error.message.includes("JSON")) &&
        retryCount < 3
      ) {
        console.log(`Retrying request... Attempt ${retryCount + 1}/3`);
        setTimeout(() => {
          setInput(userInput);
          setMessages((prev) => prev.slice(0, -1));
          handleSendMessage(retryCount + 1);
        }, 2000 * (retryCount + 1));
        return;
      }

      let errorText = "Sorry, there was an error processing your message.";

      if (error.message.includes("Failed to fetch")) {
        errorText = "⚠️ Server connection lost. Please check if Flask server is running.";
      } else if (error.message.includes("JSON")) {
        errorText = "⚠️ Server response error. The server may be restarting or crashed.";
      } else if (error.message.includes("Server error")) {
        errorText = `⚠️ Server error: ${error.message}`;
      } else {
        errorText = `⚠️ ${error.message}`;
      }

      const errorMessage = {
        role: "bot",
        content: errorText,
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsThinking(false);
      setCurrentAgent(null);
    }
  };

  useEffect(() => {
    setIsAuthenticated(true);
    setIsLoading(false);
    
    // Add welcome message with voice feature info
    setTimeout(() => {
      const welcomeMessage = {
        role: "system",
        content: speechSupported 
          ? "🎉 Welcome to NeuroFetch! Voice features are enabled. Click the 🎤 button to speak your questions, and bot responses will be read aloud automatically. You can toggle voice features on/off anytime."
          : "🎉 Welcome to NeuroFetch! Upload documents and start chatting. Note: Voice features are not supported in this browser.",
        agentsStatus: false
      };
      setMessages([welcomeMessage]);
    }, 1000);
  }, [navigate, speechSupported]);

  useEffect(() => {
    fetch("http://localhost:5000/agents")
      .then((res) => res.json())
      .then(setAgents)
      .catch(() => setAgents({}));
  }, [navigate]);

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
  };

  const removeFile = (index) => {
    setUploadedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const clearChat = async () => {
    try {
      await fetch("/api/clear-chat", { method: "POST" });
    setMessages([]);
    setIsConversationReady(false);
    setUploadedFiles([]);
      setProcessedImages([]);
      console.log("Chat cleared successfully");
    } catch (error) {
      console.error("Error clearing chat:", error);
    }
  };

  const checkServerHealth = async () => {
    try {
      const response = await fetch("/api/chat-history", {
        method: "GET",
        timeout: 5000,
      });
      return response.ok;
    } catch (error) {
      return false;
    }
  };

  // Speech-to-Text functionality
  const startListening = () => {
    if (!speechSupported || !recognitionRef.current) {
      setMessages((prev) => [
        ...prev,
        {
          role: "system",
          content: "🎤 Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari.",
        },
      ]);
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      return;
    }

    try {
      recognitionRef.current.start();
    } catch (error) {
      console.error('Error starting speech recognition:', error);
      setMessages((prev) => [
        ...prev,
        {
          role: "system",
          content: "🎤 Failed to start voice recognition. Please try again.",
        },
      ]);
    }
  };

  // Text-to-Speech functionality
  const speakText = (text) => {
    if (!speechSupported || !speechSynthRef.current || !voiceEnabled) {
      return;
    }

    // Cancel any ongoing speech
    speechSynthRef.current.cancel();

    // Clean the text (remove markdown and special characters)
    const cleanText = text
      .replace(/[*_`#]/g, '') // Remove markdown
      .replace(/---.*?---/g, '') // Remove separator lines
      .replace(/\*.*?\*/g, '') // Remove text between asterisks
      .replace(/Response generated by.*?seconds/g, '') // Remove response time info
      .replace(/⚠️|🎤|🤖/g, '') // Remove emojis
      .trim();

    if (!cleanText) return;

    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    // Configure speech settings
    const voices = speechSynthRef.current.getVoices();
    const englishVoice = voices.find(voice => 
      voice.lang.startsWith('en') && voice.name.includes('Female')
    ) || voices.find(voice => voice.lang.startsWith('en')) || voices[0];
    
    if (englishVoice) {
      utterance.voice = englishVoice;
    }
    
    utterance.rate = 0.9;
    utterance.pitch = 1.0;
    utterance.volume = 0.8;
    
    utterance.onstart = () => {
      setIsSpeaking(true);
      console.log('Text-to-speech started');
    };
    
    utterance.onend = () => {
      setIsSpeaking(false);
      console.log('Text-to-speech ended');
    };
    
    utterance.onerror = (event) => {
      console.error('Text-to-speech error:', event.error);
      setIsSpeaking(false);
    };

    speechSynthRef.current.speak(utterance);
  };

  // Stop current speech
  const stopSpeaking = () => {
    if (speechSynthRef.current) {
      speechSynthRef.current.cancel();
      setIsSpeaking(false);
    }
  };

  // Toggle voice features
  const toggleVoice = () => {
    setVoiceEnabled(!voiceEnabled);
    if (isSpeaking) {
      stopSpeaking();
    }
  };

  const renderMessage = (message, index) => {
    const isUser = message.role === "user";
    const isBot = message.role === "bot";
    const isSystem = message.role === "system";
    const agentName = message.agent_name || "NeuroFetch";
    const textColor = isDarkMode ? "#FFFFFF" : "#232946";

    const bubbleBase =
      "rounded-2xl px-4 py-3 shadow-sm border backdrop-blur supports-[backdrop-filter]:bg-opacity-60";
    const bubbleTone = isDarkMode
      ? "bg-gray-800/60 border-gray-700"
      : "bg-gray-50/80 border-gray-200";
    const bubble = `${bubbleBase} ${bubbleTone}`;

    // width clamps: mobile full, tablet readable, desktop balanced
    const clamp =
      "max-w-[92%] sm:max-w-[85%] md:max-w-[75%] lg:max-w-[65%] xl:max-w-[55%]";

    if (isUser) {
      return (
        <div key={index} className="w-full flex justify-end mb-4">
          <div className={`flex flex-col items-end ${clamp}`}>
            <p className="font-semibold text-xs sm:text-sm text-right mb-1" style={{ color: textColor }}>
              You
            </p>
            <div className={`${bubble} text-right`}>
              <p className="text-sm leading-relaxed break-words">{message.content}</p>
            </div>
          </div>
        </div>
      );
    }

    if (isBot || isSystem) {
      let content = message.content;
      let responseTime = null;

      const timeMatch = content.match(/in ([\\d.]+) seconds\\*?$/);
      if (timeMatch) {
        responseTime = timeMatch[1];
        content = content
          .replace(/---.*?\\*Response generated by.*?in [\\d.]+ seconds\\*?/, "")
          .trim();
        content = content
          .replace(/\\*?Response generated by.*?in [\\d.]+ seconds\\*?/, "")
          .trim();
      }
      content = content.replace(/---+$/, "").trim();

      return (
        <div key={index} className="w-full flex justify-start mb-4">
          <div className={`flex flex-col items-start ${clamp}`}>
            <div className="font-semibold text-xs sm:text-sm text-indigo-300 mb-1 flex items-center">
              <span className="mr-2" style={{ fontSize: "1.25rem" }}>
                🤖
              </span>
              NeuroFetch
          </div>
             <div className={bubble}>
               <div className="prose prose-invert max-w-none text-sm leading-relaxed break-words">
            <ReactMarkdown>{content}</ReactMarkdown>
               </div>
               
               {/* Voice controls for bot messages */}
               {speechSupported && (isBot || isSystem) && content.trim() && (
                 <div className="flex items-center gap-2 mt-2">
                   <button
                     onClick={() => speakText(content)}
                     disabled={isSpeaking}
                     className="flex items-center gap-1 px-2 py-1 text-xs bg-blue-600/20 hover:bg-blue-600/30 rounded-md transition-colors disabled:opacity-50"
                     title="Read aloud"
                   >
                     <span className="text-blue-400">
                       {isSpeaking ? "🔊" : "🔈"}
                     </span>
                     <span className="text-blue-300">
                       {isSpeaking ? "Speaking..." : "Read"}
                     </span>
                   </button>
                   {isSpeaking && (
                     <button
                       onClick={stopSpeaking}
                       className="flex items-center gap-1 px-2 py-1 text-xs bg-red-600/20 hover:bg-red-600/30 rounded-md transition-colors"
                       title="Stop reading"
                     >
                       <span className="text-red-400">⏹️</span>
                       <span className="text-red-300">Stop</span>
                     </button>
                   )}
                 </div>
               )}
               
            {responseTime && (
                 <div className="text-[11px] sm:text-xs mt-2 text-indigo-400">
                   Answered in {responseTime} seconds
                 </div>
            )}
            {message.agentsStatus && (
                 <div className="text-green-500 font-semibold mt-2">
                   All agents are active and running...
                 </div>
            )}
             </div>
          </div>
        </div>
      );
    }
    return null;
  };

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-100 dark:bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading...</p>
          <p>Debug: isLoading = {String(isLoading)}, isAuthenticated = {String(isAuthenticated)}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 text-white overflow-hidden">
      {/* Floating background icons layer */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-0">
        <div className="absolute top-10 left-6 h-8 w-8 rounded-lg bg-white/5 animate-[floatY_6s_ease-in-out_infinite]"></div>
        <div className="absolute top-1/3 right-8 h-10 w-10 rounded-full bg-indigo-400/10 animate-[floatY_7s_ease-in-out_infinite]"></div>
        <div className="absolute bottom-24 left-1/4 h-6 w-6 rounded-lg bg-blue-300/10 animate-[floatY_5s_ease-in-out_infinite]"></div>
        <div className="absolute bottom-10 right-1/3 h-12 w-12 rounded-full bg-cyan-300/10 animate-[floatY_8s_ease-in-out_infinite]"></div>
          </div>
          
      {/* Content container */}
      <div className="relative z-10 p-4 sm:p-6 md:p-8">
        <div className="mx-auto w-full max-w-7xl">
          <h1 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6">NeuroFetch Chat</h1>

          {/* File Upload Section */}
          <div className="mb-6 p-4 sm:p-5 bg-gray-800/70 rounded-xl border border-gray-700">
            <h2 className="text-base sm:text-lg font-semibold mb-3">Upload Documents</h2>
            <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              multiple
                accept=".pdf,.csv,.txt,.md,.png,.jpg,.jpeg"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
                Choose Files
            </button>
            {uploadedFiles.length > 0 && (
                <button
                  onClick={processDocuments}
                  disabled={isProcessing}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                >
                  {isProcessing ? "Processing..." : `Process ${uploadedFiles.length} Files`}
                  </button>
                )}
            </div>

            {uploadedFiles.length > 0 && (
              <div className="mt-3">
                <p className="text-sm text-gray-400 mb-2">Selected files:</p>
                <div className="flex flex-wrap gap-2">
                  {uploadedFiles.map((file, index) => (
                    <span key={index} className="px-2 py-1 bg-gray-700 text-sm rounded text-gray-300">
                      {file.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
          
           <div className="flex justify-between items-center mb-3 sm:mb-4">
             <p className="text-xs sm:text-sm text-gray-400">
               Messages: {messages.length} | Ready: {isConversationReady ? "Yes" : "No"}
               {speechSupported && (
                 <span className="ml-2 text-green-400">
                   🎤 Voice {voiceEnabled ? "ON" : "OFF"}
                  </span>
               )}
             </p>
             <div className="flex items-center gap-2">
               {speechSupported && (
                 <button
                   onClick={toggleVoice}
                   className={`px-2 py-1 text-xs rounded transition-colors ${
                     voiceEnabled
                       ? "bg-green-600 text-white hover:bg-green-700"
                       : "bg-gray-600 text-gray-300 hover:bg-gray-500"
                   }`}
                   title={`${voiceEnabled ? "Disable" : "Enable"} voice features`}
                 >
                   {voiceEnabled ? "🔊 Voice ON" : "🔇 Voice OFF"}
                 </button>
               )}
               {messages.length > 0 && (
          <button
                   onClick={clearChat}
                   className="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
          >
                   Clear Chat
          </button>
               )}
        </div>
      </div>
      
      {/* Chat area */}
          <div className="flex flex-col h-[calc(100vh-18rem)] sm:h-[calc(100vh-20rem)] md:h-[calc(100vh-22rem)] rounded-xl border border-gray-700 bg-gray-900/40 overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 scroll-smooth">
              {messages.length === 0 ? (
                <p className="text-gray-400 text-sm">No messages yet.</p>
              ) : (
                messages.map(renderMessage)
              )}
          <div ref={chatEndRef} />
        </div>
        
             {/* Chat input dock */}
             <div className="p-3 sm:p-4 border-t border-gray-700 bg-gray-900/60 backdrop-blur">
               <div className="flex items-center gap-2">
                 {/* Microphone button */}
                 {speechSupported && (
                   <button
                     onClick={startListening}
                     disabled={isThinking}
                     className={`p-3 rounded-lg transition-all disabled:opacity-50 ${
                       isListening
                         ? "bg-red-600 hover:bg-red-700 text-white animate-pulse"
                         : "bg-gray-700 hover:bg-gray-600 text-gray-300"
                     }`}
                     title={isListening ? "Stop recording" : "Start voice input"}
                   >
                     {isListening ? "🎙️" : "🎤"}
                   </button>
                 )}
                 
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                   className="flex-1 p-3 bg-gray-800 text-white rounded-lg border border-gray-700 focus:outline-none focus:border-blue-500"
                   placeholder={isListening ? "Listening..." : "Type your message or use voice input..."}
                   onKeyDown={(e) => e.key === "Enter" && !isListening && handleSendMessage()}
                   disabled={isListening}
              />
                 
              <button
                   onClick={handleSendMessage}
                   className="px-5 sm:px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                   disabled={!input.trim() || isThinking || isListening}
              >
                   {isThinking ? "Thinking..." : "Send"}
              </button>
            </div>
               
               {/* Voice status indicator */}
               {speechSupported && (isListening || isSpeaking) && (
                 <div className="flex items-center justify-center mt-2 text-xs text-gray-400">
                   {isListening && (
                     <div className="flex items-center gap-2">
                       <div className="flex gap-1">
                         <div className="w-1 h-3 bg-red-500 rounded-full animate-pulse"></div>
                         <div className="w-1 h-2 bg-red-400 rounded-full animate-pulse" style={{animationDelay: '0.1s'}}></div>
                         <div className="w-1 h-4 bg-red-500 rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                         <div className="w-1 h-2 bg-red-400 rounded-full animate-pulse" style={{animationDelay: '0.3s'}}></div>
                       </div>
                       <span>Listening... Speak now!</span>
                     </div>
                   )}
                   {isSpeaking && !isListening && (
                     <div className="flex items-center gap-2">
                       <div className="flex gap-1">
                         <div className="w-1 h-3 bg-blue-500 rounded-full animate-bounce"></div>
                         <div className="w-1 h-2 bg-blue-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                         <div className="w-1 h-4 bg-blue-500 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                       </div>
                       <span>Speaking...</span>
                </div>
                   )}
              </div>
            )}
             </div>
          </div>
        </div>
      </div>
      
      {/* Keyframes for floating icons (Tailwind arbitrary keyframes) */}
      <style>{`
        @keyframes floatY {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
      `}</style>
    </div>
  );
};

export default Chatbot; 
