import React, { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { connect } from 'react-redux';
import PropTypes from 'prop-types';
import { Plus, Eye, Filter, Calendar, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { getProjects } from '../../redux/actions/projectActions';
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

const StudentDashboard = ({ 
  getProjects, 
  auth: { user }, 
  project: { projects, loading, pagination } 
}) => {
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    getProjects(page, 10, statusFilter);
  }, [getProjects, page, statusFilter]);

  const handleStatusChange = (e) => {
    setStatusFilter(e.target.value);
    setPage(1);
  };

  const handleChangePage = (newPage) => {
    setPage(newPage);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 text-[#667eea] animate-spin" />
          <p className="text-[#f5f5f7] font-medium" style={{ letterSpacing: '-0.02em' }}>Loading projects...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black py-8 px-4" style={{ position: 'relative' }}>
      {/* Gradient Orbs */}
      <div className="absolute top-20 left-10 w-96 h-96 bg-gradient-to-br from-[#667eea] to-[#764ba2] rounded-full blur-[120px] opacity-20"></div>
      <div className="absolute bottom-20 right-10 w-96 h-96 bg-gradient-to-br from-[#764ba2] to-[#667eea] rounded-full blur-[120px] opacity-20"></div>
      
      <div className="max-w-7xl mx-auto" style={{ position: 'relative', zIndex: 1 }}>
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-[#667eea] to-[#764ba2] bg-clip-text text-transparent" style={{ letterSpacing: '-0.02em' }}>
              My Projects
            </h1>
            <p className="text-[#a1a1a6]" style={{ letterSpacing: '-0.02em' }}>Submit and manage your projects on Review Lab</p>
          </div>
          <RouterLink
            to="/student/projects/add"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-semibold hover:shadow-xl transform hover:scale-105 transition-all duration-300"
            style={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: '#f5f5f7'
            }}
          >
            <Plus className="w-5 h-5" />
            Submit New Project
          </RouterLink>
        </div>

        {/* Filter Section - Glassmorphism */}
        <div 
          className="rounded-2xl p-6 mb-8"
          style={{
            background: 'rgba(255, 255, 255, 0.05)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
          }}
        >
          <div className="grid md:grid-cols-2 gap-4 items-center">
            <div className="space-y-2">
              <label htmlFor="status-filter" className="flex items-center gap-2 text-sm font-semibold text-[#f5f5f7]">
                <Filter className="w-4 h-4" />
                Filter by Status
              </label>
              <select
                id="status-filter"
                value={statusFilter}
                onChange={handleStatusChange}
                className="w-full px-4 py-2.5 rounded-xl focus:outline-none transition-colors text-[#f5f5f7]"
                style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.1)'
                }}
              >
                <option value="" style={{ background: '#000' }}>All Projects</option>
                <option value="submitted" style={{ background: '#000' }}>Submitted</option>
                <option value="reviewed" style={{ background: '#000' }}>Reviewed</option>
                <option value="pending" style={{ background: '#000' }}>Pending</option>
              </select>
            </div>
            <div className="flex items-center justify-end">
              <p className="text-sm text-[#a1a1a6]">
                Showing <span className="font-semibold text-[#f5f5f7]">{projects.length}</span> of{' '}
                <span className="font-semibold text-[#f5f5f7]">{pagination?.total || 0}</span> projects
              </p>
            </div>
          </div>
        </div>

        {/* Projects Grid - Glassmorphism */}
        {projects.length === 0 ? (
          <div 
            className="rounded-3xl p-12 text-center"
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
            }}
          >
            <div className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
              <Plus className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-[#f5f5f7] mb-2" style={{ letterSpacing: '-0.02em' }}>No projects found</h2>
            <p className="text-[#a1a1a6] mb-6">Start by adding your first project</p>
            <RouterLink
              to="/student/projects/add"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-semibold hover:shadow-xl transform hover:scale-105 transition-all duration-300"
              style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: '#f5f5f7'
              }}
            >
              <Plus className="w-5 h-5" />
              Add Project
            </RouterLink>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project, index) => (
              <div
                key={project._id}
                className="group rounded-2xl hover:shadow-2xl transition-all duration-300 overflow-hidden transform hover:-translate-y-2"
                style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  backdropFilter: 'blur(20px)',
                  WebkitBackdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
                  animationDelay: `${index * 50}ms`
                }}
              >
                {/* Status Badge */}
                <div className="p-6 pb-4">
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${getStatusStyles(project.status)}`}>
                    {project.status.toUpperCase()}
                  </span>
                </div>

                {/* Content */}
                <div className="px-6 pb-6 space-y-4">
                  <h3 className="text-xl font-bold text-[#f5f5f7] group-hover:text-[#667eea] transition-colors line-clamp-2" style={{ letterSpacing: '-0.02em' }}>
                    {project.name}
                  </h3>
                  
                  <p className="text-[#a1a1a6] text-sm line-clamp-2">
                    {project.description}
                  </p>

                  <div className="flex items-center gap-2 text-sm text-[#a1a1a6]">
                    <Calendar className="w-4 h-4" />
                    <span>Submitted: {moment(project.createdAt).format('MMM D, YYYY')}</span>
                  </div>

                  <div className="pt-4" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
                    <p className="text-sm font-semibold text-[#f5f5f7] mb-2">Tech Stack:</p>
                    <div className="flex flex-wrap gap-2">
                      {project.stack.map((tech, index) => (
                        <span
                          key={index}
                          className="px-3 py-1 rounded-lg text-xs font-medium"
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

                  {project.reviewComments && (
                    <div className="pt-4" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
                      <p className="text-sm font-semibold text-[#f5f5f7] mb-2">Review Comments:</p>
                      <p className="text-sm text-[#a1a1a6] line-clamp-3">
                        {project.reviewComments}
                      </p>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="px-6 pb-6">
                  <RouterLink
                    to={`/student/projects/${project._id}`}
                    className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-full font-semibold hover:shadow-lg transform hover:scale-105 transition-all duration-300"
                    style={{
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      color: '#f5f5f7'
                    }}
                  >
                    <Eye className="w-4 h-4" />
                    View Details
                  </RouterLink>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination - Glassmorphism */}
        {pagination && pagination.pages > 1 && (
          <div className="flex items-center justify-center gap-4 mt-8">
            <button
              disabled={page === 1}
              onClick={() => handleChangePage(page - 1)}
              className="flex items-center gap-2 px-6 py-3 rounded-full font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              style={{
                background: page === 1 ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.1)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: '#f5f5f7'
              }}
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </button>
            
            <span className="px-4 py-2 text-[#f5f5f7] font-medium" style={{ letterSpacing: '-0.02em' }}>
              Page <span className="font-bold bg-gradient-to-r from-[#667eea] to-[#764ba2] bg-clip-text text-transparent">{page}</span> of <span className="font-bold">{pagination.pages}</span>
            </span>
            
            <button
              disabled={page === pagination.pages}
              onClick={() => handleChangePage(page + 1)}
              className="flex items-center gap-2 px-6 py-3 rounded-full font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              style={{
                background: page === pagination.pages ? 'rgba(255, 255, 255, 0.05)' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: '#f5f5f7'
              }}
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

StudentDashboard.propTypes = {
  getProjects: PropTypes.func.isRequired,
  auth: PropTypes.object.isRequired,
  project: PropTypes.object.isRequired
};

const mapStateToProps = (state) => ({
  auth: state.auth,
  project: state.project
});

export default connect(mapStateToProps, { getProjects })(StudentDashboard);