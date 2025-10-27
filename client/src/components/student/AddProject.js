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
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-purple-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Back Button */}
        <button
          onClick={() => history.push('/student/dashboard')}
          className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </button>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Add New Project</h1>
          <p className="text-gray-600">Submit your project with all required details</p>
        </div>

        {/* Form */}
        <div className="bg-white rounded-3xl shadow-2xl p-8 border border-gray-100">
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
                  <label htmlFor="name" className="block text-sm font-semibold text-gray-700">
                    Project Name *
                  </label>
                  <Field
                    id="name"
                    name="name"
                    type="text"
                    className={`w-full px-4 py-3 rounded-xl border-2 transition-all duration-200 focus:outline-none ${
                      touched.name && errors.name
                        ? 'border-red-300 focus:border-red-500 bg-red-50'
                        : values.name
                        ? 'border-green-300 focus:border-green-500 bg-green-50'
                        : 'border-gray-200 focus:border-blue-500 hover:border-gray-300'
                    }`}
                    placeholder="Enter your project name"
                  />
                  {touched.name && errors.name && (
                    <div className="flex items-center gap-2 text-red-600 text-sm animate-in slide-in-from-top-1">
                      <AlertCircle className="w-4 h-4" />
                      <span>{errors.name}</span>
                    </div>
                  )}
                </div>

                {/* Project Description */}
                <div className="space-y-2">
                  <label htmlFor="description" className="block text-sm font-semibold text-gray-700">
                    Project Description *
                  </label>
                  <Field
                    as="textarea"
                    id="description"
                    name="description"
                    rows={5}
                    className={`w-full px-4 py-3 rounded-xl border-2 transition-all duration-200 focus:outline-none resize-none ${
                      touched.description && errors.description
                        ? 'border-red-300 focus:border-red-500 bg-red-50'
                        : values.description
                        ? 'border-green-300 focus:border-green-500 bg-green-50'
                        : 'border-gray-200 focus:border-blue-500 hover:border-gray-300'
                    }`}
                    placeholder="Describe your project in detail..."
                  />
                  {touched.description && errors.description && (
                    <div className="flex items-center gap-2 text-red-600 text-sm animate-in slide-in-from-top-1">
                      <AlertCircle className="w-4 h-4" />
                      <span>{errors.description}</span>
                    </div>
                  )}
                </div>

                {/* Technology Stack */}
                <div className="space-y-2">
                  <label htmlFor="stack" className="block text-sm font-semibold text-gray-700">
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
                      className={`w-full px-4 py-3 rounded-xl border-2 transition-all duration-200 focus:outline-none ${
                        touched.stack && errors.stack
                          ? 'border-red-300 focus:border-red-500 bg-red-50'
                          : values.stack.length > 0
                          ? 'border-green-300 focus:border-green-500 bg-green-50'
                          : 'border-gray-200 focus:border-blue-500 hover:border-gray-300'
                      }`}
                      size={6}
                    >
                      {techStacks.map((tech) => (
                        <option key={tech} value={tech} className="py-1">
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
                          className="inline-flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-blue-50 to-purple-50 text-blue-700 rounded-lg text-sm font-medium border border-blue-200"
                        >
                          {tech}
                          <button
                            type="button"
                            onClick={() => {
                              setFieldValue('stack', values.stack.filter(t => t !== tech));
                            }}
                            className="hover:text-red-600 transition-colors"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  
                  {touched.stack && errors.stack && (
                    <div className="flex items-center gap-2 text-red-600 text-sm animate-in slide-in-from-top-1">
                      <AlertCircle className="w-4 h-4" />
                      <span>{errors.stack}</span>
                    </div>
                  )}
                  <p className="text-xs text-gray-500 mt-2">Hold Ctrl/Cmd to select multiple technologies</p>
                </div>

                {/* File Uploads */}
                <div className="grid md:grid-cols-2 gap-6">
                  {/* ZIP File */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700">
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
                      className={`flex flex-col items-center justify-center w-full h-40 rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-300 hover:border-blue-500 hover:bg-blue-50 ${
                        touched.zipFile && errors.zipFile
                          ? 'border-red-300 bg-red-50'
                          : zipFileName
                          ? 'border-green-300 bg-green-50'
                          : 'border-gray-300 bg-gray-50'
                      }`}
                    >
                      {zipFileName ? (
                        <>
                          <FileArchive className="w-12 h-12 text-green-600 mb-2" />
                          <span className="text-sm font-medium text-gray-900">{zipFileName}</span>
                          <span className="text-xs text-gray-500 mt-1">Click to change file</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-12 h-12 text-gray-400 mb-2" />
                          <span className="text-sm font-medium text-gray-700">Upload ZIP file</span>
                          <span className="text-xs text-gray-500 mt-1">Click to browse</span>
                        </>
                      )}
                    </label>
                    {touched.zipFile && errors.zipFile && (
                      <div className="flex items-center gap-2 text-red-600 text-sm animate-in slide-in-from-top-1">
                        <AlertCircle className="w-4 h-4" />
                        <span>{errors.zipFile}</span>
                      </div>
                    )}
                  </div>

                  {/* LaTeX File */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700">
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
                      className={`flex flex-col items-center justify-center w-full h-40 rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-300 hover:border-purple-500 hover:bg-purple-50 ${
                        touched.latexFile && errors.latexFile
                          ? 'border-red-300 bg-red-50'
                          : latexFileName
                          ? 'border-green-300 bg-green-50'
                          : 'border-gray-300 bg-gray-50'
                      }`}
                    >
                      {latexFileName ? (
                        <>
                          <FileText className="w-12 h-12 text-green-600 mb-2" />
                          <span className="text-sm font-medium text-gray-900">{latexFileName}</span>
                          <span className="text-xs text-gray-500 mt-1">Click to change file</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-12 h-12 text-gray-400 mb-2" />
                          <span className="text-sm font-medium text-gray-700">Upload LaTeX file</span>
                          <span className="text-xs text-gray-500 mt-1">.tex or .latex</span>
                        </>
                      )}
                    </label>
                    {touched.latexFile && errors.latexFile && (
                      <div className="flex items-center gap-2 text-red-600 text-sm animate-in slide-in-from-top-1">
                        <AlertCircle className="w-4 h-4" />
                        <span>{errors.latexFile}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-between pt-6 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => history.push('/student/dashboard')}
                    className="px-6 py-3 rounded-xl border-2 border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center gap-2 px-8 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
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
