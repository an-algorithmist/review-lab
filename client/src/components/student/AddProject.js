import React, { useState } from 'react';
import { connect } from 'react-redux';
import { useHistory } from 'react-router-dom';
import PropTypes from 'prop-types';
import { Formik, Form, Field } from 'formik';
import * as Yup from 'yup';
import { Upload, FileArchive, FileText, X, Plus, ArrowLeft, Loader2, AlertCircle } from 'lucide-react';
import { addProject } from '../../redux/actions/projectActions';

// Technology stacks
const techStacks = [
  'JavaScript',
  'Python',
  'Java',
  'C++',
  'C#',
  'PHP',
  'Ruby',
  'Go',
  'React',
  'Angular',
  'Vue.js',
  'Node.js',
  'Django',
  'Flask',
  'Spring Boot',
  'Laravel',
  'Express.js',
  'TensorFlow',
  'PyTorch',
  'Keras',
  'MongoDB',
  'MySQL',
  'PostgreSQL',
  'SQLite',
  'Docker',
  'Kubernetes',
  'AWS',
  'Azure',
  'GCP',
  'Other'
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
    .required('Technology stack is required'),
  zipFile: Yup.mixed()
    .required('Project ZIP file is required'),
  latexFile: Yup.mixed()
    .required('LaTeX file is required')
});

