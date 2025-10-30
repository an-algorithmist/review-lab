import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import { CheckCircle, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

const Alert = ({ alerts }) => {
  const [visible, setVisible] = useState({});

  useEffect(() => {
    // Mark all alerts as visible when they appear
    alerts.forEach(alert => {
      if (!visible[alert.id]) {
        setVisible(prev => ({ ...prev, [alert.id]: true }));
        
        // Auto-dismiss after 5 seconds
        setTimeout(() => {
          setVisible(prev => ({ ...prev, [alert.id]: false }));
        }, 5000);
      }
    });
  }, [alerts, visible]);

  const getAlertStyles = (type) => {
    const baseStyles = "relative flex items-start gap-3 p-4 rounded-2xl shadow-2xl transition-all duration-300";
    
    switch (type) {
      case 'success':
        return `${baseStyles}`;
      case 'error':
        return `${baseStyles}`;
      case 'warning':
        return `${baseStyles}`;
      case 'info':
        return `${baseStyles}`;
      default:
        return `${baseStyles}`;
    }
  };

  const getAlertInlineStyles = (type) => {
    const baseStyles = {
      background: 'rgba(255, 255, 255, 0.05)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
    };

    switch (type) {
      case 'success':
        return { ...baseStyles, border: '1px solid rgba(34, 197, 94, 0.3)' };
      case 'error':
        return { ...baseStyles, border: '1px solid rgba(239, 68, 68, 0.3)' };
      case 'warning':
        return { ...baseStyles, border: '1px solid rgba(234, 179, 8, 0.3)' };
      case 'info':
        return { ...baseStyles, border: '1px solid rgba(102, 126, 234, 0.3)' };
      default:
        return { ...baseStyles, border: '1px solid rgba(255, 255, 255, 0.1)' };
    }
  };

  const getIcon = (type) => {
    const iconClasses = "w-6 h-6 flex-shrink-0 mt-0.5";
    
    switch (type) {
      case 'success':
        return <CheckCircle className={`${iconClasses} text-green-400`} />;
      case 'error':
        return <AlertCircle className={`${iconClasses} text-red-400`} />;
      case 'warning':
        return <AlertTriangle className={`${iconClasses} text-yellow-400`} />;
      case 'info':
        return <Info className={`${iconClasses} text-[#667eea]`} />;
      default:
        return <Info className={`${iconClasses} text-[#a1a1a6]`} />;
    }
  };

  const getTitle = (type) => {
    switch (type) {
      case 'success':
        return 'Success';
      case 'error':
        return 'Error';
      case 'warning':
        return 'Warning';
      case 'info':
        return 'Info';
      default:
        return '';
    }
  };

  const handleDismiss = (id) => {
    setVisible(prev => ({ ...prev, [id]: false }));
  };

  if (!alerts || alerts.length === 0) {
    return null;
  }

  return (
    <div className="fixed top-20 right-4 z-50 flex flex-col gap-3 max-w-md w-full pointer-events-none">
      {alerts.map((alert) => (
        visible[alert.id] && (
          <div
            key={alert.id}
            className={`${getAlertStyles(alert.alertType)} pointer-events-auto animate-in slide-in-from-right-full fade-in duration-300 ${
              !visible[alert.id] ? 'animate-out slide-out-to-right-full fade-out' : ''
            }`}
            style={getAlertInlineStyles(alert.alertType)}
            role="alert"
          >
            {/* Icon */}
            {getIcon(alert.alertType)}
            
            {/* Content */}
            <div className="flex-1 min-w-0">
              {alert.alertType === 'error' && (
                <h3 className="font-bold text-sm mb-1 text-red-400" style={{ letterSpacing: '-0.02em' }}>{getTitle(alert.alertType)}</h3>
              )}
              <p className="text-sm leading-relaxed break-words text-[#f5f5f7]" style={{ letterSpacing: '-0.02em' }}>
                {alert.msg}
              </p>
            </div>

            {/* Close Button */}
            <button
              onClick={() => handleDismiss(alert.id)}
              className="flex-shrink-0 p-1 rounded-lg hover:bg-[rgba(255,255,255,0.1)] transition-colors text-[#a1a1a6]"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )
      ))}
    </div>
  );
};

Alert.propTypes = {
  alerts: PropTypes.array.isRequired
};

const mapStateToProps = (state) => ({
  alerts: state.alert
});

export default connect(mapStateToProps)(Alert);