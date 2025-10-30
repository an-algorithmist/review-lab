import React, { useEffect } from 'react';
import { connect } from 'react-redux';
import { useParams, useHistory } from 'react-router-dom';
import PropTypes from 'prop-types';
import { Formik, Form, Field } from 'formik';
import * as Yup from 'yup';
import { X, ArrowLeft, Loader2, AlertCircle, Save } from 'lucide-react';
import { getProject, updateProject } from '../../redux/actions/projectActions';

// Technology stacks
const techStacks = [
  'JavaScript', 'Python', 'Java', 'C++', 'C#', 'PHP', 'Ruby', 'Go',
  'React', 'Angular', 'Vue.js', 'Node.js', 'Django', 'Flask',
  'Spring Boot', 'Laravel', 'Express.js', 'TensorFlow', 'PyTorch',
  'Keras', 'MongoDB', 'MySQL', 'PostgreSQL', 'SQLite',
  'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'Other'
];

// Validation schema
const ProjectSchema = Yup.object().shape({
  name: Yup.string()
    .required('Project name is required')
    .min(3, 'Project name should be at least 3 characters')
    .max(100, 'Project name should not exceed 100 characters'),
  description: Yup.string()
    .required('Project description is required')
    .min(10, 'Description should be at least 10 characters')
    .max(1000, 'Description should not exceed 1000 characters'),
  stack: Yup.array()
    .min(1, 'Please select at least one technology')
    .required('Technology stack is required')
});

