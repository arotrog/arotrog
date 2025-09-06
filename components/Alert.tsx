
import React from 'react';
import { WarningIcon } from './Icons';

interface AlertProps {
  message: string;
  onClose: () => void;
}

const Alert: React.FC<AlertProps> = ({ message, onClose }) => {
  return (
    <div
      className="bg-red-900/50 border border-red-500 text-red-200 px-4 py-3 rounded-lg relative flex items-center animate-fade-in"
      role="alert"
    >
      <WarningIcon className="w-6 h-6 mr-3 text-red-400" />
      <span className="block sm:inline">{message}</span>
      <button
        onClick={onClose}
        className="absolute top-0 bottom-0 right-0 px-4 py-3"
      >
        <span className="text-2xl text-red-300 hover:text-red-100">&times;</span>
      </button>
    </div>
  );
};

export default Alert;
