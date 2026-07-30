import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import { AlertCircle, AlertTriangle, CheckCircle, Info, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert as UiAlert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const alertConfig = {
  success: { icon: CheckCircle, title: 'Success', variant: 'default' },
  error: { icon: AlertCircle, title: 'Error', variant: 'destructive' },
  warning: { icon: AlertTriangle, title: 'Warning', variant: 'default' },
  info: { icon: Info, title: 'Info', variant: 'default' },
};

const Alert = ({ alerts }) => {
  const [visible, setVisible] = useState({});

  useEffect(() => {
    alerts.forEach((alert) => {
      if (!visible[alert.id]) {
        setVisible((previous) => ({ ...previous, [alert.id]: true }));
        setTimeout(() => {
          setVisible((previous) => ({ ...previous, [alert.id]: false }));
        }, 5000);
      }
    });
  }, [alerts, visible]);

  if (!alerts || alerts.length === 0) {
    return null;
  }

  return (
    <div className="fixed right-4 top-24 z-50 flex w-[calc(100%-2rem)] max-w-md flex-col gap-3 pointer-events-none">
      {alerts.map((alert) => {
        const config = alertConfig[alert.alertType] || alertConfig.info;
        const Icon = config.icon;

        return visible[alert.id] ? (
          <UiAlert key={alert.id} variant={config.variant} className="pointer-events-auto animate-in fade-in slide-in-from-right-4 pr-10 shadow-tight">
            <Icon aria-hidden="true" />
            <AlertTitle>{config.title}</AlertTitle>
            <AlertDescription className="break-words">{alert.msg}</AlertDescription>
            <Button variant="ghost" size="icon-sm" className="absolute right-2 top-2" onClick={() => setVisible((previous) => ({ ...previous, [alert.id]: false }))} aria-label="Dismiss">
              <X aria-hidden="true" />
            </Button>
          </UiAlert>
        ) : null;
      })}
    </div>
  );
};

Alert.propTypes = {
  alerts: PropTypes.array.isRequired,
};

const mapStateToProps = (state) => ({ alerts: state.alert });

export default connect(mapStateToProps)(Alert);
