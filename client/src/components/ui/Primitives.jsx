import React from 'react';
import PropTypes from 'prop-types';
import { AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button as ShadcnButton } from '@/components/ui/button';
import { Card as ShadcnCard, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { NativeSelect } from '@/components/ui/native-select';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@/components/ui/field';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { Spinner } from '@/components/ui/spinner';

const buttonVariants = {
  primary: 'default',
  secondary: 'secondary',
  outline: 'outline',
  ghost: 'ghost',
  danger: 'destructive',
  success: 'secondary',
};

export const Button = React.forwardRef(({ as: Comp = 'button', variant = 'primary', size, className, children, ...props }, ref) => {
  const mappedVariant = buttonVariants[variant] || variant;
  if (Comp === 'button') {
    return <ShadcnButton ref={ref} variant={mappedVariant} size={size} className={className} {...props}>{children}</ShadcnButton>;
  }
  return (
    <ShadcnButton ref={ref} asChild variant={mappedVariant} size={size} className={className} {...props}>
      <Comp {...props}>{children}</Comp>
    </ShadcnButton>
  );
});

Button.displayName = 'Button';

Button.propTypes = {
  as: PropTypes.elementType,
  variant: PropTypes.oneOf(['primary', 'secondary', 'outline', 'ghost', 'danger', 'success']),
  size: PropTypes.oneOf(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg']),
  className: PropTypes.string,
  children: PropTypes.node.isRequired,
};

export const Card = ({ className, children, ...props }) => (
  <ShadcnCard className={cn('gap-0 py-0 shadow-tight', className)} {...props}>
    <CardContent className="contents">{children}</CardContent>
  </ShadcnCard>
);

Card.propTypes = {
  className: PropTypes.string,
  children: PropTypes.node.isRequired,
};

export const PageShell = ({ children, wide = false, className }) => (
  <main className={cn('page-shell', className)}>
    <div className={wide ? 'page-container-wide' : 'page-container'}>{children}</div>
  </main>
);

PageShell.propTypes = {
  children: PropTypes.node.isRequired,
  wide: PropTypes.bool,
  className: PropTypes.string,
};

export const PageHeader = ({ eyebrow, title, description, actions, className }) => (
  <header className={cn('mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between', className)}>
    <div className="flex max-w-3xl flex-col gap-2">
      {eyebrow && <p className="text-xs font-semibold uppercase tracking-wide text-primary">{eyebrow}</p>}
      <h1 className="font-heading text-3xl font-semibold leading-tight text-foreground md:text-4xl">{title}</h1>
      {description && <p className="text-base leading-7 text-muted-foreground">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
  </header>
);

PageHeader.propTypes = {
  eyebrow: PropTypes.string,
  title: PropTypes.node.isRequired,
  description: PropTypes.node,
  actions: PropTypes.node,
  className: PropTypes.string,
};

export const SectionHeader = ({ title, description, actions }) => (
  <header className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
    <div className="flex flex-col gap-1">
      <h2 className="font-heading text-lg font-semibold text-foreground">{title}</h2>
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
    </div>
    {actions && <div className="flex items-center gap-2">{actions}</div>}
  </header>
);

SectionHeader.propTypes = {
  title: PropTypes.node.isRequired,
  description: PropTypes.node,
  actions: PropTypes.node,
};

const statusVariant = {
  submitted: 'default',
  reviewed: 'secondary',
  approved: 'secondary',
  pending: 'outline',
  rejected: 'destructive',
  error: 'destructive',
};

export const StatusBadge = ({ status, children, className }) => (
  <Badge variant={statusVariant[status] || 'outline'} className={className}>
    {children || status || 'unknown'}
  </Badge>
);

StatusBadge.propTypes = {
  status: PropTypes.string,
  children: PropTypes.node,
  className: PropTypes.string,
};

export const Tag = ({ children, className }) => (
  <Badge variant="secondary" className={className}>{children}</Badge>
);

Tag.propTypes = {
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
};

export const IconTile = ({ icon: Icon, className }) => (
  <span className={cn('icon-tile', className)}><Icon aria-hidden="true" /></span>
);

IconTile.propTypes = {
  icon: PropTypes.elementType.isRequired,
  className: PropTypes.string,
};

export const LoadingState = ({ label = 'Loading...' }) => (
  <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-muted-foreground">
    <Spinner className="size-8 text-primary" />
    <p className="text-sm font-medium">{label}</p>
  </div>
);

LoadingState.propTypes = { label: PropTypes.string };

export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <Empty className="min-h-72 border bg-card">
    <EmptyHeader>
      {Icon && <EmptyMedia variant="icon"><Icon /></EmptyMedia>}
      <EmptyTitle>{title}</EmptyTitle>
      {description && <EmptyDescription>{description}</EmptyDescription>}
    </EmptyHeader>
    {action && <EmptyContent>{action}</EmptyContent>}
  </Empty>
);

EmptyState.propTypes = {
  icon: PropTypes.elementType,
  title: PropTypes.node.isRequired,
  description: PropTypes.node,
  action: PropTypes.node,
};

export const FieldBlock = ({ label, htmlFor, error, children, description }) => (
  <Field data-invalid={Boolean(error)}>
    {label && <FieldLabel htmlFor={htmlFor}>{label}</FieldLabel>}
    {children}
    {description && !error && <FieldDescription>{description}</FieldDescription>}
    {error && <FieldError>{error}</FieldError>}
  </Field>
);

FieldBlock.propTypes = {
  label: PropTypes.node,
  htmlFor: PropTypes.string,
  error: PropTypes.node,
  children: PropTypes.node.isRequired,
  description: PropTypes.node,
};

export const FormError = ({ children }) => (
  <FieldError className="flex items-center gap-2">
    <AlertCircle aria-hidden="true" />
    <span>{children}</span>
  </FieldError>
);

FormError.propTypes = { children: PropTypes.node.isRequired };

export const TextInput = React.forwardRef(({ invalid, ...props }, ref) => (
  <Input ref={ref} aria-invalid={invalid || undefined} {...props} />
));
TextInput.displayName = 'TextInput';
TextInput.propTypes = { className: PropTypes.string, invalid: PropTypes.bool };

export const TextArea = React.forwardRef(({ invalid, className, ...props }, ref) => (
  <Textarea ref={ref} className={cn('min-h-36 resize-y', className)} aria-invalid={invalid || undefined} {...props} />
));
TextArea.displayName = 'TextArea';
TextArea.propTypes = { className: PropTypes.string, invalid: PropTypes.bool };

export const SelectInput = React.forwardRef(({ className, invalid, children, ...props }, ref) => (
  <NativeSelect ref={ref} className={cn('w-full', className)} aria-invalid={invalid || undefined} {...props}>
    {children}
  </NativeSelect>
));
SelectInput.displayName = 'SelectInput';
SelectInput.propTypes = {
  className: PropTypes.string,
  invalid: PropTypes.bool,
  children: PropTypes.node.isRequired,
};

export const StatCard = ({ icon, label, value, detail }) => (
  <Card className="p-5">
    <div className="flex items-start justify-between gap-4">
      <div className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="font-heading text-3xl font-semibold text-foreground">{value}</p>
        {detail && <p className="text-xs text-muted-foreground">{detail}</p>}
      </div>
      {icon && <IconTile icon={icon} />}
    </div>
  </Card>
);

StatCard.propTypes = {
  icon: PropTypes.elementType,
  label: PropTypes.node.isRequired,
  value: PropTypes.node.isRequired,
  detail: PropTypes.node,
};

export const DetailItem = ({ label, children }) => (
  <div className="flex flex-col gap-1">
    <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</dt>
    <dd className="text-sm font-medium text-foreground">{children}</dd>
  </div>
);

DetailItem.propTypes = {
  label: PropTypes.node.isRequired,
  children: PropTypes.node.isRequired,
};
