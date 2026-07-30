import React from 'react';
import { Link, Redirect } from 'react-router-dom';
import { connect } from 'react-redux';
import PropTypes from 'prop-types';
import {
  ArrowRight,
  Bot,
  CheckCircle,
  Code2,
  Lock,
  MessageSquare,
  Terminal,
  Upload,
} from 'lucide-react';
import { Button, Card, IconTile, Tag } from '../ui/Primitives';

import ReactLogo from '../../assets/images/React.svg';
import NodeLogo from '../../assets/images/Node.js.svg';
import ExpressLogo from '../../assets/images/Express.svg';
import MongoDBLogo from '../../assets/images/MongoDB.svg';
import SocketLogo from '../../assets/images/Socket.io.svg';
import ReduxLogo from '../../assets/images/Redux.svg';
import TailwindLogo from '../../assets/images/Tailwind CSS.svg';
import GitLogo from '../../assets/images/Git.svg';

const features = [
  {
    icon: Upload,
    title: 'Structured submissions',
    description: 'Students submit source archives, stack details, and the context a reviewer needs in one controlled flow.',
  },
  {
    icon: Code2,
    title: 'Browser IDE review',
    description: 'Reviewers open project files, inspect implementation details, and make focused review decisions without leaving the platform.',
  },
  {
    icon: Terminal,
    title: 'Isolated VM execution',
    description: 'Project commands run in dedicated virtual machines, keeping review work repeatable and contained.',
  },
  {
    icon: MessageSquare,
    title: 'Project chat',
    description: 'Students and reviewers keep feedback tied to the project instead of scattered across external channels.',
  },
  {
    icon: Bot,
    title: 'AI assistance',
    description: 'The integrated assistant can explain code, help debug, and summarize context while a project is open.',
  },
  {
    icon: Lock,
    title: 'Role separation',
    description: 'Student and reviewer workspaces stay distinct, with routing and controls tailored to each role.',
  },
];

const workflow = [
  ['01', 'Submit', 'Upload project files, documentation, description, and stack metadata.'],
  ['02', 'Inspect', 'Reviewers open the submission in the IDE and run it in an isolated VM.'],
  ['03', 'Discuss', 'Both sides clarify decisions through project-scoped chat.'],
  ['04', 'Close loop', 'Review status and feedback are saved back to the project record.'],
];

const tech = [
  ['React', ReactLogo],
  ['Node.js', NodeLogo],
  ['Express', ExpressLogo],
  ['MongoDB', MongoDBLogo],
  ['Socket.io', SocketLogo],
  ['Redux', ReduxLogo],
  ['Tailwind CSS', TailwindLogo],
  ['Git', GitLogo],
];

const Landing = ({ isAuthenticated, user }) => {
  if (isAuthenticated && user) {
    return <Redirect to={user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard'} />;
  }

  return (
    <div className="landing-page">
      <section className="px-4 pb-14 pt-16 md:pt-24">
        <div className="mx-auto grid min-h-[calc(100vh-144px)] w-full max-w-7xl items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-2">
                <Tag>Code review education</Tag>
                <Tag>IDE + terminal + chat</Tag>
              </div>
              <h1 className="max-w-4xl text-5xl font-semibold leading-[1.02] text-foreground md:text-7xl">
                Review Lab
              </h1>
              <p className="max-w-2xl text-lg leading-8 text-muted-foreground md:text-xl">
                A focused project review workspace for students and reviewers: submit work, run it safely, inspect code, discuss feedback, and close the loop from one place.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button as={Link} to="/student/login" size="lg">
                Student portal
                <ArrowRight data-icon="inline-end" />
              </Button>
              <Button as={Link} to="/admin/login" variant="outline" size="lg">
                Reviewer portal
              </Button>
            </div>
          </div>

          <div className="grid gap-3 rounded-md border border-border bg-card p-3 shadow-tight">
            <div className="grid grid-cols-3 gap-2 text-xs font-semibold text-muted-foreground">
              <span>Submission</span>
              <span>Review</span>
              <span>Feedback</span>
            </div>
            <div className="grid gap-3">
              {workflow.map(([step, title, description]) => (
                <div key={step} className="grid grid-cols-[3rem_1fr] gap-3 rounded-md border border-border bg-background p-4">
                  <span className="flex size-10 items-center justify-center rounded-md bg-primary text-sm font-semibold text-primary-foreground">{step}</span>
                  <div className="flex flex-col gap-1">
                    <h2 className="font-semibold text-foreground">{title}</h2>
                    <p className="text-sm leading-6 text-muted-foreground">{description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="border-t border-border px-4 py-20">
        <div className="mx-auto flex max-w-7xl flex-col gap-10">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">Platform surface</p>
            <h2 className="mt-2 text-3xl font-semibold text-foreground md:text-4xl">Everything required for a complete project review cycle.</h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <Card key={feature.title} className="p-6">
                <div className="flex flex-col gap-5">
                  <IconTile icon={feature.icon} />
                  <div className="flex flex-col gap-2">
                    <h3 className="text-lg font-semibold text-foreground">{feature.title}</h3>
                    <p className="text-sm leading-6 text-muted-foreground">{feature.description}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section id="workflow" className="border-t border-border px-4 py-20">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">Workflow</p>
            <h2 className="mt-2 text-3xl font-semibold text-foreground md:text-4xl">A review path that stays easy to audit.</h2>
            <p className="mt-4 text-base leading-7 text-muted-foreground">
              Review Lab is intentionally linear: every project moves through submission, inspection, discussion, and status update without fragmenting context.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {workflow.map(([step, title, description]) => (
              <Card key={step} className="p-6">
                <div className="flex flex-col gap-4">
                  <span className="text-sm font-semibold text-primary">{step}</span>
                  <div className="flex flex-col gap-2">
                    <h3 className="text-xl font-semibold text-foreground">{title}</h3>
                    <p className="text-sm leading-6 text-muted-foreground">{description}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-border px-4 py-16">
        <div className="mx-auto flex max-w-7xl flex-col gap-8">
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">Stack</p>
              <h2 className="mt-2 text-2xl font-semibold text-foreground">Built for full-stack review workflows.</h2>
            </div>
            <Button as={Link} to="/login" variant="outline">
              Choose portal
              <ArrowRight data-icon="inline-end" />
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-9">
            {tech.map(([name, logo]) => (
              <div key={name} className="surface flex min-h-[7rem] flex-col items-center justify-center gap-3 p-4 text-center">
                <img src={logo} alt="" className="h-9 w-auto max-w-[4rem] object-contain" />
                <span className="text-xs font-semibold text-muted-foreground">{name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-border px-4 py-16">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-6 text-center">
          <CheckCircle className="size-10 text-primary" aria-hidden="true" />
          <div className="flex flex-col gap-3">
            <h2 className="text-3xl font-semibold text-foreground">Start from the correct workspace.</h2>
            <p className="text-base leading-7 text-muted-foreground">Students submit and manage projects. Reviewers inspect, run, chat, and update status.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button as={Link} to="/student/login">Student login</Button>
            <Button as={Link} to="/admin/login" variant="outline">Reviewer login</Button>
          </div>
        </div>
      </section>

      <footer className="border-t border-border px-4 py-8 text-center text-sm text-muted-foreground">
        Review Lab. Structured project review for learning teams.
      </footer>
    </div>
  );
};

Landing.propTypes = {
  isAuthenticated: PropTypes.bool,
  user: PropTypes.object,
};

const mapStateToProps = state => ({
  isAuthenticated: state.auth.isAuthenticated,
  user: state.auth.user,
});

export default connect(mapStateToProps)(Landing);
