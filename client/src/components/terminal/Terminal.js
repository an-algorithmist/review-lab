import React, { useEffect, useRef, useState, useCallback } from "react";
import PropTypes from "prop-types";
import { connect } from "react-redux";
import { useParams, useHistory } from "react-router-dom";
import { Terminal as XTerminal } from "xterm";
import { FitAddon } from "xterm-addon-fit";
import io from "socket.io-client";
import { 
  Play, 
  StopCircle, 
  Download, 
  FileText, 
  ArrowLeft, 
  Loader2,
  Terminal as TerminalIcon,
  User,
  Layers,
  Plus,
  X
} from 'lucide-react';
import {
  startTerminal,
  terminateTerminal,
  terminalConnected,
  terminalDisconnected,
} from "../../redux/actions/terminalActions";
import { getProject } from "../../redux/actions/projectActions";
import "xterm/css/xterm.css";

const Terminal = ({
  auth: { user },
  terminal: { sessionId, isActive, isConnected, loading },
  project: { project, loading: projectLoading },
  startTerminal,
  terminateTerminal,
  terminalConnected,
  terminalDisconnected,
  getProject,
}) => {
  const { projectId } = useParams();
  const history = useHistory();
  
  // Multi-instance state and refs
  const [terminalInstances, setTerminalInstances] = useState([]);
  const [activeTerminalId, setActiveTerminalId] = useState(null);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [instanceToClose, setInstanceToClose] = useState(null);
  const terminalRefs = useRef(new Map()); // instanceId -> DOM element
  const socketRefs = useRef(new Map()); // instanceId -> socket
  const xtermRefs = useRef(new Map()); // instanceId -> xterm instance
  const fitAddonRefs = useRef(new Map()); // instanceId -> fitAddon
  const inputBuffers = useRef(new Map()); // instanceId -> input buffer
  
  const [initializing, setInitializing] = useState(true);
  const MAX_INSTANCES = 5;

  // Generate unique instance ID
  const generateInstanceId = () => {
    return `term_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  };

  // Cleanup specific terminal instance
  const cleanupInstanceResources = useCallback((instanceId) => {
    console.log(`[Client Cleanup] Cleaning up instance ${instanceId}...`);
    
    // Disconnect socket
    const socket = socketRefs.current.get(instanceId);
    if (socket) {
      console.log(`[Client Cleanup] Disconnecting socket for instance ${instanceId}...`);
      socket.disconnect();
      socketRefs.current.delete(instanceId);
    }
    
    // Dispose xterm instance
    const xterm = xtermRefs.current.get(instanceId);
    if (xterm) {
      console.log(`[Client Cleanup] Disposing xterm for instance ${instanceId}...`);
      xterm.dispose();
      xtermRefs.current.delete(instanceId);
    }
    
    // Clear other refs
    fitAddonRefs.current.delete(instanceId);
    inputBuffers.current.delete(instanceId);
    terminalRefs.current.delete(instanceId);
    
    // Remove instance from state
    setTerminalInstances(prev => prev.filter(inst => inst.id !== instanceId));
    
    // Update active terminal if needed
    setActiveTerminalId(prev => {
      if (prev === instanceId) {
        const remaining = terminalInstances.filter(inst => inst.id !== instanceId);
        return remaining.length > 0 ? remaining[0].id : null;
      }
      return prev;
    });
  }, [terminalInstances]);

  // Request to close terminal instance with confirmation
  const requestCloseTerminal = useCallback((instanceId) => {
    console.log(`[Client] Requesting to close instance ${instanceId}`);
    setInstanceToClose(instanceId);
    setShowCloseConfirm(true);
  }, []);

  // Confirm and close terminal instance
  const confirmCloseTerminal = useCallback(() => {
    if (!instanceToClose) return;

    console.log(`[Client] Closing instance ${instanceToClose}`);
    const socket = socketRefs.current.get(instanceToClose);
    if (socket && socket.connected) {
      // Send close-instance event to server
      socket.emit("close-instance", (response) => {
        console.log(`[Client] Close response:`, response);
        if (response?.success) {
          cleanupInstanceResources(instanceToClose);
        }
      });
    } else {
      // Socket not connected, just cleanup locally
      cleanupInstanceResources(instanceToClose);
    }

    setShowCloseConfirm(false);
    setInstanceToClose(null);
  }, [instanceToClose, cleanupInstanceResources]);

  // Cancel close
  const cancelCloseTerminal = useCallback(() => {
    setShowCloseConfirm(false);
    setInstanceToClose(null);
  }, []);

  // Get project data
  useEffect(() => {
    getProject(projectId);
  }, [getProject, projectId]);

  // Update initializing state
  useEffect(() => {
    if (!projectLoading && project && initializing) {
      setInitializing(false);
    }
  }, [projectLoading, project, initializing]);

  // --- Terminal Initialization ---
  const initTerminalInstance = useCallback(
    (instanceId, sid) => {
      // Prevent re-initialization if already exists
      if (xtermRefs.current.has(instanceId) || socketRefs.current.has(instanceId)) {
        console.warn(
          `[Client Init] Instance ${instanceId} already initialized. Aborting.`
        );
        return;
      }
      console.log(`[Client Init] Initializing instance ${instanceId} for session: ${sid}`);

      try {
        // Get DOM element for this instance
        const terminalElement = terminalRefs.current.get(instanceId);
        if (!terminalElement) {
          console.error(`[Client Init] No DOM element found for instance ${instanceId}`);
          return;
        }

        // Create terminal instance
        const xterm = new XTerminal({
          cursorBlink: true,
          cursorStyle: "bar",
          fontFamily: "monospace",
          fontSize: 14,
          theme: {
            background: "#000000",
            foreground: "#ffffff",
          },
          convertEol: true,
        });
        const fitAddon = new FitAddon();
        xterm.loadAddon(fitAddon);
        xterm.open(terminalElement);
        fitAddon.fit();
        
        // Store refs
        xtermRefs.current.set(instanceId, xterm);
        fitAddonRefs.current.set(instanceId, fitAddon);
        inputBuffers.current.set(instanceId, "");

        // Connect to socket.io server with instanceId
        const socket = io("/terminal", {
          query: { 
            token: localStorage.getItem("token"), 
            sessionId: sid,
            instanceId: instanceId
          },
        });
        socketRefs.current.set(instanceId, socket);

        // Socket Event Listeners
        socket.on("connect", () => {
          console.log(`[Client] Instance ${instanceId} socket connected`);
          terminalConnected();
          // Fit terminal on connect
          setTimeout(() => {
            const fit = fitAddonRefs.current.get(instanceId);
            fit?.fit();
          }, 100);
        });

        socket.on("connected", (data) => {
          console.log(`[Client] Instance ${instanceId} connected:`, data);
          // Update instance status
          setTerminalInstances(prev => 
            prev.map(inst => 
              inst.id === instanceId 
                ? { ...inst, status: 'connected' }
                : inst
            )
          );
        });

        socket.on("output", (data) => {
          const timestamp = new Date().toLocaleTimeString();
          console.log(
            `[Client Output ${timestamp}] Instance ${instanceId} received ${data.length} chars`
          );
          const term = xtermRefs.current.get(instanceId);
          if (term) {
            term.write(data);
          } else {
            console.warn(
              `[Client Output ${timestamp}] Instance ${instanceId} xterm not found!`
            );
          }
        });

        socket.on("disconnect", (reason) => {
          console.log(`[Client] Instance ${instanceId} disconnected: ${reason}`);
          const term = xtermRefs.current.get(instanceId);
          if (term) {
            term.writeln(`\r\n\r\n[Socket disconnected: ${reason}]\r\n`);
          }
          cleanupInstanceResources(instanceId);
          // Update Redux state if this was the last instance
          if (terminalInstances.length <= 1) {
            terminalDisconnected();
          }
        });

        socket.on("error", (data) => {
          console.error(`[Client] Instance ${instanceId} error: ${data.message}`);
          const term = xtermRefs.current.get(instanceId);
          if (term) {
            term.writeln(`\r\n\r\n[ERROR: ${data.message}]\r\n`);
          }
          cleanupInstanceResources(instanceId);
        });

        socket.on("terminated", (data) => {
          console.log(`[Client] Instance ${instanceId} terminated: ${data.message}`);
          const term = xtermRefs.current.get(instanceId);
          if (term) {
            term.writeln(`\r\n\r\n[${data.message}]\r\n`);
          }
          cleanupInstanceResources(instanceId);
        });

        // Input Handling
        xterm.onData((data) => {
          const sock = socketRefs.current.get(instanceId);
          if (!sock || !sock.connected) {
            console.warn(
              `[Client Input] Instance ${instanceId} input received but socket not connected.`
            );
            return;
          }

          const code = data.charCodeAt(0);
          const timestamp = new Date().toLocaleTimeString();
          const buffer = inputBuffers.current.get(instanceId) || "";

          if (data === "\r") {
            // Enter key
            console.log(
              `[Client Input ${timestamp}] Instance ${instanceId} Enter pressed. Sending buffer: "${buffer}\\n"`
            );
            sock.emit("terminal-input", buffer + "\n");
            xterm.write("\r\n");
            inputBuffers.current.set(instanceId, "");
          } else if (data === "\x7F") {
            // Backspace
            if (buffer.length > 0) {
              console.log(`[Client Input ${timestamp}] Instance ${instanceId} Backspace pressed.`);
              xterm.write("\b \b");
              inputBuffers.current.set(instanceId, buffer.slice(0, -1));
              sock.emit("terminal-input", data);
            }
          } else if (code < 32) {
            // Control characters
            console.log(
              `[Client Input ${timestamp}] Instance ${instanceId} Control character (code: ${code})`
            );
            sock.emit("terminal-input", data);
          } else if (code >= 32) {
            // Printable characters
            xterm.write(data); // Local echo
            inputBuffers.current.set(instanceId, buffer + data);
          }
        });

      } catch (error) {
        console.error(
          `[Client Init] Error initializing instance ${instanceId}:`,
          error
        );
        cleanupInstanceResources(instanceId);
      }
    },
    [terminalConnected, terminalDisconnected, cleanupInstanceResources, terminalInstances]
  );

  // Create new terminal instance
  const createNewTerminal = useCallback(async () => {
    if (terminalInstances.length >= MAX_INSTANCES) {
      alert(`Maximum of ${MAX_INSTANCES} terminal instances allowed`);
      return;
    }

    if (!sessionId || !isActive) {
      console.warn("[Client] Cannot create terminal: no active session");
      alert("Please start a terminal session first");
      return;
    }

    const instanceId = generateInstanceId();
    console.log(`[Client] Creating new terminal instance: ${instanceId}`);

    // Add instance to state
    setTerminalInstances(prev => [
      ...prev,
      { id: instanceId, status: 'connecting', label: `Terminal ${prev.length + 1}` }
    ]);
    setActiveTerminalId(instanceId);

    // Initialize terminal after DOM element is created
    setTimeout(() => {
      initTerminalInstance(instanceId, sessionId);
    }, 100);
  }, [terminalInstances, sessionId, isActive, initTerminalInstance]);

  // Start Terminal Session
  const handleStartTerminal = async () => {
    // Prevent starting if already active
    if (isActive || terminalInstances.length > 0) {
      console.warn(
        "[Client Start] Terminal is already active or initializing."
      );
      return;
    }
    console.log("[Client Start] Attempting to start terminal...");
    const sid = await startTerminal(projectId); // Calls Redux action
    if (sid) {
      console.log(
        `[Client Start] Received session ID: ${sid}. Creating first terminal instance.`
      );
      // Create first terminal instance
      createNewTerminal();
    } else {
      console.error(
        "[Client Start] Failed to get session ID from startTerminal action."
      );
      alert("Failed to start terminal session. Please try again.");
    }
  };

  // Terminate Terminal Session (closes all instances)
  const handleTerminateTerminal = useCallback(() => {
    console.log("[Client Terminate] Attempting to terminate all terminals...");
    
    // Cleanup all instances
    terminalInstances.forEach(instance => {
      cleanupInstanceResources(instance.id);
    });
    
    // Clear state
    setTerminalInstances([]);
    setActiveTerminalId(null);
    
    // Call backend API via Redux action if a session ID exists
    if (sessionId) {
      console.log(
        `[Client Terminate] Calling terminateTerminal action for session: ${sessionId}`
      );
      terminateTerminal(sessionId);
    } else {
      console.warn(
        "[Client Terminate] No active session ID found in Redux state to terminate."
      );
    }
  }, [sessionId, terminateTerminal, terminalInstances, cleanupInstanceResources]);

  // Resize Handling for all instances
  useEffect(() => {
    const handleResize = () => {
      terminalInstances.forEach(instance => {
        const fitAddon = fitAddonRefs.current.get(instance.id);
        const xterm = xtermRefs.current.get(instance.id);
        const socket = socketRefs.current.get(instance.id);
        
        if (fitAddon && xterm && socket && socket.connected) {
          try {
            fitAddon.fit();
            const dims = {
              cols: xterm.cols,
              rows: xterm.rows,
            };
            console.log(
              `[Client Resize] Instance ${instance.id} resized to ${dims.cols}x${dims.rows}`
            );
            socket.emit("resize", dims);
          } catch (e) {
            console.error(`[Client Resize] Error resizing instance ${instance.id}:`, e);
          }
        }
      });
    };
    
    window.addEventListener("resize", handleResize);
    // Initial fit after component mounts
    setTimeout(handleResize, 150);

    return () => {
      console.log("[Client Cleanup] Removing resize listener.");
      window.removeEventListener("resize", handleResize);
    };
  }, [terminalInstances]);

  // Component Unmount Cleanup
  useEffect(() => {
    return () => {
      console.log("[Client Unmount] Component unmounting. Ensuring cleanup.");
      handleTerminateTerminal();
    };
  }, [handleTerminateTerminal]);

  // --- Download File Function (no changes needed) ---
  const downloadFile = async (type) => {
    try {
      // Get the auth token
      const token = localStorage.getItem("token");

      // Create a fetch request with auth headers
      const response = await fetch(
        `/api/files/download/${type}/${project._id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(
          `Download failed: ${response.status} ${response.statusText}`
        );
      }

      // Get filename from content-disposition header if available
      const contentDisposition = response.headers.get("content-disposition");
      let filename = `${project.name.replace(/\s+/g, "_")}.${
        type === "zip" ? "zip" : "tex"
      }`;
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="(.+)"/);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }

      // Convert response to blob and download
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download error:", error);
      // You could dispatch an alert action here
      alert(`Download failed: ${error.message}`);
    }
  };

  // --- Render Logic ---
  if (projectLoading || !project) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-8">
        <div className="flex items-center justify-center h-96">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header Card */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          {/* Title */}
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-gradient-to-r from-[#741AB0] via-[#FF66D9] to-[#F7E9F1] rounded-xl">
              <TerminalIcon className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-[#741AB0] via-[#FF66D9] to-[#F7E9F1] bg-clip-text text-transparent">
                Project Terminal: {project.name}
              </h1>
            </div>
          </div>

          {/* Project Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-[#F7E9F1]/20 to-[#FF66D9]/10 rounded-xl">
              <User className="w-5 h-5 text-blue-600" />
              <div>
                <p className="text-sm text-gray-600">Student</p>
                <p className="font-semibold text-gray-900">
                  {project.student.username} ({project.student.rollNo})
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl">
              <Layers className="w-5 h-5 text-purple-600" />
              <div>
                <p className="text-sm text-gray-600">Project Stack</p>
                <p className="font-semibold text-gray-900">{project.stack.join(", ")}</p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex gap-3">
              <button
                onClick={handleStartTerminal}
                disabled={terminalInstances.length > 0 || loading}
                className={`px-6 py-3 rounded-xl font-medium transition-all duration-200 flex items-center gap-2 ${
                  terminalInstances.length > 0 || loading
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-gradient-to-r from-green-600 to-emerald-600 text-white hover:shadow-lg hover:scale-105'
                }`}
              >
                <Play className="w-5 h-5" />
                Launch Terminal
              </button>
              <button
                onClick={handleTerminateTerminal}
                disabled={terminalInstances.length === 0}
                className={`px-6 py-3 rounded-xl font-medium transition-all duration-200 flex items-center gap-2 ${
                  terminalInstances.length === 0
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-gradient-to-r from-red-600 to-pink-600 text-white hover:shadow-lg hover:scale-105'
                }`}
              >
                <StopCircle className="w-5 h-5" />
                Terminate All
              </button>
              {terminalInstances.length > 0 && terminalInstances.length < MAX_INSTANCES && (
                <button
                  onClick={createNewTerminal}
                  className="px-6 py-3 rounded-xl font-medium transition-all duration-200 flex items-center gap-2 bg-gradient-to-r from-[#0A0A40] via-[#741AB0] to-[#FF66D9] text-white hover:shadow-lg hover:scale-105"
                >
                  <Plus className="w-5 h-5" />
                  New Terminal ({terminalInstances.length}/{MAX_INSTANCES})
                </button>
              )}
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => downloadFile("zip")}
                className="px-6 py-3 bg-white border-2 border-blue-600 text-blue-600 rounded-xl font-medium hover:bg-blue-50 transition-all duration-200 flex items-center gap-2"
              >
                <Download className="w-5 h-5" />
                Download ZIP
              </button>
              <button
                onClick={() => downloadFile("latex")}
                className="px-6 py-3 bg-white border-2 border-purple-600 text-purple-600 rounded-xl font-medium hover:bg-purple-50 transition-all duration-200 flex items-center gap-2"
              >
                <FileText className="w-5 h-5" />
                Download LaTeX
              </button>
            </div>
          </div>
        </div>

        {/* Terminal Card */}
        <div className="bg-white rounded-2xl shadow-lg mb-6">
          {terminalInstances.length === 0 ? (
            <div className="p-6">
              <div className="h-96 bg-black rounded-xl p-4 flex items-center justify-center">
                <p className="text-gray-400 text-lg">
                  Click "Launch Terminal" to start a terminal session
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Terminal Tabs */}
              <div className="px-6 pt-6 pb-2 flex items-center gap-2 border-b border-gray-200 overflow-x-auto">
                {terminalInstances.map((instance) => (
                  <div
                    key={instance.id}
                    className={`flex items-center gap-2 px-4 py-2 rounded-t-lg cursor-pointer transition-all ${
                      activeTerminalId === instance.id
                        ? 'bg-black text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                    onClick={() => setActiveTerminalId(instance.id)}
                  >
                    <TerminalIcon className="w-4 h-4" />
                    <span className="text-sm font-medium">{instance.label}</span>
                    <span className={`text-xs px-2 py-0.5 rounded ${
                      instance.status === 'connected'
                        ? 'bg-green-500 text-white'
                        : 'bg-yellow-500 text-white'
                    }`}>
                      {instance.status}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        requestCloseTerminal(instance.id);
                      }}
                      className="ml-2 p-1 hover:bg-red-500 rounded transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
              
              {/* Terminal Views */}
              <div className="p-6">
                {terminalInstances.map((instance) => (
                  <div
                    key={instance.id}
                    ref={(el) => {
                      if (el) terminalRefs.current.set(instance.id, el);
                    }}
                    className={`h-96 bg-black rounded-xl p-4 overflow-hidden ${
                      activeTerminalId === instance.id ? 'block' : 'hidden'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        {/* Close Confirmation Modal */}
        {showCloseConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full mx-4">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Close Terminal?</h3>
              <p className="text-gray-600 mb-6">
                Are you sure you want to close this terminal instance? Any running processes will be terminated.
              </p>
              <div className="flex gap-3 justify-end">
                <button
                  onClick={cancelCloseTerminal}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmCloseTerminal}
                  className="px-4 py-2 bg-gradient-to-r from-red-600 to-pink-600 text-white rounded-lg hover:shadow-lg transition-all"
                >
                  Close Terminal
                </button>
              </div>
            </div>
          </div>
        )}


        {/* Back Button */}
        <button
          onClick={() => {
            if (history.location.state?.from === 'dashboard') {
              history.push('/admin/dashboard');
            } else {
              history.push('/admin/dashboard');
            }
          }}
          className="px-6 py-3 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-xl font-medium hover:shadow-lg hover:scale-105 transition-all duration-200 flex items-center gap-2"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Dashboard
        </button>
      </div>
    </div>
  );
};

// --- PropTypes, mapStateToProps, connect (no changes) ---
Terminal.propTypes = {
  auth: PropTypes.object.isRequired,
  terminal: PropTypes.object.isRequired,
  project: PropTypes.object.isRequired,
  startTerminal: PropTypes.func.isRequired,
  terminateTerminal: PropTypes.func.isRequired,
  terminalConnected: PropTypes.func.isRequired,
  terminalDisconnected: PropTypes.func.isRequired,
  getProject: PropTypes.func.isRequired,
};

const mapStateToProps = (state) => ({
  auth: state.auth,
  terminal: state.terminal,
  project: state.project,
});

export default connect(mapStateToProps, {
  startTerminal,
  terminateTerminal,
  terminalConnected,
  terminalDisconnected,
  getProject,
})(Terminal);
