import React, { useState } from 'react';
import { Redirect, Link as RouterLink } from 'react-router-dom';
import { connect } from 'react-redux';
import PropTypes from 'prop-types';
import { Formik, Form, Field } from 'formik';
import * as Yup from 'yup';
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { loginAdmin } from '../../redux/actions/authActions';
import { Button, Card, FieldBlock, IconTile, TextInput } from '../ui/Primitives';

const LoginSchema = Yup.object().shape({
  email: Yup.string().email('Enter a valid email').required('Email is required'),
  password: Yup.string().required('Password is required'),
});

const AdminLogin = ({ loginAdmin, isAuthenticated, user }) => {
  const [showPassword, setShowPassword] = useState(false);

  if (isAuthenticated && user) {
    return user.role === 'admin' ? <Redirect to="/admin/dashboard" /> : <Redirect to="/student/dashboard" />;
  }

  return (
    <main className="auth-shell">
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <Button as={RouterLink} to="/login" variant="ghost" className="self-start">
          <ArrowLeft data-icon="inline-start" />
          Choose another role
        </Button>

        <Card className="p-8">
          <div className="mb-8 flex flex-col items-center gap-4 text-center">
            <IconTile icon={ShieldCheck} />
            <div className="flex flex-col gap-2">
              <h1 className="text-3xl font-semibold text-foreground">Reviewer portal</h1>
              <p className="text-sm leading-6 text-muted-foreground">Sign in to inspect submissions, run terminals, chat with students, and update review status.</p>
            </div>
          </div>

          <Formik
            initialValues={{ email: '', password: '' }}
            validationSchema={LoginSchema}
            onSubmit={(values, { setSubmitting }) => {
              loginAdmin(values.email, values.password);
              setSubmitting(false);
            }}
          >
            {({ isSubmitting, errors, touched }) => (
              <Form className="flex flex-col gap-5">
                <Field name="email">
                  {({ field }) => (
                    <FieldBlock label="Email address" htmlFor="email" error={touched.email && errors.email}>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                        <TextInput {...field} id="email" type="email" autoComplete="email" autoFocus className="pl-10" invalid={Boolean(touched.email && errors.email)} placeholder="Enter your email" />
                      </div>
                    </FieldBlock>
                  )}
                </Field>

                <Field name="password">
                  {({ field }) => (
                    <FieldBlock label="Password" htmlFor="password" error={touched.password && errors.password}>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                        <TextInput {...field} id="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" className="pl-10 pr-11" invalid={Boolean(touched.password && errors.password)} placeholder="Enter your password" />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                          {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                        </button>
                      </div>
                    </FieldBlock>
                  )}
                </Field>

                <Button type="submit" disabled={isSubmitting} className="w-full">
                  {isSubmitting ? <Loader2 className="animate-spin" data-icon="inline-start" /> : null}
                  {isSubmitting ? 'Logging in...' : 'Log in'}
                </Button>
              </Form>
            )}
          </Formik>
        </Card>
      </div>
    </main>
  );
};

AdminLogin.propTypes = {
  loginAdmin: PropTypes.func.isRequired,
  isAuthenticated: PropTypes.bool,
  user: PropTypes.object,
};

const mapStateToProps = (state) => ({
  isAuthenticated: state.auth.isAuthenticated,
  user: state.auth.user,
});

export default connect(mapStateToProps, { loginAdmin })(AdminLogin);
