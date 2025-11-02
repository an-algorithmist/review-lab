import React, { useEffect, useState } from 'react';
import { connect } from 'react-redux';
import { useParams, Link as RouterLink } from 'react-router-dom';
import PropTypes from 'prop-types';
import { 
  Edit, 
  Download, 
  ArrowLeft, 
  Trash2, 
  Code, 
  Loader2,
  Calendar,
  FileText,
  MessageSquare,
  X
} from 'lucide-react';
import { getProject, deleteProject } from '../../redux/actions/projectActions';
import EnhancedCodeEditor from '../ide/EnhancedCodeEditor';
import ChatPanel from '../chat/ChatPanel';
import moment from 'moment';

const getStatusStyles = (status) => {
  switch (status) {
    case 'submitted':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'reviewed':
      return 'bg-green-100 text-green-800 border-green-200';
    case 'pending':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
};

const StudentProjectDetail = ({
  getProject,
  deleteProject,
  project: { project, loading },
  auth,
  history
}) => {
  const { id } = useParams();
  const [ideOpen, setIdeOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  // Toggle IDE and dispatch events to hide/show navbar
  const handleIdeToggle = (open) => {
    setIdeOpen(open);
    if (open) {
      window.dispatchEvent(new Event('ide-open'));
    } else {
      window.dispatchEvent(new Event('ide-close'));
    }
  };

  useEffect(() => {
    getProject(id);
  }, [getProject, id]);

  const handleDelete = () => {
    if (window.confirm('Are you sure you want to delete this project? This cannot be undone!')) {
      deleteProject(id);
      history.push('/student/dashboard');
    }
  };

  if (loading || !project) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 text-[#667eea] animate-spin" />
          <p className="text-[#f5f5f7] font-medium" style={{ letterSpacing: '-0.02em' }}>Loading project...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black py-8 px-4" style={{ position: 'relative' }}>
      {/* Gradient Orbs */}
      <div className="absolute top-20 left-10 w-96 h-96 bg-gradient-to-br from-[#741AB0] to-[#FF66D9] rounded-full blur-[120px] opacity-20"></div>
      <div className="absolute bottom-20 right-10 w-96 h-96 bg-gradient-to-br from-[#FF66D9] to-[#741AB0] rounded-full blur-[120px] opacity-20"></div>
      
      <div className="max-w-6xl mx-auto" style={{ position: 'relative', zIndex: 1 }}>
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={() => history.push('/student/dashboard')}
            className="flex items-center gap-2 px-6 py-3 rounded-full font-semibold transition-all"
            style={{
              background: 'rgba(255, 255, 255, 0.1)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#f5f5f7'
            }}
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Dashboard
          </button>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-[#741AB0] via-[#FF66D9] to-[#F7E9F1] bg-clip-text text-transparent" style={{ letterSpacing: '-0.02em' }}>Project Details</h1>
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left Column - Project Details */}
          <div className="lg:col-span-2">
            <div 
              className="rounded-3xl p-8 mb-8"
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
              }}
            >
              {/* Project Header */}
              <div className="mb-6">
                <h2 className="text-3xl font-bold text-[#f5f5f7] mb-3" style={{ letterSpacing: '-0.02em' }}>{project.name}</h2>
                <span className={`inline-block px-4 py-1.5 rounded-full text-sm font-semibold border ${getStatusStyles(project.status)}`}>
                  {project.status.toUpperCase()}
                </span>
              </div>

              <div className="pt-6 mb-6" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
                <h3 className="text-sm font-semibold text-[#a1a1a6] uppercase mb-2">Description</h3>
                <p className="text-[#f5f5f7] leading-relaxed">{project.description}</p>
              </div>

              <div className="pt-6 mb-6" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-sm font-semibold text-[#a1a1a6] uppercase mb-2">Submission Date</h3>
                    <div className="flex items-center gap-2 text-[#f5f5f7]">
                      <Calendar className="w-4 h-4 text-[#667eea]" />
                      <span>{moment(project.createdAt).format('MMMM D, YYYY')}</span>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#a1a1a6] uppercase mb-2">Last Updated</h3>
                    <div className="flex items-center gap-2 text-[#f5f5f7]">
                      <Calendar className="w-4 h-4 text-[#764ba2]" />
                      <span>{moment(project.updatedAt).format('MMMM D, YYYY')}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-6 mb-6" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
                <h3 className="text-sm font-semibold text-[#a1a1a6] uppercase mb-3">Technology Stack</h3>
                <div className="flex flex-wrap gap-2">
                  {project.stack.map((tech, index) => (
                    <span
                      key={index}
                      className="px-3 py-1.5 rounded-full text-sm font-medium"
                      style={{
                        background: 'rgba(102, 126, 234, 0.2)',
                        color: '#667eea',
                        border: '1px solid rgba(102, 126, 234, 0.3)'
                      }}
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-6" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
                <h3 className="text-sm font-semibold text-[#a1a1a6] uppercase mb-3">Project Files</h3>
                <div className="flex flex-wrap gap-3">
                  <a
                    href={`/api/files/download/zip/${project._id}`}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-full font-semibold hover:shadow-lg transform hover:scale-105 transition-all duration-300"
                    style={{
                      background: 'linear-gradient(135deg, #3b82f6 0%, #667eea 100%)',
                      color: '#f5f5f7'
                    }}
                  >
                    <Download className="w-4 h-4" />
                    Download Project ZIP
                  </a>
                  <a
                    href={`/api/files/download/latex/${project._id}`}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-full font-semibold hover:shadow-lg transform hover:scale-105 transition-all duration-300"
                    style={{
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      color: '#f5f5f7'
                    }}
                  >
                    <FileText className="w-4 h-4" />
                    Download LaTeX File
                  </a>
                </div>
              </div>

              {/* Review Section */}
              {project.status === 'reviewed' && (
                <div 
                  className="rounded-2xl p-6 mt-6"
                  style={{
                    background: 'rgba(34, 197, 94, 0.1)',
                    border: '1px solid rgba(34, 197, 94, 0.3)'
                  }}
                >
                  <h3 className="text-lg font-bold text-green-400 mb-3">Review Comments</h3>
                  <p className="text-[#f5f5f7] leading-relaxed mb-4">
                    {project.reviewComments || 'No review comments provided.'}
                  </p>
                  <div className="flex flex-col gap-1 text-sm text-[#a1a1a6]">
                    <p>
                      <span className="font-semibold text-[#f5f5f7]">Reviewed by:</span>{' '}
                      {project.reviewedBy ? project.reviewedBy.username : 'Administrator'}
                    </p>
                    <p>
                      <span className="font-semibold text-[#f5f5f7]">Review Date:</span>{' '}
                      {project.reviewedAt ? moment(project.reviewedAt).format('MMMM D, YYYY') : 'N/A'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Actions */}
          <div className="lg:col-span-1">
            <div 
              className="rounded-3xl p-6 sticky top-8"
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
              }}
            >
              <h3 className="text-xl font-bold text-[#f5f5f7] mb-4" style={{ letterSpacing: '-0.02em' }}>Actions</h3>
              <div className="space-y-3">
                <button
                  onClick={() => setChatOpen(true)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-full font-semibold hover:shadow-lg transform hover:scale-105 transition-all"
                  style={{
                    background: 'linear-gradient(135deg, #22c55e 0%, #10b981 100%)',
                    color: '#f5f5f7'
                  }}
                >
                  <MessageSquare className="w-5 h-5" />
                  Open Chat
                </button>
                <button
                  onClick={() => handleIdeToggle(true)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-full font-semibold hover:shadow-lg transform hover:scale-105 transition-all"
                  style={{
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: '#f5f5f7'
                  }}
                >
                  <Code className="w-5 h-5" />
                  Open in IDE
                </button>
                <RouterLink
                  to={`/student/projects/${project._id}/edit`}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-full font-semibold transition-all hover:scale-105"
                  style={{
                    background: 'rgba(59, 130, 246, 0.2)',
                    border: '1px solid rgba(59, 130, 246, 0.3)',
                    color: '#3b82f6'
                  }}
                >
                  <Edit className="w-5 h-5" />
                  Edit Project
                </RouterLink>
                <button
                  onClick={handleDelete}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-full font-semibold transition-all hover:scale-105"
                  style={{
                    background: 'rgba(239, 68, 68, 0.2)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    color: '#ef4444'
                  }}
                >
                  <Trash2 className="w-5 h-5" />
                  Delete Project
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* IDE Modal */}
      {ideOpen && (
        <div className="fixed inset-0 bg-black" style={{ zIndex: 99999 }}>
          <EnhancedCodeEditor
            projectId={id}
            onClose={() => handleIdeToggle(false)}
            userRole="student"
          />
        </div>
      )}

      {/* Chat Modal */}
      {chatOpen && auth.user && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl h-[80vh] relative">
            <button
              onClick={() => setChatOpen(false)}
              className="absolute top-4 right-4 z-10 p-2.5 rounded-full bg-white hover:bg-gray-100 transition-all shadow-md hover:shadow-lg"
              style={{ border: '1px solid rgba(0, 0, 0, 0.1)' }}
            >
              <X className="w-5 h-5 text-gray-700" />
            </button>
            <ChatPanel projectId={id} />
          </div>
        </div>
      )}
    </div>
  );
};





StudentProjectDetail.propTypes = {
  getProject: PropTypes.func.isRequired,
  deleteProject: PropTypes.func.isRequired,
  project: PropTypes.object.isRequired,
  auth: PropTypes.object.isRequired,
  history: PropTypes.object.isRequired
};

const mapStateToProps = (state) => ({
  project: state.project,
  auth: state.auth
});

export default connect(
  mapStateToProps,
  { getProject, deleteProject }
)(StudentProjectDetail);