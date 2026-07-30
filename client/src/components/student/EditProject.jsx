import React, { useEffect } from 'react';
import { connect } from 'react-redux';
import { useParams, useHistory } from 'react-router-dom';
import PropTypes from 'prop-types';
import { Formik, Form, Field } from 'formik';
import * as Yup from 'yup';
import { ArrowLeft, Loader2, Save, X } from 'lucide-react';
import { getProject, updateProject } from '../../redux/actions/projectActions';
import { Button, Card, FieldBlock, LoadingState, PageHeader, PageShell, SelectInput, Tag, TextArea, TextInput } from '../ui/Primitives';

const techStacks = ['JavaScript', 'Python', 'Java', 'C++', 'C#', 'PHP', 'Ruby', 'Go', 'React', 'Angular', 'Vue.js', 'Node.js', 'Django', 'Flask', 'Spring Boot', 'Laravel', 'Express.js', 'TensorFlow', 'PyTorch', 'Keras', 'MongoDB', 'MySQL', 'PostgreSQL', 'SQLite', 'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'Other'];

const ProjectSchema = Yup.object().shape({
  name: Yup.string()
    .required('Project name is required')
    .min(3, 'Project name should be at least 3 characters')
    .max(100, 'Project name should not exceed 100 characters'),
  description: Yup.string()
    .required('Project description is required')
    .min(10, 'Description should be at least 10 characters')
    .max(1000, 'Description should not exceed 1000 characters'),
  stack: Yup.array().min(1, 'Please select at least one technology').required('Technology stack is required'),
});

const EditProject = ({ getProject, updateProject, project: { project, loading } }) => {
  const { id } = useParams();
  const history = useHistory();

  useEffect(() => {
    getProject(id);
  }, [getProject, id]);

  if (loading || !project) {
    return <LoadingState label="Loading project..." />;
  }

  return (
    <PageShell>
      <PageHeader
        eyebrow="Edit submission"
        title="Edit project"
        description="Update the metadata reviewers use to understand your submission. Uploaded files remain unchanged."
        actions={(
          <Button variant="outline" onClick={() => history.goBack()}>
            <ArrowLeft data-icon="inline-start" />
            Back
          </Button>
        )}
      />

      <Card className="p-6 md:p-8">
        <Formik
          initialValues={{ name: project.name || '', description: project.description || '', stack: project.stack || [] }}
          validationSchema={ProjectSchema}
          onSubmit={(values, { setSubmitting }) => {
            updateProject(id, values, history);
            setSubmitting(false);
          }}
        >
          {({ isSubmitting, setFieldValue, errors, touched, values }) => (
            <Form className="flex flex-col gap-6">
              <Field name="name">
                {({ field }) => (
                  <FieldBlock label="Project name" htmlFor="name" error={touched.name && errors.name}>
                    <TextInput {...field} id="name" invalid={Boolean(touched.name && errors.name)} placeholder="Enter project name" />
                  </FieldBlock>
                )}
              </Field>

              <Field name="description">
                {({ field }) => (
                  <FieldBlock label="Project description" htmlFor="description" error={touched.description && errors.description}>
                    <TextArea {...field} id="description" rows={5} invalid={Boolean(touched.description && errors.description)} placeholder="Describe your project" />
                  </FieldBlock>
                )}
              </Field>

              <FieldBlock label="Technology stack" htmlFor="stack" error={touched.stack && errors.stack} description="Hold Ctrl/Cmd to select multiple technologies.">
                <SelectInput
                  id="stack"
                  multiple
                  value={values.stack}
                  onChange={(event) => setFieldValue('stack', Array.from(event.target.selectedOptions, option => option.value))}
                  invalid={Boolean(touched.stack && errors.stack)}
                  size={8}
                >
                  {techStacks.map((tech) => <option key={tech} value={tech}>{tech}</option>)}
                </SelectInput>
                {values.stack.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {values.stack.map((tech) => (
                      <Tag key={tech}>
                        <span className="inline-flex items-center gap-2">
                          {tech}
                          <button type="button" onClick={() => setFieldValue('stack', values.stack.filter(item => item !== tech))} className="rounded-sm text-muted-foreground transition-colors hover:text-destructive" aria-label={`Remove ${tech}`}>
                            <X className="size-3" aria-hidden="true" />
                          </button>
                        </span>
                      </Tag>
                    ))}
                  </div>
                )}
              </FieldBlock>

              <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-end">
                <Button type="button" variant="outline" onClick={() => history.goBack()}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? <Loader2 className="animate-spin" data-icon="inline-start" /> : <Save data-icon="inline-start" />}
                  {isSubmitting ? 'Updating...' : 'Update project'}
                </Button>
              </div>
            </Form>
          )}
        </Formik>
      </Card>
    </PageShell>
  );
};

EditProject.propTypes = {
  getProject: PropTypes.func.isRequired,
  updateProject: PropTypes.func.isRequired,
  project: PropTypes.object.isRequired,
};

const mapStateToProps = (state) => ({
  project: state.project,
});

export default connect(mapStateToProps, { getProject, updateProject })(EditProject);
