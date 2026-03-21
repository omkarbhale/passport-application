import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Card, Button, Badge } from '@/components/ui';
import { applicationApi, appointmentApi } from '@/services/api';
import type { Application } from '@/types';
import {
  CheckCircle,
  Calendar,
  Download,
  Clock,
  FileText,
  Home,
  ArrowRight,
} from 'lucide-react';

export function ConfirmationPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [application, setApplication] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      loadApplication();
    }
  }, [id]);

  const loadApplication = async () => {
    try {
      const response = await applicationApi.get(id!);
      setApplication(response.application);
    } catch (error) {
      console.error('Failed to load application:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExportPdf = async () => {
    try {
      const blob = await applicationApi.exportPdf(id!);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `application-${id}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  const handleDownloadReceipt = async () => {
    if (!application?.appointment) return;
    try {
      const blob = await appointmentApi.getReceipt(application.appointment.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `appointment-receipt-${application.appointment.id}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Receipt download failed:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!application) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="text-center py-12">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Application Not Found
          </h2>
          <p className="text-gray-600 mb-6">
            We couldn't find the application you're looking for.
          </p>
          <Link to="/dashboard">
            <Button>Go to Dashboard</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'success';
      case 'rejected':
        return 'error';
      case 'processing':
        return 'warning';
      default:
        return 'info';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-success-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-10 h-10 text-success-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Application Submitted!
          </h1>
          <p className="text-gray-600">
            Your passport application has been received successfully.
          </p>
        </div>

        <Card className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Application Details</h2>
            <Badge variant={getStatusColor(application.status) as any}>
              {application.status.charAt(0).toUpperCase() + application.status.slice(1)}
            </Badge>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Application ID</span>
              <span className="font-mono font-medium">{application.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Submitted On</span>
              <span className="font-medium">
                {application.submittedAt
                  ? new Date(application.submittedAt).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })
                  : '-'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Documents</span>
              <span className="font-medium">{application.documents.length} uploaded</span>
            </div>
          </div>
        </Card>

        {application.appointment ? (
          <Card className="mb-6">
            <div className="flex items-center gap-2 mb-4">
              <Calendar className="w-5 h-5 text-primary-600" />
              <h2 className="text-lg font-semibold text-gray-900">Appointment Scheduled</h2>
            </div>

            <div className="bg-primary-50 rounded-xl p-4 mb-4">
              <div className="text-sm space-y-2">
                <div className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-primary-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-primary-900">
                      {application.appointment.date}
                    </p>
                    <p className="text-primary-700">{application.appointment.timeSlot}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <FileText className="w-4 h-4 text-primary-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-primary-900">
                      {application.appointment.center}
                    </p>
                    <p className="text-primary-700">{application.appointment.centerAddress}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-warning-50 rounded-lg p-4 text-sm text-warning-700">
              <strong>Important:</strong> Please carry original documents for verification at the
              passport center.
            </div>
          </Card>
        ) : (
          <Card className="mb-6">
            <div className="text-center py-6">
              <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <h3 className="font-medium text-gray-900 mb-2">
                Schedule Your Appointment
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Book an appointment at your nearest passport center to complete the process.
              </p>
              <Link to={`/book-appointment/${application.id}`}>
                <Button className="gap-2">
                  Book Appointment
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </Card>
        )}

        <div className="grid sm:grid-cols-2 gap-4 mb-8">
          <Button
            variant="secondary"
            onClick={handleExportPdf}
            className="gap-2"
          >
            <Download className="w-5 h-5" />
            Download Application
          </Button>
          {application.appointment && (
            <Button
              variant="outline"
              onClick={handleDownloadReceipt}
              className="gap-2"
            >
              <Download className="w-5 h-5" />
              Download Receipt
            </Button>
          )}
        </div>

        <div className="text-center">
          <Link to="/dashboard">
            <Button variant="ghost" className="gap-2">
              <Home className="w-4 h-4" />
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
