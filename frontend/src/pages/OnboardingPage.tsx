import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input, Select, Button, Card } from '@/components/ui';
import { ArrowRight, ArrowLeft, CheckCircle, Clock, FileText, Calendar } from 'lucide-react';

const onboardingSchema = z.object({
  dob: z.string().min(1, 'Date of birth is required'),
  city: z.string().min(1, 'City is required'),
  phone: z.string().min(10, 'Valid phone number required'),
});

type OnboardingForm = z.infer<typeof onboardingSchema>;

const features = [
  { icon: Clock, title: '5-10 minutes', desc: 'To complete your application' },
  { icon: FileText, title: '5 simple steps', desc: 'With clear guidance at each step' },
  { icon: Calendar, title: 'Flexible scheduling', desc: 'Book appointment at your convenience' },
];

export function OnboardingPage() {
  const [step, setStep] = useState(1);
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingForm>({
    resolver: zodResolver(onboardingSchema),
  });

  const onSubmit = async (data: OnboardingForm) => {
    try {
      await updateUser({
        dob: data.dob,
        city: data.city,
        phone: data.phone,
        isOnboarded: true,
      });
      navigate('/dashboard');
    } catch (error) {
      console.error('Onboarding error:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome to PassportEase, {user?.name?.split(' ')[0]}!
          </h1>
          <p className="text-gray-600">
            Let's set up your profile to get started with your passport application.
          </p>
        </div>

        {step === 1 && (
          <Card className="mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">What to Expect</h2>
            <div className="grid sm:grid-cols-3 gap-6 mb-8">
              {features.map((feature) => (
                <div key={feature.title} className="text-center">
                  <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                    <feature.icon className="w-6 h-6 text-primary-600" />
                  </div>
                  <h3 className="font-semibold text-gray-900">{feature.title}</h3>
                  <p className="text-sm text-gray-600 mt-1">{feature.desc}</p>
                </div>
              ))}
            </div>
            <div className="bg-primary-50 rounded-xl p-6">
              <h3 className="font-semibold text-gray-900 mb-3">Documents You'll Need</h3>
              <ul className="space-y-2 text-sm text-gray-700">
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-primary-600" />
                  Aadhaar Card or any valid ID proof
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-primary-600" />
                  PAN Card (optional)
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-primary-600" />
                  Address proof documents
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-primary-600" />
                  Passport-size photographs
                </li>
              </ul>
            </div>
            <Button onClick={() => setStep(2)} className="w-full mt-6 gap-2">
              Get Started
              <ArrowRight className="w-5 h-5" />
            </Button>
          </Card>
        )}

        {step === 2 && (
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Basic Information</h2>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <Input
                {...register('dob')}
                type="date"
                label="Date of Birth"
                required
                error={errors.dob?.message}
              />
              <Input
                {...register('phone')}
                type="tel"
                label="Phone Number"
                placeholder="+91 XXXXXXXXXX"
                required
                error={errors.phone?.message}
              />
              <Select
                {...register('city')}
                label="Your City"
                required
                error={errors.city?.message}
                options={[
                  { value: 'mumbai', label: 'Mumbai' },
                  { value: 'delhi', label: 'Delhi' },
                  { value: 'bangalore', label: 'Bangalore' },
                  { value: 'chennai', label: 'Chennai' },
                  { value: 'kolkata', label: 'Kolkata' },
                  { value: 'hyderabad', label: 'Hyderabad' },
                  { value: 'pune', label: 'Pune' },
                  { value: 'ahmedabad', label: 'Ahmedabad' },
                  { value: 'other', label: 'Other' },
                ]}
                placeholder="Select your city"
              />
              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setStep(1)}
                  className="gap-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </Button>
                <Button type="submit" className="flex-1 gap-2" isLoading={isSubmitting}>
                  Continue
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </form>
          </Card>
        )}
      </div>
    </div>
  );
}
