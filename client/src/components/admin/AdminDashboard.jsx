import React, { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { connect } from 'react-redux';
import PropTypes from 'prop-types';
import { CheckCircle, ChevronLeft, ChevronRight, Clock, Eye, FolderOpen, Search } from 'lucide-react';
import moment from 'moment';
import { getAdminProjects } from '../../redux/actions/adminActions';
import { Button, Card, EmptyState, FieldBlock, LoadingState, PageHeader, PageShell, SelectInput, StatCard, StatusBadge, TextInput } from '../ui/Primitives';

const AdminDashboard = ({ getAdminProjects, admin: { projects = [], stats, loading, pagination } }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);

  useEffect(() => {
    getAdminProjects(page, limit, statusFilter, searchTerm);
  }, [getAdminProjects, page, limit, statusFilter, searchTerm]);

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
    getAdminProjects(1, limit, statusFilter, searchTerm);
  };

  if (loading) {
    return <LoadingState label="Loading reviewer dashboard..." />;
  }

  return (
    <PageShell wide>
      <PageHeader
        eyebrow="Reviewer workspace"
        title="Reviewer dashboard"
        description="Review incoming submissions, filter by status, and open a project for inspection."
        actions={<Button as={RouterLink} to="/admin/projects" variant="outline">All projects</Button>}
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={FolderOpen} label="Total projects" value={stats?.total || 0} />
        <StatCard icon={CheckCircle} label="Submitted" value={stats?.submitted || 0} />
        <StatCard icon={CheckCircle} label="Reviewed" value={stats?.reviewed || 0} />
        <StatCard icon={Clock} label="Pending" value={stats?.pending || 0} />
      </div>

      <Card className="mb-6 p-5">
        <form onSubmit={handleSearch} className="grid gap-4 md:grid-cols-[minmax(0,1fr)_16rem_auto] md:items-end">
          <FieldBlock label="Search projects" htmlFor="project-search">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <TextInput id="project-search" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Project name" className="pl-10" />
            </div>
          </FieldBlock>
          <FieldBlock label="Status" htmlFor="status-filter">
            <SelectInput id="status-filter" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}>
              <option value="">All statuses</option>
              <option value="submitted">Submitted</option>
              <option value="reviewed">Reviewed</option>
              <option value="pending">Pending</option>
            </SelectInput>
          </FieldBlock>
          <Button type="submit">
            <Search data-icon="inline-start" />
            Search
          </Button>
        </form>
      </Card>

      {projects.length === 0 ? (
        <EmptyState icon={FolderOpen} title="No projects found" description="Try changing the search or status filter." />
      ) : (
        <div className="table-shell">
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Student</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => (
                  <tr key={project._id}>
                    <td>
                      <p className="font-semibold text-foreground">{project.name}</p>
                    </td>
                    <td>
                      <p className="text-foreground">{project.student?.username || 'Unknown'}</p>
                      {project.student?.rollNo && <p className="text-xs text-muted-foreground">{project.student.rollNo}</p>}
                    </td>
                    <td className="text-muted-foreground">{moment(project.createdAt).format('MMM D, YYYY')}</td>
                    <td><StatusBadge status={project.status}>{project.status?.toUpperCase()}</StatusBadge></td>
                    <td>
                      <div className="flex justify-end">
                        <Button as={RouterLink} to={{ pathname: `/admin/projects/${project._id}`, state: { from: 'dashboard' } }} variant="outline" size="sm">
                          <Eye data-icon="inline-start" />
                          Review
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {pagination && pagination.pages > 1 && (
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>
            <ChevronLeft data-icon="inline-start" />
            Previous
          </Button>
          <span className="text-sm font-medium text-muted-foreground">Page <span className="text-foreground">{page}</span> of <span className="text-foreground">{pagination.pages}</span></span>
          <Button variant="outline" disabled={page === pagination.pages} onClick={() => setPage(page + 1)}>
            Next
            <ChevronRight data-icon="inline-end" />
          </Button>
        </div>
      )}
    </PageShell>
  );
};

AdminDashboard.propTypes = {
  getAdminProjects: PropTypes.func.isRequired,
  admin: PropTypes.object.isRequired,
};

const mapStateToProps = (state) => ({ admin: state.admin });

export default connect(mapStateToProps, { getAdminProjects })(AdminDashboard);
