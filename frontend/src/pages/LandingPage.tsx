import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Shield, Clock, FileCheck, Calendar, CheckCircle, ArrowRight, Download, Users } from 'lucide-react';
import { Button } from '@/components/ui';

export function LandingPage() {
  const { isAuthenticated } = useAuth();

  const features = [
    {
      icon: FileCheck,
      title: 'Easy Application',
      description: 'Step-by-step guidance through a simplified 5-step form process.',
    },
    {
      icon: Clock,
      title: 'Save Progress',
      description: 'Your application is automatically saved. Continue anytime.',
    },
    {
      icon: Calendar,
      title: 'Easy Scheduling',
      description: 'Book appointment slots at your nearest passport center.',
    },
    {
      icon: Download,
      title: 'Export & Track',
      description: 'Download your application and track status online.',
    },
  ];

  const steps = [
    { number: 1, title: 'Create Account', desc: 'Sign up with email and basic details' },
    { number: 2, title: 'Fill Application', desc: 'Complete the form with guidance' },
    { number: 3, title: 'Upload Documents', desc: 'Submit required documents digitally' },
    { number: 4, title: 'Book Appointment', desc: 'Schedule your visit to the center' },
    { number: 5, title: 'Visit & Collect', desc: 'Go to center with originals for verification' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-primary-50 to-white">
      <section className="relative py-20 lg:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary-100 text-primary-700 rounded-full text-sm font-medium mb-6">
              <Shield className="w-4 h-4" />
              Trusted by 100,000+ applicants
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight">
              Apply for Passport
              <span className="text-primary-600"> Without the Hassle</span>
            </h1>
            <p className="mt-6 text-lg sm:text-xl text-gray-600 leading-relaxed">
              A simplified, guided passport application experience. Complete your application
              in minutes with autosave, document checklist, and easy appointment booking.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
              {isAuthenticated ? (
                <Link to="/dashboard">
                  <Button size="lg" className="gap-2">
                    Go to Dashboard
                    <ArrowRight className="w-5 h-5" />
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/signup">
                    <Button size="lg" className="gap-2">
                      Start Application
                      <ArrowRight className="w-5 h-5" />
                    </Button>
                  </Link>
                  <Link to="/login">
                    <Button variant="outline" size="lg">
                      Sign In
                    </Button>
                  </Link>
                </>
              )}
            </div>
            <div className="mt-8 flex items-center justify-center gap-6 text-sm text-gray-500">
              <span className="flex items-center gap-1">
                <CheckCircle className="w-4 h-4 text-success-500" /> No hidden fees
              </span>
              <span className="flex items-center gap-1">
                <CheckCircle className="w-4 h-4 text-success-500" /> Free account
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            How It Works
          </h2>
          <div className="grid md:grid-cols-5 gap-6">
            {steps.map((step, index) => (
              <div key={step.number} className="relative">
                <div className="bg-primary-50 rounded-xl p-6 text-center">
                  <div className="w-12 h-12 bg-primary-600 text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
                    {step.number}
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">{step.title}</h3>
                  <p className="text-sm text-gray-600">{step.desc}</p>
                </div>
                {index < steps.length - 1 && (
                  <div className="hidden md:block absolute top-1/2 -right-3 transform -translate-y-1/2">
                    <ArrowRight className="w-6 h-6 text-primary-300" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            Why Choose PassportEase?
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature) => (
              <div key={feature.title} className="bg-white rounded-xl p-6 shadow-sm">
                <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-primary-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-sm text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-primary-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to Apply?
          </h2>
          <p className="text-primary-100 text-lg mb-8">
            Join thousands of applicants who have successfully received their passports.
          </p>
          <Link to="/signup">
            <Button
              size="lg"
              className="bg-white text-primary-600 hover:bg-primary-50 gap-2"
            >
              Create Free Account
              <Users className="w-5 h-5" />
            </Button>
          </Link>
        </div>
      </section>

      <footer className="bg-gray-900 text-gray-400 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold">P</span>
              </div>
              <span className="font-semibold text-white">PassportEase</span>
            </div>
            <p className="text-sm">
              Passport application made simple. A product by Anshumat Foundation.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
