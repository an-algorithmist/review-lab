import React, { useEffect, useState } from 'react';
import { connect } from 'react-redux';
import PropTypes from 'prop-types';
import { Link as RouterLink } from 'react-router-dom';
import moment from 'moment';
import { CheckCircle, Clock, Download, Eye, FolderOpen, Search } from 'lucide-react';
import { getAdminProjects } from '../../redux/actions/adminActions';
import { Button, Card, EmptyState, FieldBlock, LoadingState, PageHeader, PageShell, SelectInput, StatCard, StatusBadge, TextInput } from '../ui/Primitives';

const AdminProjectList = ({ getAdminProjects, admin: { projects = [], stats, pagination, loading } }) => {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const rowsPerPage = 10;

  useEffect(() => {
    getAdminProjects(page, rowsPerPage, status, search);
  }, [getAdminProjects, page, rowsPerPage, status, search]);

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
  };

  if (loading) {
    return <LoadingState label="Loading projects..." />;
  }

  return (
    <PageShell wide>
      <PageHeader
        eyebrow="Project review"
        title="All submissions"
        description="Manage every submitted project, open reviews, download archives, or launch a terminal."
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={FolderOpen} label="Total" value={stats?.total || 0} />
        <StatCard icon={Clock} label="Pending" value={stats?.pending || 0} />
        <StatCard icon={CheckCircle} label="Submitted" value={stats?.submitted || 0} />
        <StatCard icon={CheckCircle} label="Reviewed" value={stats?.reviewed || 0} />
      </div>

      <Card className="mb-6 p-5">
        <form onSubmit={handleSearch} className="grid gap-4 md:grid-cols-[minmax(0,1fr)_16rem_auto] md:items-end">
          <FieldBlock label="Search" htmlFor="project-search">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <TextInput id="project-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Project name" className="pl-10" />
            </div>
          </FieldBlock>
          <FieldBlock label="Status" htmlFor="project-status">
            <SelectInput id="project-status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="submitted">Submitted</option>
              <option value="reviewed">Reviewed</option>
            </SelectInput>
          </FieldBlock>
          <Button type="submit">Search</Button>
        </form>
      </Card>

      {projects.length === 0 ? (
        <EmptyState icon={FolderOpen} title="No projects found" description="Try another search term or status filter." />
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
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => (
                  <tr key={project._id}>
                    <td className="font-semibold text-foreground">{project.name}</td>
                    <td className="text-muted-foreground">{project.student ? project.student.username : 'Unknown'}</td>
                    <td className="text-muted-foreground">{moment(project.createdAt).format('MMM D, YYYY')}</td>
                    <td><StatusBadge status={project.status}>{project.status?.toUpperCase()}</StatusBadge></td>
                    <td>
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button as={RouterLink} to={{ pathname: `/admin/projects/${project._id}`, state: { from: 'projects' } }} variant="outline" size="sm">
                          <Eye data-icon="inline-start" />
                          Review
                        </Button>
                        <Button as="a" href={`/api/files/download/zip/${project._id}`} variant="ghost" size="icon" title="Download ZIP" aria-label="Download ZIP">
                          <Download aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination && pagination.pages > 1 && (
            <div className="flex flex-col gap-3 border-t border-border px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">Showing {((page - 1) * rowsPerPage) + 1} to {Math.min(page * rowsPerPage, pagination.total)} of {pagination.total}</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
                <Button variant="outline" size="sm" disabled={page === pagination.pages} onClick={() => setPage(page + 1)}>Next</Button>
              </div>
            </div>
          )}
        </div>
      )}
    </PageShell>
  );
};

AdminProjectList.propTypes = {
  getAdminProjects: PropTypes.func.isRequired,
  admin: PropTypes.object.isRequired,
};

const mapStateToProps = (state) => ({ admin: state.admin });

export default connect(mapStateToProps, { getAdminProjects })(AdminProjectList);
