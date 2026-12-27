import { Loader2 } from 'lucide-react';

const LoadingSpinner = ({ size = 24, className = '' }) => (
    <div role="status" aria-label="Loading" className={`flex items-center justify-center ${className}`}>
        <Loader2 size={size} className="animate-spin text-danger-fill" />
    </div>
);

export default LoadingSpinner;
