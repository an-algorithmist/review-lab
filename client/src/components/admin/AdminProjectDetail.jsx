import React, { useEffect, useState } from 'react';
import { connect } from 'react-redux';
import { useParams, useHistory } from 'react-router-dom';
import PropTypes from 'prop-types';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Code,
  Download,
  MessageSquare,
  Save,
  User,
  X,
} from 'lucide-react';
import moment from 'moment';
import { getProject } from '../../redux/actions/projectActions';
import { reviewProject } from '../../redux/actions/adminActions';
import EnhancedCodeEditor from '../ide/EnhancedCodeEditor';
import ChatPanel from '../chat/ChatPanel';
import { Button, Card, DetailItem, FieldBlock, LoadingState, PageHeader, PageShell, SelectInput, StatusBadge, Tag, TextArea } from '../ui/Primitives';

const AdminProjectDetail = ({
  getProject,
  reviewProject,
  project: { project, loading },
  auth,
}) => {
  const { id } = useParams();
  const history = useHistory();
  const [ideOpen, setIdeOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [reviewData, setReviewData] = useState({ status: '', reviewComments: '' });

  const goBack = () => {
    if (history.location.state?.from === 'projects') {
      history.push('/admin/projects');
      return;
    }
    history.push('/admin/dashboard');
  };

  const handleIdeToggle = (open) => {
    setIdeOpen(open);
    window.dispatchEvent(new Event(open ? 'ide-open' : 'ide-close'));
  };

  useEffect(() => {
    getProject(id);
  }, [getProject, id]);

  useEffect(() => {
    if (project) {
      setReviewData({
        status: project.status || 'submitted',
        reviewComments: project.reviewComments || '',
      });
    }
  }, [project]);

  const handleChange = (event) => {
    setReviewData({ ...reviewData, [event.target.name]: event.target.value });
  };

  const handleSubmitReview = async (event) => {
    event.preventDefault();
    if (await reviewProject(id, reviewData)) await getProject(id);
  };

  if (loading || !project) {
    return <LoadingState label="Loading project details..." />;
  }

  return (
    <PageShell wide>
      <PageHeader
        eyebrow="Review project"
        title={project.name}
        description="Inspect submission context, open the IDE or terminal, and update the review status."
        actions={(
          <Button variant="outline" onClick={goBack}>
            <ArrowLeft data-icon="inline-start" />
            Back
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
              <section>
                <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-foreground">
                  <User className="size-5 text-primary" aria-hidden="true" />
                  Student information
                </h2>
                <dl className="grid gap-4 md:grid-cols-2">
                  <DetailItem label="Name">{project.student?.username || 'Unknown'}</DetailItem>
                  <DetailItem label="Roll number">{project.student?.rollNo || 'N/A'}</DetailItem>
                </dl>
              </section>

              <section className="border-t border-border pt-6">
                <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-foreground">
                  <BookOpen className="size-5 text-primary" aria-hidden="true" />
                  Project information
                </h2>
                <div className="flex flex-col gap-5">
                  <div>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Description</p>
                    <p className="leading-7 text-foreground">{project.description}</p>
                  </div>
                  <dl className="grid gap-4 md:grid-cols-2">
                    <DetailItem label="Submission date">
                      <span className="inline-flex items-center gap-2"><Calendar className="size-4 text-primary" aria-hidden="true" />{moment(project.createdAt).format('MMMM D, YYYY')}</span>
                    </DetailItem>
                    <DetailItem label="Last updated">
                      <span className="inline-flex items-center gap-2"><Calendar className="size-4 text-primary" aria-hidden="true" />{moment(project.updatedAt).format('MMMM D, YYYY')}</span>
                    </DetailItem>
                  </dl>
                </div>
              </section>

              <section className="border-t border-border pt-6">
                <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Technology stack</h2>
                <div className="flex flex-wrap gap-2">
                  {(project.stack || []).map((tech) => <Tag key={tech}>{tech}</Tag>)}
                </div>
              </section>
            </div>
          </Card>

          <Card className="p-6">
            <form onSubmit={handleSubmitReview} className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <h2 className="text-xl font-semibold text-foreground">Update review</h2>
                <p className="text-sm text-muted-foreground">Status and comments are visible on the student project detail page.</p>
              </div>

              <FieldBlock label="Status" htmlFor="review-status">
                <SelectInput id="review-status" name="status" value={reviewData.status} onChange={handleChange}>
                  <option value="submitted">Submitted</option>
                  <option value="reviewed">Reviewed</option>
                  <option value="pending">Pending</option>
                </SelectInput>
              </FieldBlock>

              <FieldBlock label="Review comments" htmlFor="review-comments" description="Add concise feedback, required changes, or confirmation notes.">
                <TextArea id="review-comments" name="reviewComments" value={reviewData.reviewComments} onChange={handleChange} rows={5} placeholder="Write review feedback for the student." />
              </FieldBlock>

              <div className="flex justify-end border-t border-border pt-5">
                <Button type="submit" variant="success">
                  <Save data-icon="inline-start" />
                  Save review
                </Button>
              </div>
            </form>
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
            <Button as="a" href={`/api/files/download/zip/${project._id}`} variant="outline" className="w-full justify-start">
              <Download data-icon="inline-start" />
              Download ZIP
            </Button>
          </div>
        </Card>
      </div>

      {ideOpen && (
        <div className="fixed inset-0 z-[99999] bg-black">
          <EnhancedCodeEditor projectId={id} onClose={() => handleIdeToggle(false)} userRole="admin" />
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

AdminProjectDetail.propTypes = {
  getProject: PropTypes.func.isRequired,
  reviewProject: PropTypes.func.isRequired,
  project: PropTypes.object.isRequired,
  auth: PropTypes.object.isRequired,
};

const mapStateToProps = (state) => ({
  project: state.project,
  auth: state.auth,
});

export default connect(mapStateToProps, { getProject, reviewProject })(AdminProjectDetail);
