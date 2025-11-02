import React, { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { connect } from 'react-redux';
import PropTypes from 'prop-types';
import { 
  FolderOpen, 
  CheckCircle, 
  Clock, 
  Search, 
  Eye, 
  Download, 
  Terminal, 
  ChevronLeft, 
  ChevronRight,
  Loader2,
  TrendingUp
} from 'lucide-react';
import { getAdminProjects } from '../../redux/actions/adminActions';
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

const AdminDashboard = ({ 
  getAdminProjects, 
  admin: { projects, stats, loading, pagination } 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);

  useEffect(() => {
    getAdminProjects(page, limit, statusFilter, searchTerm);
  }, [getAdminProjects, page, limit, statusFilter, searchTerm]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    getAdminProjects(1, limit, statusFilter, searchTerm);
  };

  const handleStatusChange = (e) => {
    setStatusFilter(e.target.value);
    setPage(1);
  };

  const handleChangePage = (newPage) => {
    setPage(newPage);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-purple-50 to-pink-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 text-purple-600 animate-spin" />
          <p className="text-gray-600 font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black py-8 px-4 relative overflow-hidden">
      {/* Background gradient orbs */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-[#667eea] opacity-10 rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-[#764ba2] opacity-10 rounded-full blur-3xl" />
      
      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-semibold mb-2" style={{ letterSpacing: '-0.02em' }}>
            <span className="bg-gradient-to-r from-[#741AB0] via-[#FF66D9] to-[#F7E9F1] bg-clip-text text-transparent">
              Reviewer Dashboard
            </span>
          </h1>
          <p className="text-[#a1a1a6]">Review and provide feedback on project submissions</p>
        </div>

        {/* Stats Cards - Premium Glassmorphism */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Total Projects */}
          <div 
            className="rounded-2xl p-6 transform hover:scale-105 transition-all duration-500"
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-[#741AB0] via-[#FF66D9] to-[#F7E9F1] rounded-xl flex items-center justify-center">
                <FolderOpen className="w-6 h-6 text-white" strokeWidth={1.5} />
              </div>
              <TrendingUp className="w-5 h-5 text-green-400" />
            </div>
            <p className="text-sm text-[#a1a1a6] mb-1">Total Projects</p>
            <p className="text-3xl font-semibold text-[#f5f5f7]">{stats?.total || 0}</p>
          </div>

          {/* Submitted */}
          <div 
            className="rounded-2xl p-6 transform hover:scale-105 transition-all duration-500"
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-[#741AB0] via-[#FF66D9] to-[#F7E9F1] rounded-xl flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-white" strokeWidth={1.5} />
              </div>
            </div>
            <p className="text-sm text-[#a1a1a6] mb-1">Submitted</p>
            <p className="text-3xl font-semibold bg-gradient-to-r from-[#741AB0] via-[#FF66D9] to-[#F7E9F1] bg-clip-text text-transparent">{stats?.submitted || 0}</p>
          </div>

          {/* Reviewed */}
          <div 
            className="rounded-2xl p-6 transform hover:scale-105 transition-all duration-500"
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-[#741AB0] via-[#FF66D9] to-[#F7E9F1] rounded-xl flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-white" strokeWidth={1.5} />
              </div>
            </div>
            <p className="text-sm text-[#a1a1a6] mb-1">Reviewed</p>
            <p className="text-3xl font-semibold text-green-400">{stats?.reviewed || 0}</p>
          </div>

          {/* Pending */}
          <div 
            className="rounded-2xl p-6 transform hover:scale-105 transition-all duration-500"
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-[#741AB0] via-[#FF66D9] to-[#F7E9F1] rounded-xl flex items-center justify-center">
                <Clock className="w-6 h-6 text-white" strokeWidth={1.5} />
              </div>
            </div>
            <p className="text-sm text-[#a1a1a6] mb-1">Pending</p>
            <p className="text-3xl font-semibold text-yellow-400">{stats?.pending || 0}</p>
          </div>
        </div>

        {/* Search & Filter - Glassmorphism */}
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
          <form onSubmit={handleSearch}>
            <div className="grid md:grid-cols-12 gap-4">
              {/* Search Input */}
              <div className="md:col-span-5 relative">
                <input
                  type="text"
                  placeholder="Search projects by name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border transition-all duration-300 focus:outline-none bg-[rgba(255,255,255,0.05)] text-[#f5f5f7] placeholder-[#a1a1a6] border-[rgba(255,255,255,0.1)] focus:border-[#667eea] hover:border-[rgba(255,255,255,0.2)]"
                  style={{
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)'
                  }}
                />
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#a1a1a6]" />
              </div>

              {/* Status Filter */}
              <div className="md:col-span-5">
                <select
                  value={statusFilter}
                  onChange={handleStatusChange}
                  className="w-full px-4 py-3 rounded-xl border transition-all duration-300 focus:outline-none bg-[rgba(255,255,255,0.05)] text-[#f5f5f7] border-[rgba(255,255,255,0.1)] focus:border-[#667eea] hover:border-[rgba(255,255,255,0.2)]"
                  style={{
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)'
                  }}
                >
                  <option value="" className="bg-black">All Statuses</option>
                  <option value="submitted" className="bg-black">Submitted</option>
                  <option value="reviewed" className="bg-black">Reviewed</option>
                  <option value="pending" className="bg-black">Pending</option>
                </select>
              </div>

              {/* Search Button */}
              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-gradient-to-b from-[#0A0A40] via-[#741AB0] to-[#FF66D9] text-white font-medium hover:shadow-[0_20px_40px_rgba(116,26,176,0.4)] transform hover:scale-105 transition-all duration-300"
                >
                  <Search className="w-4 h-4" />
                  Search
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Projects Table - Glassmorphism */}
        <div 
          className="rounded-2xl overflow-hidden"
          style={{
            background: 'rgba(255, 255, 255, 0.05)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
          }}
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead 
                className="border-b"
                style={{
                  borderColor: 'rgba(255, 255, 255, 0.1)'
                }}
              >
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-[#f5f5f7]">Project Name</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-[#f5f5f7]">Student</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-[#f5f5f7]">Submission Date</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-[#f5f5f7]">Status</th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-[#f5f5f7]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'rgba(255, 255, 255, 0.05)' }}>
                {projects && projects.length > 0 ? (
                  projects.map((project) => (
                    <tr key={project._id} className="hover:bg-[rgba(255,255,255,0.03)] transition-colors">
                      <td className="px-6 py-4">
                        <p className="font-medium text-[#f5f5f7]">{project.name}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-[#f5f5f7]">{project.student.username}</p>
                        <p className="text-sm text-[#a1a1a6]">({project.student.rollNo})</p>
                      </td>
                      <td className="px-6 py-4 text-[#a1a1a6]">
                        {moment(project.createdAt).format('MMM D, YYYY')}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold border ${getStatusStyles(project.status)}`}>
                          {project.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <RouterLink
                            to={{
                              pathname: `/admin/projects/${project._id}`,
                              state: { from: 'dashboard' }
                            }}
                            className="p-2 rounded-lg bg-[rgba(102,126,234,0.2)] text-[#667eea] hover:bg-[rgba(102,126,234,0.3)] transition-colors"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </RouterLink>
                          <a
                            href={`/api/files/download/zip/${project._id}`}
                            className="p-2 rounded-lg bg-[rgba(34,197,94,0.2)] text-green-400 hover:bg-[rgba(34,197,94,0.3)] transition-colors"
                            title="Download ZIP"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                          <RouterLink
                            to={{
                              pathname: `/admin/terminal/${project._id}`,
                              state: { from: 'dashboard' }
                            }}
                            className="p-2 rounded-lg bg-[rgba(118,75,162,0.2)] text-[#764ba2] hover:bg-[rgba(118,75,162,0.3)] transition-colors"
                            title="Launch Terminal"
                          >
                            <Terminal className="w-4 h-4" />
                          </RouterLink>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <FolderOpen className="w-12 h-12 text-[#a1a1a6] opacity-30" />
                        <p className="text-[#a1a1a6] font-medium">No projects found</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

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
              Page <span className="font-bold bg-gradient-to-r from-[#741AB0] via-[#FF66D9] to-[#F7E9F1] bg-clip-text text-transparent">{page}</span> of <span className="font-bold">{pagination.pages}</span>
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

AdminDashboard.propTypes = {
  getAdminProjects: PropTypes.func.isRequired,
  admin: PropTypes.object.isRequired
};

const mapStateToProps = (state) => ({
  admin: state.admin
});

export default connect(mapStateToProps, { getAdminProjects })(AdminDashboard);
