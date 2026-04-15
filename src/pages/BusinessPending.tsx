import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Clock, ArrowLeft } from 'lucide-react';

const BusinessPending = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center bg-auth-gradient relative overflow-hidden">
      <div className="absolute inset-0 bg-black/20"></div>

      <div className="relative z-10 w-full max-w-md mx-4">
        <div className="backdrop-blur-glass bg-glass-gradient border border-white/20 rounded-3xl p-8 shadow-glass text-center">
          {/* Icon */}
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center">
              <Clock className="w-10 h-10 text-white/70" />
            </div>
          </div>

          <h1 className="text-2xl font-bold text-white mb-4">Under Review</h1>

          <p className="text-white/80 text-sm leading-relaxed mb-6">
            Your business registration request is under review.
            <br /><br />
            <span className="text-white font-semibold">Kota Kings SA</span> will send you an email for approval or decline.
          </p>

          <p className="text-xs mb-6 text-primary-foreground">
            This process may take up to 24–48 hours. Thank you for your patience.
          </p>

          <p className="text-xs mb-8 bg-white/5 rounded-xl p-3 border border-white/10 text-primary-foreground">
            Once approved, you'll be able to complete your full business profile — including your address, logo, description, operating hours, and menu items.
          </p>

          <Button
            onClick={() => navigate('/auth')}
            className="w-full h-12 bg-button-gradient hover:shadow-glow border-0 text-white font-medium rounded-xl transition-all duration-300 hover:scale-[1.02]"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Sign In
          </Button>
        </div>
      </div>
    </div>
  );
};

export default BusinessPending;
