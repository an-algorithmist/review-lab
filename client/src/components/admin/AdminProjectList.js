import React, { useEffect, useState } from 'react';
import { connect } from 'react-redux';
import PropTypes from 'prop-types';
import { Link as RouterLink } from 'react-router-dom';
import moment from 'moment';
import { Search, Eye, Loader2, FolderOpen, TrendingUp, Clock, CheckCircle, Download, Terminal as TerminalIcon } from 'lucide-react';
import { getAdminProjects } from '../../redux/actions/adminActions';

const getStatusStyles = (status) => {
  switch (status) {
    case 'submitted':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'reviewed':
      return 'bg-green-100 text-green-800 border-green-200';
    case 'pending':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'approved':
      return 'bg-green-100 text-green-800 border-green-200';
    case 'rejected':
      return 'bg-red-100 text-red-800 border-red-200';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
};

const AdminProjectList = ({ getAdminProjects, admin: { projects, stats, pagination, loading } }) => {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const rowsPerPage = 10; // Fixed rows per page

  useEffect(() => {
    getAdminProjects(page, rowsPerPage, status, search);
  }, [getAdminProjects, page, rowsPerPage, status, search]);

  const handleChangePage = (newPage) => {
    setPage(newPage);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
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
      <div className="absolute top-20 left-10 w-96 h-96 bg-gradient-to-br from-[#741AB0] to-[#FF66D9] rounded-full blur-[120px] opacity-20"></div>
      <div className="absolute bottom-20 right-10 w-96 h-96 bg-gradient-to-br from-[#FF66D9] to-[#741AB0] rounded-full blur-[120px] opacity-20"></div>
      
      <div className="max-w-7xl mx-auto" style={{ position: 'relative', zIndex: 1 }}>
        <h1 className="text-4xl font-bold bg-gradient-to-r from-[#741AB0] via-[#FF66D9] to-[#F7E9F1] bg-clip-text text-transparent mb-2" style={{ letterSpacing: '-0.02em' }}>Project Review List</h1>
        <p className="text-[#a1a1a6] text-lg mb-8" style={{ letterSpacing: '-0.02em' }}>Manage and review all submitted projects</p>

        {/* Stats - Glassmorphism */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div 
            className="rounded-2xl p-6 transition-all duration-500 hover:scale-105"
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#741AB0] via-[#FF66D9] to-[#F7E9F1] flex items-center justify-center">
                <FolderOpen className="w-6 h-6 text-white" />
              </div>
              <TrendingUp className="w-5 h-5 text-green-400" />
            </div>
            <p className="text-sm text-[#a1a1a6] mb-1">Total</p>
            <p className="text-3xl font-bold text-[#f5f5f7]">{stats?.total || 0}</p>
          </div>
          <div 
            className="rounded-2xl p-6 transition-all duration-500 hover:scale-105"
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
            }}
          >
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-yellow-500 to-orange-500 flex items-center justify-center mb-2">
              <Clock className="w-6 h-6 text-white" />
            </div>
            <p className="text-sm text-[#a1a1a6] mb-1">Pending</p>
            <p className="text-3xl font-bold text-yellow-400">{stats?.pending || 0}</p>
          </div>
          <div 
            className="rounded-2xl p-6 transition-all duration-500 hover:scale-105"
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
            }}
          >
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center mb-2">
              <CheckCircle className="w-6 h-6 text-white" />
            </div>
            <p className="text-sm text-[#a1a1a6] mb-1">Submitted</p>
            <p className="text-3xl font-bold text-blue-400">{stats?.submitted || 0}</p>
          </div>
          <div 
            className="rounded-2xl p-6 transition-all duration-500 hover:scale-105"
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
            }}
          >
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center mb-2">
              <CheckCircle className="w-6 h-6 text-white" />
            </div>
            <p className="text-sm text-[#a1a1a6] mb-1">Reviewed</p>
            <p className="text-3xl font-bold text-green-400">{stats?.reviewed || 0}</p>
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
          <form onSubmit={handleSearch} className="grid md:grid-cols-12 gap-4">
            <div className="md:col-span-6 relative">
              <input
                type="text"
                placeholder="Search projects..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-12 pr-4 py-3 rounded-xl focus:outline-none text-[#f5f5f7]"
                style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.1)'
                }}
              />
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#a1a1a6]" />
            </div>
            <div className="md:col-span-4">
              <select
                value={status}
                onChange={(e) => { setStatus(e.target.value); setPage(1); }}
                className="w-full px-4 py-3 rounded-xl focus:outline-none text-[#f5f5f7]"
                style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.1)'
                }}
              >
                <option value="" style={{ background: '#000' }}>All Statuses</option>
                <option value="pending" style={{ background: '#000' }}>Pending</option>
                <option value="submitted" style={{ background: '#000' }}>Submitted</option>
                <option value="reviewed" style={{ background: '#000' }}>Reviewed</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                className="w-full px-4 py-3 rounded-full font-semibold hover:shadow-lg transition-all"
                style={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: '#f5f5f7'
                }}
              >
                Search
              </button>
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
                  <th className="px-6 py-4 text-center text-sm font-semibold text-[#f5f5f7]">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'rgba(255, 255, 255, 0.05)' }}>
                {projects && projects.length > 0 ? (
                  projects.map((project) => (
                    <tr key={project._id} className="hover:bg-[rgba(255,255,255,0.03)] transition-colors">
                      <td className="px-6 py-4 font-medium text-[#f5f5f7]">{project.name}</td>
                      <td className="px-6 py-4 text-[#a1a1a6]">
                        {project.student ? project.student.username : 'Unknown'}
                      </td>
                      <td className="px-6 py-4 text-[#a1a1a6]">
                        {moment(project.createdAt).format('MMM D, YYYY')}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold border ${getStatusStyles(project.status)}`}>
                          {project.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <RouterLink
                            to={{
                              pathname: `/admin/projects/${project._id}`,
                              state: { from: 'projects' }
                            }}
                            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[rgba(102,126,234,0.2)] text-[#667eea] hover:bg-[rgba(102,126,234,0.3)] transition-colors"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                            <span className="text-sm font-medium">Review</span>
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
                              state: { from: 'projects' }
                            }}
                            className="p-2 rounded-lg bg-[rgba(118,75,162,0.2)] text-[#764ba2] hover:bg-[rgba(118,75,162,0.3)] transition-colors"
                            title="Launch Terminal"
                          >
                            <TerminalIcon className="w-4 h-4" />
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

          {/* Pagination - Glassmorphism */}
          {pagination && pagination.pages > 1 && (
            <div 
              className="flex items-center justify-between px-6 py-4 border-t"
              style={{ borderColor: 'rgba(255, 255, 255, 0.1)' }}
            >
              <p className="text-sm text-[#a1a1a6]">
                Showing {((page - 1) * rowsPerPage) + 1} to {Math.min(page * rowsPerPage, pagination.total)} of {pagination.total}
              </p>
              <div className="flex gap-2">
                <button
                  disabled={page === 1}
                  onClick={() => handleChangePage(page - 1)}
                  className="px-4 py-2 rounded-full font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  style={{
                    background: page === 1 ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.1)',
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    color: '#f5f5f7'
                  }}
                >
                  Previous
                </button>
                <button
                  disabled={page === pagination.pages}
                  onClick={() => handleChangePage(page + 1)}
                  className="px-4 py-2 rounded-full font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  style={{
                    background: page === pagination.pages ? 'rgba(255, 255, 255, 0.05)' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    color: '#f5f5f7'
                  }}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

AdminProjectList.propTypes = {
  getAdminProjects: PropTypes.func.isRequired,
  admin: PropTypes.object.isRequired
};

const mapStateToProps = (state) => ({
  admin: state.admin
});

export default connect(
  mapStateToProps,
  { getAdminProjects }
)(AdminProjectList);
