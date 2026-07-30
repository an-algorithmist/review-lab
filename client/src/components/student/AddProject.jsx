import React, { useState } from 'react';
import { connect } from 'react-redux';
import { useHistory } from 'react-router-dom';
import PropTypes from 'prop-types';
import { Formik, Form, Field } from 'formik';
import * as Yup from 'yup';
import { ArrowLeft, FileArchive, Loader2, Plus, X } from 'lucide-react';
import { addProject } from '../../redux/actions/projectActions';
import { Button, Card, FieldBlock, PageHeader, PageShell, SelectInput, Tag, TextArea, TextInput } from '../ui/Primitives';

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
  zipFile: Yup.mixed().required('Project ZIP file is required'),
});

const FileDrop = ({ id, label, description, fileName, icon: Icon, invalid, onChange, accept }) => (
  <div className="flex flex-col gap-2">
    <span className="field-label">{label} *</span>
    <input accept={accept} id={id} type="file" className="hidden" onChange={onChange} />
    <label htmlFor={id} className={`flex min-h-[10rem] cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed p-5 text-center transition-colors ${invalid ? 'border-destructive bg-destructive/10' : 'border-border bg-muted/40 hover:bg-muted'}`}>
      <Icon className={`size-10 ${fileName ? 'text-success' : 'text-muted-foreground'}`} aria-hidden="true" />
      <span className="max-w-full truncate text-sm font-semibold text-foreground">{fileName || label}</span>
      <span className="text-xs text-muted-foreground">{fileName ? 'Click to change file' : description}</span>
    </label>
  </div>
);

FileDrop.propTypes = {
  id: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  description: PropTypes.string.isRequired,
  fileName: PropTypes.string,
  icon: PropTypes.elementType.isRequired,
  invalid: PropTypes.bool,
  onChange: PropTypes.func.isRequired,
  accept: PropTypes.string.isRequired,
};

const AddProject = ({ addProject }) => {
  const history = useHistory();
  const [zipFileName, setZipFileName] = useState('');

  return (
    <PageShell>
      <PageHeader
        eyebrow="New submission"
        title="Submit project"
        description="Upload the source archive, stack, and context reviewers need to inspect and run your work."
        actions={(
          <Button variant="outline" onClick={() => history.push('/student/dashboard')}>
            <ArrowLeft data-icon="inline-start" />
            Dashboard
          </Button>
        )}
      />

      <Card className="p-6 md:p-8">
        <Formik
          initialValues={{ name: '', description: '', stack: [], zipFile: null }}
          validationSchema={ProjectSchema}
          onSubmit={(values, { setSubmitting }) => {
            const formData = new FormData();
            formData.append('name', values.name);
            formData.append('description', values.description);
            formData.append('stack', JSON.stringify(values.stack));
            formData.append('zipFile', values.zipFile);
            return addProject(formData, history).finally(() => setSubmitting(false));
          }}
        >
          {({ isSubmitting, setFieldValue, errors, touched, values }) => (
            <Form className="flex flex-col gap-6">
              <Field name="name">
                {({ field }) => (
                  <FieldBlock label="Project name" htmlFor="name" error={touched.name && errors.name}>
                    <TextInput {...field} id="name" invalid={Boolean(touched.name && errors.name)} placeholder="Enter your project name" />
                  </FieldBlock>
                )}
              </Field>

              <Field name="description">
                {({ field }) => (
                  <FieldBlock label="Project description" htmlFor="description" error={touched.description && errors.description}>
                    <TextArea {...field} id="description" rows={5} invalid={Boolean(touched.description && errors.description)} placeholder="Describe what the project does, how to run it, and any review context." />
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

              <FileDrop
                id="zip-file-button"
                label="Project ZIP file"
                description="Upload a .zip archive up to 50 MB"
                fileName={zipFileName}
                icon={FileArchive}
                accept=".zip"
                invalid={Boolean(touched.zipFile && errors.zipFile)}
                onChange={(event) => {
                  const file = event.currentTarget.files[0];
                  setFieldValue('zipFile', file);
                  setZipFileName(file?.name || '');
                }}
              />

              {touched.zipFile && errors.zipFile ? (
                <div className="text-sm text-destructive">{errors.zipFile}</div>
              ) : null}

              <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-end">
                <Button type="button" variant="outline" onClick={() => history.push('/student/dashboard')}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? <Loader2 className="animate-spin" data-icon="inline-start" /> : <Plus data-icon="inline-start" />}
                  {isSubmitting ? 'Submitting...' : 'Submit project'}
                </Button>
              </div>
            </Form>
          )}
        </Formik>
      </Card>
    </PageShell>
  );
};

AddProject.propTypes = {
  addProject: PropTypes.func.isRequired,
};

export default connect(null, { addProject })(AddProject);
