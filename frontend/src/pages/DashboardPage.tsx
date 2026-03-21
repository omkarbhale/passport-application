import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Card, Button, Badge } from '@/components/ui';
import { applicationApi } from '@/services/api';
import type { Application } from '@/types';
import { Plus, FileText, Calendar, CheckCircle, Clock, XCircle, Download } from 'lucide-react';

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadApplications();
  }, []);

  const loadApplications = async () => {
    try {
      const response = await applicationApi.list();
      setApplications(response.applications);
    } catch (error) {
      console.error('Failed to load applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: Application['status']) => {
    switch (status) {
      case 'draft':
        return <Clock className="w-4 h-4" />;
      case 'submitted':
        return <FileText className="w-4 h-4" />;
      case 'processing':
        return <Calendar className="w-4 h-4" />;
      case 'approved':
        return <CheckCircle className="w-4 h-4" />;
      case 'rejected':
        return <XCircle className="w-4 h-4" />;
    }
  };

  const getStatusVariant = (status: Application['status']) => {
    switch (status) {
      case 'draft':
        return 'default';
      case 'submitted':
        return 'info';
      case 'processing':
        return 'warning';
      case 'approved':
        return 'success';
      case 'rejected':
        return 'error';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const handleExportPdf = async (id: string) => {
    try {
      const blob = await applicationApi.exportPdf(id);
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

  const startNewApplication = async () => {
    try {
      const response = await applicationApi.create({ type: 'new' });
      navigate(`/apply/${response.application.id}`);
    } catch (error) {
      console.error('Failed to create application:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Welcome, {user?.name?.split(' ')[0]}!
            </h1>
            <p className="text-gray-600 mt-1">
              Manage your passport applications and appointments.
            </p>
          </div>
          <Button onClick={startNewApplication} className="gap-2">
            <Plus className="w-5 h-5" />
            New Application
          </Button>
        </div>

        {loading ? (
          <div className="grid gap-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <div className="h-24 bg-gray-100 rounded-lg" />
              </Card>
            ))}
          </div>
        ) : applications.length === 0 ? (
          <Card className="text-center py-16">
            <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText className="w-8 h-8 text-primary-600" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              No applications yet
            </h2>
            <p className="text-gray-600 mb-6">
              Start your passport application journey with our guided process.
            </p>
            <Button onClick={startNewApplication} className="gap-2">
              <Plus className="w-5 h-5" />
              Start Your First Application
            </Button>
          </Card>
        ) : (
          <div className="space-y-4">
            {applications.map((app) => (
              <Card key={app.id} hover className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-gray-900">
                      Application #{app.id.slice(0, 8)}
                    </h3>
                    <Badge variant={getStatusVariant(app.status)} className="gap-1">
                      {getStatusIcon(app.status)}
                      {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                    <span>Created: {formatDate(app.createdAt)}</span>
                    {app.submittedAt && (
                      <span>Submitted: {formatDate(app.submittedAt)}</span>
                    )}
                    {app.appointment && (
                      <span className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {app.appointment.date} at {app.appointment.timeSlot}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2 mt-3">
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                      Step {app.currentStep} of 5
                    </span>
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                      {app.documents.length} documents
                    </span>
                  </div>
                </div>
                <div className="flex gap-2">
                  {app.status === 'draft' && (
                    <Link to={`/apply/${app.id}`}>
                      <Button variant="primary" size="sm">
                        Continue
                      </Button>
                    </Link>
                  )}
                  {app.status !== 'draft' && (
                    <>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => navigate(`/confirmation/${app.id}`)}
                      >
                        View
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleExportPdf(app.id)}
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                    </>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
