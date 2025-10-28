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
  MessageSquare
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
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-purple-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
          <p className="text-gray-600 font-medium">Loading project...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-purple-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={() => history.push('/student/dashboard')}
            className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Project Details</h1>
        </div>

        {/* Main Content */}
        <div className="bg-white rounded-3xl shadow-2xl p-8 border border-gray-100 mb-8">
          {/* Title and Actions */}
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-6">
            <div className="flex-1">
              <h2 className="text-3xl font-bold text-gray-900 mb-3">{project.name}</h2>
              <span className={`inline-flex px-4 py-1.5 rounded-full text-sm font-semibold border ${getStatusStyles(project.status)}`}>
                {project.status.toUpperCase()}
              </span>
            </div>
            
            {/* Action Buttons */}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setChatOpen(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 text-white font-semibold hover:shadow-lg transform hover:scale-105 transition-all duration-300"
              >
                <MessageSquare className="w-4 h-4" />
                Chat
              </button>
              <button
                onClick={() => setIdeOpen(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold hover:shadow-lg transform hover:scale-105 transition-all duration-300"
              >
                <Code className="w-4 h-4" />
                Open IDE
              </button>
              <RouterLink
                to={`/student/projects/${project._id}/edit`}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border-2 border-blue-600 text-blue-600 font-semibold hover:bg-blue-50 transition-all"
              >
                <Edit className="w-4 h-4" />
                Edit
              </RouterLink>
              <button
                onClick={handleDelete}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border-2 border-red-600 text-red-600 font-semibold hover:bg-red-50 transition-all"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            </div>
          </div>

          <div className="border-t border-gray-200 my-6" />

          {/* Project Info Grid */}
          <div className="space-y-6">
            {/* Description */}
            <div>
              <h3 className="text-sm font-semibold text-gray-500 uppercase mb-2">Description</h3>
              <p className="text-gray-900 leading-relaxed">{project.description}</p>
            </div>

            {/* Dates */}
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-semibold text-gray-500 uppercase mb-2">Submission Date</h3>
                <div className="flex items-center gap-2 text-gray-900">
                  <Calendar className="w-4 h-4 text-blue-600" />
                  <span>{moment(project.createdAt).format('MMMM D, YYYY')}</span>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-500 uppercase mb-2">Last Updated</h3>
                <div className="flex items-center gap-2 text-gray-900">
                  <Calendar className="w-4 h-4 text-purple-600" />
                  <span>{moment(project.updatedAt).format('MMMM D, YYYY')}</span>
                </div>
              </div>
            </div>

            {/* Technology Stack */}
            <div>
              <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3">Technology Stack</h3>
              <div className="flex flex-wrap gap-2">
                {project.stack.map((tech, index) => (
                  <span
                    key={index}
                    className="px-3 py-1.5 bg-gradient-to-r from-blue-50 to-purple-50 text-blue-700 rounded-lg text-sm font-medium border border-blue-100"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            <div className="border-t border-gray-200 my-6" />

            {/* Project Files */}
            <div>
              <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3">Project Files</h3>
              <div className="flex flex-wrap gap-3">
                <a
                  href={`/api/files/download/zip/${project._id}`}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 hover:shadow-lg transform hover:scale-105 transition-all duration-300"
                >
                  <Download className="w-4 h-4" />
                  Download Project ZIP
                </a>
                <a
                  href={`/api/files/download/latex/${project._id}`}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 text-white font-semibold hover:bg-purple-700 hover:shadow-lg transform hover:scale-105 transition-all duration-300"
                >
                  <FileText className="w-4 h-4" />
                  Download LaTeX File
                </a>
              </div>
            </div>

            {/* Review Section */}
            {project.status === 'reviewed' && (
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl p-6 border-2 border-green-200">
                <h3 className="text-lg font-bold text-gray-900 mb-3">Review Comments</h3>
                <p className="text-gray-800 leading-relaxed mb-4">
                  {project.reviewComments || 'No review comments provided.'}
                </p>
                <div className="flex flex-col gap-1 text-sm text-gray-600">
                  <p>
                    <span className="font-semibold">Reviewed by:</span>{' '}
                    {project.reviewedBy ? project.reviewedBy.username : 'Administrator'}
                  </p>
                  <p>
                    <span className="font-semibold">Review Date:</span>{' '}
                    {project.reviewedAt ? moment(project.reviewedAt).format('MMMM D, YYYY') : 'N/A'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* IDE Modal */}
      {ideOpen && (
        <div className="fixed inset-0 z-50">
          <EnhancedCodeEditor
            projectId={id}
            onClose={() => setIdeOpen(false)}
            userRole="student"
          />
        </div>
      )}

      {/* Chat Modal */}
      {chatOpen && auth.user && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[80vh] relative">
            <button
              onClick={() => setChatOpen(false)}
              className="absolute top-4 right-4 z-10 p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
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