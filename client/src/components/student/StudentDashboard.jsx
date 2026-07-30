import React, { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { connect } from 'react-redux';
import PropTypes from 'prop-types';
import { Calendar, ChevronLeft, ChevronRight, Eye, Filter, FolderOpen, Plus } from 'lucide-react';
import moment from 'moment';
import { getProjects } from '../../redux/actions/projectActions';
import { Button, Card, EmptyState, FieldBlock, LoadingState, PageHeader, PageShell, SelectInput, StatusBadge, Tag } from '../ui/Primitives';

const StudentDashboard = ({
  getProjects,
  project: { projects = [], loading, pagination },
}) => {
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    getProjects(page, 10, statusFilter);
  }, [getProjects, page, statusFilter]);

  const handleStatusChange = (event) => {
    setStatusFilter(event.target.value);
    setPage(1);
  };

  if (loading) {
    return <LoadingState label="Loading projects..." />;
  }

  return (
    <PageShell wide>
      <PageHeader
        eyebrow="Student workspace"
        title="My projects"
        description="Submit project files, track review state, and reopen feedback from one dashboard."
        actions={(
          <Button as={RouterLink} to="/student/projects/add">
            <Plus data-icon="inline-start" />
            Submit new project
          </Button>
        )}
      />

      <Card className="mb-6 p-5">
        <div className="grid gap-4 md:grid-cols-[minmax(0,24rem)_1fr] md:items-end">
          <FieldBlock label={<span className="inline-flex items-center gap-2"><Filter className="size-4" aria-hidden="true" />Filter by status</span>} htmlFor="status-filter">
            <SelectInput id="status-filter" value={statusFilter} onChange={handleStatusChange}>
              <option value="">All projects</option>
              <option value="submitted">Submitted</option>
              <option value="reviewed">Reviewed</option>
              <option value="pending">Pending</option>
            </SelectInput>
          </FieldBlock>
          <p className="text-sm text-muted-foreground md:text-right">
            Showing <span className="font-semibold text-foreground">{projects.length}</span> of <span className="font-semibold text-foreground">{pagination?.total || 0}</span> projects
          </p>
        </div>
      </Card>

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No projects found"
          description="Submit your first project with its archive, documentation, stack, and description."
          action={(
            <Button as={RouterLink} to="/student/projects/add">
              <Plus data-icon="inline-start" />
              Add project
            </Button>
          )}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => (
            <Card key={project._id} className="flex flex-col gap-5 p-5">
              <div className="flex items-start justify-between gap-3">
                <StatusBadge status={project.status}>{project.status?.toUpperCase()}</StatusBadge>
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Calendar className="size-3.5" aria-hidden="true" />
                  {moment(project.createdAt).format('MMM D, YYYY')}
                </span>
              </div>

              <div className="flex flex-1 flex-col gap-2">
                <h2 className="line-clamp-2 text-xl font-semibold text-foreground">{project.name}</h2>
                <p className="line-clamp-3 text-sm leading-6 text-muted-foreground">{project.description}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                {(project.stack || []).slice(0, 5).map((tech) => <Tag key={tech}>{tech}</Tag>)}
                {(project.stack || []).length > 5 && <Tag>+{project.stack.length - 5}</Tag>}
              </div>

              {project.reviewComments && (
                <div className="surface-muted p-3">
                  <p className="line-clamp-3 text-sm leading-6 text-muted-foreground">{project.reviewComments}</p>
                </div>
              )}

              <Button as={RouterLink} to={`/student/projects/${project._id}`} variant="outline" className="w-full">
                <Eye data-icon="inline-start" />
                View details
              </Button>
            </Card>
          ))}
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

StudentDashboard.propTypes = {
  getProjects: PropTypes.func.isRequired,
  auth: PropTypes.object.isRequired,
  project: PropTypes.object.isRequired,
};

const mapStateToProps = (state) => ({
  auth: state.auth,
  project: state.project,
});

export default connect(mapStateToProps, { getProjects })(StudentDashboard);
