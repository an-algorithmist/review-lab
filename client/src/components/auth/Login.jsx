import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ShieldCheck, User } from 'lucide-react';
import { Button, Card, IconTile } from '../ui/Primitives';
import { buttonVariants } from '@/components/ui/button';

const roleCards = [
  {
    title: 'Student',
    description: 'Submit projects, track review status, open project chat, and iterate from feedback.',
    icon: User,
    to: '/student/login',
    action: 'Continue as student',
  },
  {
    title: 'Reviewer',
    description: 'Inspect submissions, use the IDE and terminal, collaborate with students, and update status.',
    icon: ShieldCheck,
    to: '/admin/login',
    action: 'Continue as reviewer',
  },
];

const Login = () => (
  <main className="auth-shell">
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
      <div className="flex flex-col gap-4 text-center">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">Choose workspace</p>
        <h1 className="text-4xl font-semibold text-foreground md:text-5xl">Welcome to Review Lab</h1>
        <p className="mx-auto max-w-2xl text-base leading-7 text-muted-foreground">Pick the role that matches your workflow. Each portal keeps the review process focused and auditable.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {roleCards.map((role) => (
          <RouterLink key={role.title} to={role.to} className="group block focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background">
            <Card className="h-full p-8 transition-colors group-hover:border-primary">
              <div className="flex h-full flex-col gap-6">
                <IconTile icon={role.icon} />
                <div className="flex flex-1 flex-col gap-3">
                  <h2 className="text-2xl font-semibold text-foreground">{role.title}</h2>
                  <p className="text-sm leading-6 text-muted-foreground">{role.description}</p>
                </div>
                <span className={buttonVariants({ variant: 'outline', className: 'self-start' })}>
                  {role.action}
                  <ArrowRight data-icon="inline-end" />
                </span>
              </div>
            </Card>
          </RouterLink>
        ))}
      </div>

      <div className="flex justify-center">
        <Button as={RouterLink} to="/" variant="ghost">
          <ArrowLeft data-icon="inline-start" />
          Back to home
        </Button>
      </div>
    </div>
  </main>
);

export default Login;