const EditProject = ({ getProject, updateProject, project: { project, loading } }) => {
  const { id } = useParams();
  const history = useHistory();

  useEffect(() => {
    getProject(id);
  }, [getProject, id]);

  if (loading || !project) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#000000' }}>
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 animate-spin" style={{ color: '#667eea' }} />
          <p className="font-medium" style={{ color: '#f5f5f7' }}>Loading project...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-8 px-4" style={{ background: '#000000' }}>
      {/* Background Orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full opacity-20" 
             style={{ background: 'radial-gradient(circle, #667eea 0%, transparent 70%)' }} />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full opacity-20" 
             style={{ background: 'radial-gradient(circle, #764ba2 0%, transparent 70%)' }} />
      </div>

      <div className="max-w-4xl mx-auto relative z-10">
        {/* Back Button */}
        <button
          onClick={() => history.goBack()}
          className="inline-flex items-center gap-2 mb-6 transition-all px-4 py-2 rounded-full"
          style={{
            background: 'rgba(255, 255, 255, 0.1)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            color: '#f5f5f7'
          }}
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2" style={{ 
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            letterSpacing: '-0.02em'
          }}>
            Edit Project
          </h1>
          <p style={{ color: '#a1a1a6' }}>Update your project details</p>
        </div>

        {/* Form */}
        <div className="rounded-3xl p-8" style={{
          background: 'rgba(255, 255, 255, 0.05)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
        }}>
          <Formik
            initialValues={{
              name: project.name || '',
              description: project.description || '',
              stack: project.stack || []
            }}
            validationSchema={ProjectSchema}
            onSubmit={(values, { setSubmitting }) => {
              updateProject(id, values, history);
              setSubmitting(false);
            }}
          >
            {({ isSubmitting, setFieldValue, errors, touched, values }) => (
              <Form className="space-y-6">
                {/* Project Name */}
                <div className="space-y-2">
                  <label htmlFor="name" className="block text-sm font-semibold" style={{ color: '#f5f5f7' }}>
                    Project Name *
                  </label>
                  <Field
                    id="name"
                    name="name"
                    type="text"
                    className="w-full px-4 py-3 rounded-xl transition-all duration-200 focus:outline-none"
                    placeholder="Enter project name"
                    style={{
                      background: touched.name && errors.name
                        ? 'rgba(239, 68, 68, 0.3)'
                        : values.name
                        ? 'rgba(34, 197, 94, 0.3)'
                        : 'rgba(255, 255, 255, 0.1)',
                      backdropFilter: 'blur(10px)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      color: '#f5f5f7'
                    }}
                  />
                  {touched.name && errors.name && (
                    <div className="flex items-center gap-2 text-sm animate-in slide-in-from-top-1" style={{ color: '#ef4444' }}>
                      <AlertCircle className="w-4 h-4" />
                      <span>{errors.name}</span>
                    </div>
                  )}
                </div>

                {/* Project Description */}
                <div className="space-y-2">
                  <label htmlFor="description" className="block text-sm font-semibold" style={{ color: '#f5f5f7' }}>
                    Project Description *
                  </label>
                  <Field
                    as="textarea"
                    id="description"
                    name="description"
                    rows={5}
                    className="w-full px-4 py-3 rounded-xl transition-all duration-200 focus:outline-none resize-none"
                    placeholder="Describe your project..."
                    style={{
                      background: touched.description && errors.description
                        ? 'rgba(239, 68, 68, 0.3)'
                        : values.description
                        ? 'rgba(34, 197, 94, 0.3)'
                        : 'rgba(255, 255, 255, 0.1)',
                      backdropFilter: 'blur(10px)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      color: '#f5f5f7'
                    }}
                  />
                  {touched.description && errors.description && (
                    <div className="flex items-center gap-2 text-sm animate-in slide-in-from-top-1" style={{ color: '#ef4444' }}>
                      <AlertCircle className="w-4 h-4" />
                      <span>{errors.description}</span>
                    </div>
                  )}
                </div>

                {/* Technology Stack */}
                <div className="space-y-2">
                  <label htmlFor="stack" className="block text-sm font-semibold" style={{ color: '#f5f5f7' }}>
                    Technology Stack *
                  </label>
                  <div className="relative">
                    <select
                      multiple
                      value={values.stack}
                      onChange={(e) => {
                        const selectedOptions = Array.from(e.target.selectedOptions, option => option.value);
                        setFieldValue('stack', selectedOptions);
                      }}
                      className="w-full px-4 py-3 rounded-xl transition-all duration-200 focus:outline-none"
                      size={6}
                      style={{
                        background: touched.stack && errors.stack
                          ? 'rgba(239, 68, 68, 0.3)'
                          : values.stack.length > 0
                          ? 'rgba(34, 197, 94, 0.3)'
                          : 'rgba(255, 255, 255, 0.1)',
                        backdropFilter: 'blur(10px)',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        color: '#f5f5f7'
                      }}
                    >
                      {techStacks.map((tech) => (
                        <option key={tech} value={tech} className="py-1" style={{ background: '#000' }}>
                          {tech}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  {/* Selected Technologies */}
                  {values.stack.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {values.stack.map((tech) => (
                        <span
                          key={tech}
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium"
                          style={{
                            background: 'rgba(102, 126, 234, 0.2)',
                            color: '#f5f5f7',
                            border: '1px solid rgba(102, 126, 234, 0.3)'
                          }}
                        >
                          {tech}
                          <button
                            type="button"
                            onClick={() => {
                              setFieldValue('stack', values.stack.filter(t => t !== tech));
                            }}
                            className="transition-colors"
                            style={{ color: '#a1a1a6' }}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  
                  {touched.stack && errors.stack && (
                    <div className="flex items-center gap-2 text-sm animate-in slide-in-from-top-1" style={{ color: '#ef4444' }}>
                      <AlertCircle className="w-4 h-4" />
                      <span>{errors.stack}</span>
                    </div>
                  )}
                  <p className="text-xs mt-2" style={{ color: '#a1a1a6' }}>Hold Ctrl/Cmd to select multiple technologies</p>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-between pt-6" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
                  <button
                    type="button"
                    onClick={() => history.goBack()}
                    className="px-6 py-3 rounded-full font-semibold transition-all"
                    style={{
                      background: 'rgba(255, 255, 255, 0.1)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      color: '#f5f5f7'
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center gap-2 px-8 py-3 rounded-full font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                    style={{
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      color: '#f5f5f7'
                    }}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Updating...
                      </>
                    ) : (
                      <>
                        <Save className="w-5 h-5" />
                        Update Project
                      </>
                    )}
                  </button>
                </div>
              </Form>
            )}
          </Formik>
        </div>
      </div>
    </div>
  );
};

EditProject.propTypes = {
  getProject: PropTypes.func.isRequired,
  updateProject: PropTypes.func.isRequired,
  project: PropTypes.object.isRequired
};

const mapStateToProps = (state) => ({
  project: state.project
});

export default connect(
  mapStateToProps,
  { getProject, updateProject }
)(EditProject);