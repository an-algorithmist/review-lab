import React, { useEffect, useState } from 'react';
import { connect } from 'react-redux';
import { useParams, Link as RouterLink } from 'react-router-dom';
import PropTypes from 'prop-types';
import {
  ArrowLeft,
  Calendar,
  Code,
  Download,
  Edit,
  MessageSquare,
  Trash2,
  X,
} from 'lucide-react';
import moment from 'moment';
import { getProject, deleteProject } from '../../redux/actions/projectActions';
import EnhancedCodeEditor from '../ide/EnhancedCodeEditor';
import ChatPanel from '../chat/ChatPanel';
import { Button, Card, DetailItem, LoadingState, PageHeader, PageShell, StatusBadge, Tag } from '../ui/Primitives';

const StudentProjectDetail = ({
  getProject,
  deleteProject,
  project: { project, loading },
  auth,
  history,
}) => {
  const { id } = useParams();
  const [ideOpen, setIdeOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  const handleIdeToggle = (open) => {
    setIdeOpen(open);
    window.dispatchEvent(new Event(open ? 'ide-open' : 'ide-close'));
  };

  useEffect(() => {
    getProject(id);
  }, [getProject, id]);

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this project? This cannot be undone.')) {
      if (await deleteProject(id)) history.push('/student/dashboard');
    }
  };

  if (loading || !project) {
    return <LoadingState label="Loading project..." />;
  }

  return (
    <PageShell wide>
      <PageHeader
        eyebrow="Project details"
        title={project.name}
        description="Review submission metadata, download files, open project chat, or launch the IDE."
        actions={(
          <Button variant="outline" onClick={() => history.push('/student/dashboard')}>
            <ArrowLeft data-icon="inline-start" />
            Dashboard
          </Button>
        )}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex flex-col gap-6">
          <Card className="p-6">
            <div className="mb-6 flex flex-wrap items-center gap-3">
              <StatusBadge status={project.status}>{project.status?.toUpperCase()}</StatusBadge>
              <span className="text-sm text-muted-foreground">Submitted {moment(project.createdAt).format('MMMM D, YYYY')}</span>
            </div>

            <div className="flex flex-col gap-6">
              <section className="flex flex-col gap-2">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Description</h2>
                <p className="leading-7 text-foreground">{project.description}</p>
              </section>

              <dl className="grid gap-4 border-t border-border pt-6 md:grid-cols-2">
                <DetailItem label="Submission date">
                  <span className="inline-flex items-center gap-2"><Calendar className="size-4 text-primary" aria-hidden="true" />{moment(project.createdAt).format('MMMM D, YYYY')}</span>
                </DetailItem>
                <DetailItem label="Last updated">
                  <span className="inline-flex items-center gap-2"><Calendar className="size-4 text-primary" aria-hidden="true" />{moment(project.updatedAt).format('MMMM D, YYYY')}</span>
                </DetailItem>
              </dl>

              <section className="border-t border-border pt-6">
                <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Technology stack</h2>
                <div className="flex flex-wrap gap-2">
                  {(project.stack || []).map((tech) => <Tag key={tech}>{tech}</Tag>)}
                </div>
              </section>

              <section className="border-t border-border pt-6">
                <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Project files</h2>
                 <div className="flex flex-col gap-3 sm:flex-row">
                   <Button as="a" href={`/api/files/download/zip/${project._id}`} variant="outline">
                     <Download data-icon="inline-start" />
                     Project ZIP
                   </Button>
                 </div>
              </section>

              {project.status === 'reviewed' && (
                <section className="surface-muted p-5">
                  <h2 className="mb-2 text-lg font-semibold text-foreground">Review comments</h2>
                  <p className="leading-7 text-foreground">{project.reviewComments || 'No review comments provided.'}</p>
                  <dl className="mt-4 grid gap-3 text-sm md:grid-cols-2">
                    <DetailItem label="Reviewed by">{project.reviewedBy ? project.reviewedBy.username : 'Administrator'}</DetailItem>
                    <DetailItem label="Review date">{project.reviewedAt ? moment(project.reviewedAt).format('MMMM D, YYYY') : 'N/A'}</DetailItem>
                  </dl>
                </section>
              )}
            </div>
          </Card>
        </div>

        <Card className="h-fit p-5 lg:sticky lg:top-24">
          <div className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-foreground">Actions</h2>
            <Button onClick={() => setChatOpen(true)} variant="success" className="w-full justify-start">
              <MessageSquare data-icon="inline-start" />
              Open chat
            </Button>
            <Button onClick={() => handleIdeToggle(true)} className="w-full justify-start">
              <Code data-icon="inline-start" />
              Open in IDE
            </Button>
            <Button as={RouterLink} to={`/student/projects/${project._id}/edit`} variant="outline" className="w-full justify-start">
              <Edit data-icon="inline-start" />
              Edit project
            </Button>
            <Button onClick={handleDelete} variant="danger" className="w-full justify-start">
              <Trash2 data-icon="inline-start" />
              Delete project
            </Button>
          </div>
        </Card>
      </div>

      {ideOpen && (
        <div className="fixed inset-0 z-[99999] bg-black">
          <EnhancedCodeEditor projectId={id} onClose={() => handleIdeToggle(false)} userRole="student" />
        </div>
      )}

      {chatOpen && auth.user && (
        <div className="modal-backdrop z-50">
          <div className="surface relative h-[80vh] w-full max-w-4xl overflow-hidden p-0">
            <Button variant="ghost" size="icon" onClick={() => setChatOpen(false)} className="absolute right-3 top-3 z-10 bg-card" aria-label="Close chat">
              <X aria-hidden="true" />
            </Button>
            <ChatPanel projectId={id} />
          </div>
        </div>
      )}
    </PageShell>
  );
};

StudentProjectDetail.propTypes = {
  getProject: PropTypes.func.isRequired,
  deleteProject: PropTypes.func.isRequired,
  project: PropTypes.object.isRequired,
  auth: PropTypes.object.isRequired,
  history: PropTypes.object.isRequired,
};

const mapStateToProps = (state) => ({
  project: state.project,
  auth: state.auth,
});

export default connect(mapStateToProps, { getProject, deleteProject })(StudentProjectDetail);
