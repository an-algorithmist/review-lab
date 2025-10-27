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
    const baseStyles = "relative flex items-start gap-3 p-4 rounded-2xl shadow-2xl border-2 backdrop-blur-sm transition-all duration-300";
    
    switch (type) {
      case 'success':
        return `${baseStyles} bg-green-50 border-green-200 text-green-900`;
      case 'error':
        return `${baseStyles} bg-red-50 border-red-200 text-red-900`;
      case 'warning':
        return `${baseStyles} bg-yellow-50 border-yellow-200 text-yellow-900`;
      case 'info':
        return `${baseStyles} bg-blue-50 border-blue-200 text-blue-900`;
      default:
        return `${baseStyles} bg-gray-50 border-gray-200 text-gray-900`;
    }
  };

  const getIcon = (type) => {
    const iconClasses = "w-6 h-6 flex-shrink-0 mt-0.5";
    
    switch (type) {
      case 'success':
        return <CheckCircle className={`${iconClasses} text-green-600`} />;
      case 'error':
        return <AlertCircle className={`${iconClasses} text-red-600`} />;
      case 'warning':
        return <AlertTriangle className={`${iconClasses} text-yellow-600`} />;
      case 'info':
        return <Info className={`${iconClasses} text-blue-600`} />;
      default:
        return <Info className={`${iconClasses} text-gray-600`} />;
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
            role="alert"
          >
            {/* Icon */}
            {getIcon(alert.alertType)}
            
            {/* Content */}
            <div className="flex-1 min-w-0">
              {alert.alertType === 'error' && (
                <h3 className="font-bold text-sm mb-1">{getTitle(alert.alertType)}</h3>
              )}
              <p className="text-sm leading-relaxed break-words">
                {alert.msg}
              </p>
            </div>

            {/* Close Button */}
            <button
              onClick={() => handleDismiss(alert.id)}
              className="flex-shrink-0 p-1 rounded-lg hover:bg-black/5 transition-colors"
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