const AddProject = ({ addProject }) => {
  const history = useHistory();
  const [zipFileName, setZipFileName] = useState('');
  const [latexFileName, setLatexFileName] = useState('');

  return (
    <div className="min-h-screen bg-black py-8 px-4" style={{ position: 'relative' }}>
      {/* Gradient Orbs */}
      <div className="absolute top-20 left-10 w-96 h-96 bg-gradient-to-br from-[#667eea] to-[#764ba2] rounded-full blur-[120px] opacity-20"></div>
      <div className="absolute bottom-20 right-10 w-96 h-96 bg-gradient-to-br from-[#764ba2] to-[#667eea] rounded-full blur-[120px] opacity-20"></div>
      
      <div className="max-w-4xl mx-auto" style={{ position: 'relative', zIndex: 1 }}>
        {/* Back Button */}
        <button
          onClick={() => history.push('/student/dashboard')}
          className="flex items-center gap-2 px-6 py-3 rounded-full mb-6 font-semibold transition-all"
          style={{
            background: 'rgba(255, 255, 255, 0.1)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            color: '#f5f5f7'
          }}
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Dashboard
        </button>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-[#667eea] to-[#764ba2] bg-clip-text text-transparent mb-2" style={{ letterSpacing: '-0.02em' }}>Add New Project</h1>
          <p className="text-[#a1a1a6]" style={{ letterSpacing: '-0.02em' }}>Submit your project with all required details</p>
        </div>

        {/* Form */}
        <div 
          className="rounded-3xl p-8"
          style={{
            background: 'rgba(255, 255, 255, 0.05)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
          }}
        >
          <Formik
            initialValues={{
              name: '',
              description: '',
              stack: [],
              zipFile: null,
              latexFile: null
            }}
            validationSchema={ProjectSchema}
            onSubmit={(values, { setSubmitting }) => {
              const formData = new FormData();
              formData.append('name', values.name);
              formData.append('description', values.description);
              formData.append('stack', JSON.stringify(values.stack));
              formData.append('zipFile', values.zipFile);
              formData.append('latexFile', values.latexFile);

              addProject(formData, history);
              setSubmitting(false);
            }}
          >
            {({ isSubmitting, setFieldValue, errors, touched, values }) => (
              <Form className="space-y-6">
                {/* Project Name */}
                <div className="space-y-2">
                  <label htmlFor="name" className="block text-sm font-semibold text-[#f5f5f7]">
                    Project Name *
                  </label>
                  <Field
                    id="name"
                    name="name"
                    type="text"
                    className="w-full px-4 py-3 rounded-xl transition-all duration-200 focus:outline-none text-[#f5f5f7]"
                    style={{
                      background: touched.name && errors.name
                        ? 'rgba(239, 68, 68, 0.1)'
                        : values.name
                        ? 'rgba(34, 197, 94, 0.1)'
                        : 'rgba(255, 255, 255, 0.05)',
                      backdropFilter: 'blur(10px)',
                      WebkitBackdropFilter: 'blur(10px)',
                      border: touched.name && errors.name
                        ? '1px solid rgba(239, 68, 68, 0.3)'
                        : values.name
                        ? '1px solid rgba(34, 197, 94, 0.3)'
                        : '1px solid rgba(255, 255, 255, 0.1)'
                    }}
                    placeholder="Enter your project name"
                  />
                  {touched.name && errors.name && (
                    <div className="flex items-center gap-2 text-red-400 text-sm animate-in slide-in-from-top-1">
                      <AlertCircle className="w-4 h-4" />
                      <span>{errors.name}</span>
                    </div>
                  )}
                </div>

                {/* Project Description */}
                <div className="space-y-2">
                  <label htmlFor="description" className="block text-sm font-semibold text-[#f5f5f7]">
                    Project Description *
                  </label>
                  <Field
                    as="textarea"
                    id="description"
                    name="description"
                    rows={5}
                    className="w-full px-4 py-3 rounded-xl transition-all duration-200 focus:outline-none resize-none text-[#f5f5f7]"
                    style={{
                      background: touched.description && errors.description
                        ? 'rgba(239, 68, 68, 0.1)'
                        : values.description
                        ? 'rgba(34, 197, 94, 0.1)'
                        : 'rgba(255, 255, 255, 0.05)',
                      backdropFilter: 'blur(10px)',
                      WebkitBackdropFilter: 'blur(10px)',
                      border: touched.description && errors.description
                        ? '1px solid rgba(239, 68, 68, 0.3)'
                        : values.description
                        ? '1px solid rgba(34, 197, 94, 0.3)'
                        : '1px solid rgba(255, 255, 255, 0.1)'
                    }}
                    placeholder="Describe your project in detail..."
                  />
                  {touched.description && errors.description && (
                    <div className="flex items-center gap-2 text-red-400 text-sm animate-in slide-in-from-top-1">
                      <AlertCircle className="w-4 h-4" />
                      <span>{errors.description}</span>
                    </div>
                  )}
                </div>

                {/* Technology Stack */}
                <div className="space-y-2">
                  <label htmlFor="stack" className="block text-sm font-semibold text-[#f5f5f7]">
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
                      className="w-full px-4 py-3 rounded-xl transition-all duration-200 focus:outline-none text-[#f5f5f7]"
                      style={{
                        background: touched.stack && errors.stack
                          ? 'rgba(239, 68, 68, 0.1)'
                          : values.stack.length > 0
                          ? 'rgba(34, 197, 94, 0.1)'
                          : 'rgba(255, 255, 255, 0.05)',
                        backdropFilter: 'blur(10px)',
                        WebkitBackdropFilter: 'blur(10px)',
                        border: touched.stack && errors.stack
                          ? '1px solid rgba(239, 68, 68, 0.3)'
                          : values.stack.length > 0
                          ? '1px solid rgba(34, 197, 94, 0.3)'
                          : '1px solid rgba(255, 255, 255, 0.1)'
                      }}
                      size={6}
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
                            color: '#667eea',
                            border: '1px solid rgba(102, 126, 234, 0.3)'
                          }}
                        >
                          {tech}
                          <button
                            type="button"
                            onClick={() => {
                              setFieldValue('stack', values.stack.filter(t => t !== tech));
                            }}
                            className="hover:text-red-400 transition-colors"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  
                  {touched.stack && errors.stack && (
                    <div className="flex items-center gap-2 text-red-400 text-sm animate-in slide-in-from-top-1">
                      <AlertCircle className="w-4 h-4" />
                      <span>{errors.stack}</span>
                    </div>
                  )}
                  <p className="text-xs text-[#a1a1a6] mt-2">Hold Ctrl/Cmd to select multiple technologies</p>
                </div>

                {/* File Uploads */}
                <div className="grid md:grid-cols-2 gap-6">
                  {/* ZIP File */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-[#f5f5f7]">
                      Project ZIP File *
                    </label>
                    <input
                      accept=".zip"
                      id="zip-file-button"
                      type="file"
                      className="hidden"
                      onChange={(event) => {
                        const file = event.currentTarget.files[0];
                        setFieldValue('zipFile', file);
                        setZipFileName(file?.name || '');
                      }}
                    />
                    <label
                      htmlFor="zip-file-button"
                      className="flex flex-col items-center justify-center w-full h-40 rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-300"
                      style={{
                        background: touched.zipFile && errors.zipFile
                          ? 'rgba(239, 68, 68, 0.1)'
                          : zipFileName
                          ? 'rgba(34, 197, 94, 0.1)'
                          : 'rgba(255, 255, 255, 0.05)',
                        borderColor: touched.zipFile && errors.zipFile
                          ? 'rgba(239, 68, 68, 0.3)'
                          : zipFileName
                          ? 'rgba(34, 197, 94, 0.3)'
                          : 'rgba(255, 255, 255, 0.1)'
                      }}
                    >
                      {zipFileName ? (
                        <>
                          <FileArchive className="w-12 h-12 text-green-400 mb-2" />
                          <span className="text-sm font-medium text-[#f5f5f7]">{zipFileName}</span>
                          <span className="text-xs text-[#a1a1a6] mt-1">Click to change file</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-12 h-12 text-[#a1a1a6] mb-2" />
                          <span className="text-sm font-medium text-[#f5f5f7]">Upload ZIP file</span>
                          <span className="text-xs text-[#a1a1a6] mt-1">Click to browse</span>
                        </>
                      )}
                    </label>
                    {touched.zipFile && errors.zipFile && (
                      <div className="flex items-center gap-2 text-red-400 text-sm animate-in slide-in-from-top-1">
                        <AlertCircle className="w-4 h-4" />
                        <span>{errors.zipFile}</span>
                      </div>
                    )}
                  </div>

                  {/* LaTeX File */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-[#f5f5f7]">
                      LaTeX File *
                    </label>
                    <input
                      accept=".tex,.latex"
                      id="latex-file-button"
                      type="file"
                      className="hidden"
                      onChange={(event) => {
                        const file = event.currentTarget.files[0];
                        setFieldValue('latexFile', file);
                        setLatexFileName(file?.name || '');
                      }}
                    />
                    <label
                      htmlFor="latex-file-button"
                      className="flex flex-col items-center justify-center w-full h-40 rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-300"
                      style={{
                        background: touched.latexFile && errors.latexFile
                          ? 'rgba(239, 68, 68, 0.1)'
                          : latexFileName
                          ? 'rgba(34, 197, 94, 0.1)'
                          : 'rgba(255, 255, 255, 0.05)',
                        borderColor: touched.latexFile && errors.latexFile
                          ? 'rgba(239, 68, 68, 0.3)'
                          : latexFileName
                          ? 'rgba(34, 197, 94, 0.3)'
                          : 'rgba(255, 255, 255, 0.1)'
                      }}
                    >
                      {latexFileName ? (
                        <>
                          <FileText className="w-12 h-12 text-green-400 mb-2" />
                          <span className="text-sm font-medium text-[#f5f5f7]">{latexFileName}</span>
                          <span className="text-xs text-[#a1a1a6] mt-1">Click to change file</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-12 h-12 text-[#a1a1a6] mb-2" />
                          <span className="text-sm font-medium text-[#f5f5f7]">Upload LaTeX file</span>
                          <span className="text-xs text-[#a1a1a6] mt-1">.tex or .latex</span>
                        </>
                      )}
                    </label>
                    {touched.latexFile && errors.latexFile && (
                      <div className="flex items-center gap-2 text-red-400 text-sm animate-in slide-in-from-top-1">
                        <AlertCircle className="w-4 h-4" />
                        <span>{errors.latexFile}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-between pt-6" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
                  <button
                    type="button"
                    onClick={() => history.push('/student/dashboard')}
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
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Plus className="w-5 h-5" />
                        Submit Project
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

AddProject.propTypes = {
  addProject: PropTypes.func.isRequired
};

export default connect(null, { addProject })(AddProject);
