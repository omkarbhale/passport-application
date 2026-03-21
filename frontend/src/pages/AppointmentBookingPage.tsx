import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Button, Input, useToast } from '@/components/ui';
import { centerApi, appointmentApi } from '@/services/api';
import type { PassportCenter, TimeSlot } from '@/types';
import { Calendar, MapPin, Clock, CheckCircle, ArrowLeft } from 'lucide-react';
import { clsx } from 'clsx';

export function AppointmentBookingPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();

  const [centers, setCenters] = useState<PassportCenter[]>([]);
  const [selectedCenter, setSelectedCenter] = useState<PassportCenter | null>(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [loading, setLoading] = useState(true);
  const [isBooking, setIsBooking] = useState(false);

  useEffect(() => {
    loadCenters();
  }, []);

  useEffect(() => {
    if (selectedCenter && selectedDate) {
      loadSlots();
    }
  }, [selectedCenter, selectedDate]);

  const loadCenters = async () => {
    try {
      const response = await centerApi.list();
      setCenters(response.centers);
    } catch (error) {
      console.error('Failed to load centers:', error);
      toast.error('Failed to load passport centers');
    } finally {
      setLoading(false);
    }
  };

  const loadSlots = async () => {
    try {
      const response = await appointmentApi.getSlots(selectedCenter!.id, selectedDate);
      setSlots(response.slots);
    } catch (error) {
      console.error('Failed to load slots:', error);
    }
  };

  const getMinDate = () => {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    return date.toISOString().split('T')[0];
  };

  const getMaxDate = () => {
    const date = new Date();
    date.setDate(date.getDate() + 90);
    return date.toISOString().split('T')[0];
  };

  const handleBooking = async () => {
    if (!selectedCenter || !selectedDate || !selectedSlot) {
      toast.error('Please select all options');
      return;
    }

    setIsBooking(true);
    try {
      await appointmentApi.book({
        applicationId: id!,
        center: selectedCenter.name,
        centerAddress: `${selectedCenter.address}, ${selectedCenter.city}, ${selectedCenter.state} - ${selectedCenter.pincode}`,
        date: selectedDate,
        timeSlot: selectedSlot,
      });
      toast.success('Appointment booked successfully!');
      navigate(`/confirmation/${id}`);
    } catch (error) {
      toast.error('Failed to book appointment');
    } finally {
      setIsBooking(false);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-3xl mx-auto">
        <button
          onClick={() => navigate(`/confirmation/${id}`)}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Book Appointment
        </h1>
        <p className="text-gray-600 mb-8">
          Select a passport center and schedule your appointment.
        </p>

        <div className="space-y-6">
          <Card>
            <div className="flex items-center gap-2 mb-4">
              <MapPin className="w-5 h-5 text-primary-600" />
              <h2 className="text-lg font-semibold text-gray-900">Select Passport Center</h2>
            </div>

            <div className="grid gap-3">
              {centers.map((center) => (
                <button
                  key={center.id}
                  onClick={() => setSelectedCenter(center)}
                  className={clsx(
                    'text-left p-4 rounded-xl border-2 transition-all',
                    selectedCenter?.id === center.id
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-200 hover:border-gray-300'
                  )}
                >
                  <p className="font-medium text-gray-900">{center.name}</p>
                  <p className="text-sm text-gray-600 mt-1">
                    {center.address}, {center.city}, {center.state} - {center.pincode}
                  </p>
                </button>
              ))}
            </div>
          </Card>

          {selectedCenter && (
            <Card>
              <div className="flex items-center gap-2 mb-4">
                <Calendar className="w-5 h-5 text-primary-600" />
                <h2 className="text-lg font-semibold text-gray-900">Select Date</h2>
              </div>

              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  setSelectedSlot('');
                }}
                min={getMinDate()}
                max={getMaxDate()}
              />
            </Card>
          )}

          {selectedCenter && selectedDate && (
            <Card>
              <div className="flex items-center gap-2 mb-4">
                <Clock className="w-5 h-5 text-primary-600" />
                <h2 className="text-lg font-semibold text-gray-900">Select Time Slot</h2>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {slots.map((slot) => (
                  <button
                    key={slot.time}
                    onClick={() => slot.available && setSelectedSlot(slot.time)}
                    disabled={!slot.available}
                    className={clsx(
                      'p-4 rounded-xl border-2 text-center transition-all',
                      !slot.available && 'opacity-50 cursor-not-allowed',
                      selectedSlot === slot.time
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-200 hover:border-gray-300',
                      slot.available && 'cursor-pointer'
                    )}
                  >
                    <p className="font-medium text-gray-900">{slot.time}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {slot.available ? 'Available' : 'Booked'}
                    </p>
                  </button>
                ))}
              </div>
            </Card>
          )}

          {selectedCenter && selectedDate && selectedSlot && (
            <Card className="bg-success-50 border-success-200">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-success-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="w-5 h-5 text-success-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Appointment Summary</h3>
                  <div className="mt-2 space-y-1 text-sm text-gray-700">
                    <p><strong>Center:</strong> {selectedCenter.name}</p>
                    <p><strong>Date:</strong> {formatDate(selectedDate)}</p>
                    <p><strong>Time:</strong> {selectedSlot}</p>
                  </div>
                </div>
              </div>
            </Card>
          )}

          <Button
            onClick={handleBooking}
            disabled={!selectedCenter || !selectedDate || !selectedSlot}
            isLoading={isBooking}
            className="w-full"
            size="lg"
          >
            Confirm Appointment
          </Button>
        </div>
      </div>
    </div>
  );
}
