import React, { useEffect, useState } from 'react';
import { connect } from 'react-redux';
import { useParams, useHistory, Link as RouterLink } from 'react-router-dom';
import PropTypes from 'prop-types';
import { 
  ArrowLeft, 
  Code, 
  Download, 
  FileText, 
  Terminal as TerminalIcon, 
  Calendar,
  User,
  BookOpen,
  Loader2,
  X,
  Save
} from 'lucide-react';
import { getProject, updateProject } from '../../redux/actions/projectActions';
import { setAlert } from '../../redux/actions/alertActions';
import EnhancedCodeEditor from '../ide/EnhancedCodeEditor';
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

const AdminProjectDetail = ({
  getProject,
  updateProject,
  setAlert,
  project: { project, loading }
}) => {
  const { id } = useParams();
  const history = useHistory();
  const [ideOpen, setIdeOpen] = useState(false);
  const [reviewData, setReviewData] = useState({
    status: '',
    reviewComments: ''
  });

  useEffect(() => {
    getProject(id);
  }, [getProject, id]);

  useEffect(() => {
    if (project) {
      setReviewData({
        status: project.status || '',
        reviewComments: project.reviewComments || ''
      });
    }
  }, [project]);

  const handleChange = (e) => {
    setReviewData({ ...reviewData, [e.target.name]: e.target.value });
  };

  const handleSubmitReview = (e) => {
    e.preventDefault();
    updateProject(id, reviewData);
    setAlert('Project review submitted', 'success');
  };

  if (loading || !project) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-purple-50 to-pink-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 text-purple-600 animate-spin" />
          <p className="text-gray-600 font-medium">Loading project details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-purple-50 to-pink-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={() => history.goBack()}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border-2 border-gray-300 text-gray-700 font-semibold hover:bg-white hover:shadow-md transition-all"
          >
            <ArrowLeft className="w-5 h-5" />
            Back
          </button>
          <h1 className="text-3xl font-bold text-gray-900">Project Review</h1>
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left Column - Project Details */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-3xl shadow-2xl p-8 mb-8">
              {/* Project Header */}
              <div className="mb-6">
                <h2 className="text-3xl font-bold text-gray-900 mb-3">{project.name}</h2>
                <span className={`inline-block px-4 py-1.5 rounded-full text-sm font-semibold border ${getStatusStyles(project.status)}`}>
                  {project.status.toUpperCase()}
                </span>
              </div>

              <div className="border-t border-gray-200 pt-6 mb-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <User className="w-5 h-5 text-purple-600" />
                  Student Information
                </h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Name</p>
                    <p className="font-semibold text-gray-900">{project.student.username}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Roll Number</p>
                    <p className="font-semibold text-gray-900">{project.student.rollNo}</p>
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-200 pt-6 mb-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-purple-600" />
                  Project Information
                </h3>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Description</p>
                    <p className="text-gray-900 leading-relaxed">{project.description}</p>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600 mb-1 flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        Submission Date
                      </p>
                      <p className="font-semibold text-gray-900">
                        {moment(project.createdAt).format('MMMM D, YYYY')}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1 flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        Last Updated
                      </p>
                      <p className="font-semibold text-gray-900">
                        {moment(project.updatedAt).format('MMMM D, YYYY')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-200 pt-6">
                <p className="text-sm text-gray-600 mb-3">Technology Stack</p>
                <div className="flex flex-wrap gap-2">
                  {project.stack.map((tech, index) => (
                    <span
                      key={index}
                      className="px-3 py-1.5 rounded-full text-sm font-medium bg-gradient-to-r from-blue-600 to-purple-600 text-white"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Review Form */}
            <div className="bg-white rounded-3xl shadow-2xl p-8">
              <h3 className="text-2xl font-bold text-gray-900 mb-6">Submit Review</h3>
              <form onSubmit={handleSubmitReview} className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Status
                  </label>
                  <select
                    name="status"
                    value={reviewData.status}
                    onChange={handleChange}
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-300 focus:border-purple-500 focus:outline-none"
                  >
                    <option value="submitted">Submitted</option>
                    <option value="reviewed">Reviewed</option>
                    <option value="pending">Pending</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Review Comments
                  </label>
                  <textarea
                    name="reviewComments"
                    value={reviewData.reviewComments}
                    onChange={handleChange}
                    rows={6}
                    placeholder="Enter your feedback about the project here..."
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-300 focus:border-purple-500 focus:outline-none resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 text-white font-semibold hover:shadow-lg transform hover:scale-105 transition-all"
                >
                  <Save className="w-5 h-5" />
                  Submit Review
                </button>
              </form>
            </div>
          </div>

          {/* Right Column - Actions */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-3xl shadow-2xl p-6 sticky top-8">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Actions</h3>
              <div className="space-y-3">
                <button
                  onClick={() => setIdeOpen(true)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold hover:shadow-lg transform hover:scale-105 transition-all"
                >
                  <Code className="w-5 h-5" />
                  Open in IDE
                </button>
                <RouterLink
                  to={`/admin/terminal/${project._id}`}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold hover:shadow-lg transform hover:scale-105 transition-all"
                >
                  <TerminalIcon className="w-5 h-5" />
                  Launch Terminal
                </RouterLink>
                <a
                  href={`/api/files/download/zip/${project._id}`}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 border-blue-600 text-blue-600 font-semibold hover:bg-blue-50 transition-all"
                >
                  <Download className="w-5 h-5" />
                  Download ZIP
                </a>
                <a
                  href={`/api/files/download/latex/${project._id}`}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 border-purple-600 text-purple-600 font-semibold hover:bg-purple-50 transition-all"
                >
                  <FileText className="w-5 h-5" />
                  Download LaTeX
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* IDE Modal */}
        {ideOpen && (
          <div className="fixed inset-0 z-50 bg-black bg-opacity-50 backdrop-blur-sm">
            <div className="h-full w-full bg-white">
              <div className="h-full flex flex-col">
                <div className="flex items-center justify-between p-4 border-b">
                  <h3 className="text-xl font-bold text-gray-900">Code Editor</h3>
                  <button
                    onClick={() => setIdeOpen(false)}
                    className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <X className="w-6 h-6 text-gray-600" />
                  </button>
                </div>
                <div className="flex-1 overflow-hidden">
                  <EnhancedCodeEditor
                    projectId={id}
                    onClose={() => setIdeOpen(false)}
                    userRole="admin"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

AdminProjectDetail.propTypes = {
  getProject: PropTypes.func.isRequired,
  updateProject: PropTypes.func.isRequired,
  setAlert: PropTypes.func.isRequired,
  project: PropTypes.object.isRequired
};

const mapStateToProps = (state) => ({
  project: state.project
});

export default connect(
  mapStateToProps,
  { getProject, updateProject, setAlert }
)(AdminProjectDetail);
