import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Card, Button, Input, Select, ProgressStepper, AutosaveIndicator, useToast } from '@/components/ui';
import { applicationApi, documentApi } from '@/services/api';
import type { Application, ApplicationFormData, Document } from '@/types';
import { ArrowLeft, ArrowRight, Save, Upload, FileText, X, CheckCircle } from 'lucide-react';
import { clsx } from 'clsx';
import { validateStep, type FormErrors } from '@/utils/applicationValidation';

const STEPS = [
  { id: 1, title: 'Personal' },
  { id: 2, title: 'Family' },
  { id: 3, title: 'Address' },
  { id: 4, title: 'Documents' },
  { id: 5, title: 'Review' },
];

const DOCUMENT_TYPES = [
  { id: 'aadhar', label: 'Aadhaar Card', required: true },
  { id: 'pan', label: 'PAN Card', required: false },
  { id: 'address_proof', label: 'Address Proof', required: true },
  { id: 'photo', label: 'Passport Photo', required: true },
  { id: 'education', label: 'Educational Certificate', required: false },
];

const missingDocuments = (documents: Document[]) =>
  DOCUMENT_TYPES.filter((type) => type.required && !documents.some((d) => d.type === type.id)).map(
    (type) => type.label
  );

export function ApplyPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [application, setApplication] = useState<Application | null>(null);
  const [formData, setFormData] = useState<Partial<ApplicationFormData>>({});
  const [currentStep, setCurrentStep] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (id) {
      loadApplication();
    }
  }, [id]);

  useEffect(() => {
    if (application && application.status === 'submitted') {
      navigate(`/confirmation/${id}`);
    }
  }, [application?.status]);

  const loadApplication = async () => {
    try {
      const response = await applicationApi.get(id!);
      setApplication(response.application);
      const saved: Partial<ApplicationFormData> =
        typeof response.application.formData === 'string'
          ? JSON.parse(response.application.formData)
          : response.application.formData;
      // Prefill from the profile into the form itself, so the values are saved and validated.
      const [firstName = '', ...otherNames] = (user?.name ?? '').trim().split(/\s+/);
      setFormData({
        firstName,
        lastName: otherNames.join(' '),
        dob: user?.dob ?? '',
        email: user?.email ?? '',
        phone: user?.phone ?? '',
        ...saved,
      });
      setCurrentStep(response.application.currentStep);

      const docsResponse = await documentApi.list(id!);
      setDocuments(docsResponse.documents);
    } catch (error) {
      console.error('Failed to load application:', error);
      toast.error('Failed to load application');
    } finally {
      setLoading(false);
    }
  };

  const saveApplication = useCallback(async (data: Partial<ApplicationFormData>) => {
    if (!id) return;
    
    setIsSaving(true);
    try {
      const updatedData = { ...formData, ...data };
      await applicationApi.update(id, {
        formData: updatedData as any,
        currentStep,
      });
      setLastSaved(new Date());
    } catch (error) {
      console.error('Autosave failed:', error);
    } finally {
      setIsSaving(false);
    }
  }, [id, currentStep, formData]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (Object.keys(formData).length > 0) {
        saveApplication(formData);
      }
    }, 2000);

    return () => clearTimeout(timeoutId);
  }, [formData, saveApplication]);

  const clearError = (key: string) => {
    setErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleFieldChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    clearError(field);
  };

  const handleAddressChange = (type: 'permanent' | 'present', field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [`${type}Address`]: {
        ...(prev as any)[`${type}Address`],
        [field]: value,
      },
    }));
    clearError(`${type}Address.${field}`);
  };

  const handleNext = async () => {
    if (!id) return;

    const stepErrors = validateStep(currentStep, formData);
    setErrors(stepErrors);
    if (Object.keys(stepErrors).length > 0) {
      toast.error('Please fix the highlighted fields');
      return;
    }
    if (currentStep === 4) {
      const missing = missingDocuments(documents);
      if (missing.length > 0) {
        toast.error(`Please upload required documents: ${missing.join(', ')}`);
        return;
      }
    }

    setIsSaving(true);
    try {
      await applicationApi.update(id, {
        formData: formData as ApplicationFormData,
        currentStep: currentStep + 1,
      });
      setCurrentStep((prev) => prev + 1);
    } catch (error) {
      toast.error('Failed to save progress');
    }
    setIsSaving(false);
  };

  const handlePrev = () => {
    setCurrentStep((prev) => Math.max(1, prev - 1));
  };

  const handleSubmit = async () => {
    if (!id) return;
    setIsSubmitting(true);
    try {
      // Drafts saved before validation existed can reach this step with gaps.
      for (const step of [1, 2, 3]) {
        const stepErrors = validateStep(step, formData);
        if (Object.keys(stepErrors).length > 0) {
          setErrors(stepErrors);
          setCurrentStep(step);
          toast.error('Please fix the highlighted fields');
          setIsSubmitting(false);
          return;
        }
      }

      const missingDocs = missingDocuments(documents);
      if (missingDocs.length > 0) {
        toast.error(`Please upload required documents: ${missingDocs.join(', ')}`);
        setIsSubmitting(false);
        return;
      }

      await applicationApi.update(id, { formData: formData as ApplicationFormData });
      await applicationApi.submit(id);
      toast.success('Application submitted successfully!');
      navigate(`/confirmation/${id}`);
    } catch (error) {
      toast.error('Failed to submit application');
    }
    setIsSubmitting(false);
  };

  const handleFileUpload = async (type: string, file: File) => {
    try {
      const response = await documentApi.upload(id!, file, type);
      setDocuments((prev) => [...prev, response.document]);
      toast.success(`${type.replace('_', ' ')} uploaded successfully`);
    } catch (error) {
      toast.error('Failed to upload document');
    }
  };

  const handleDeleteDocument = async (docId: string) => {
    try {
      await documentApi.delete(docId);
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
      toast.success('Document deleted');
    } catch (error) {
      toast.error('Failed to delete document');
    }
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
        <div className="mb-6">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </button>
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-gray-900">Passport Application</h1>
            <AutosaveIndicator isSaving={isSaving} lastSaved={lastSaved} />
          </div>
        </div>

        <ProgressStepper steps={STEPS} currentStep={currentStep} className="mb-8" />

        <Card>
          {currentStep === 1 && (
            <PersonalDetailsStep
              formData={formData}
              onChange={handleFieldChange}
              errors={errors}
            />
          )}

          {currentStep === 2 && (
            <FamilyDetailsStep
              formData={formData}
              onChange={handleFieldChange}
              errors={errors}
            />
          )}

          {currentStep === 3 && (
            <AddressStep
              formData={formData}
              onChange={handleAddressChange}
              errors={errors}
            />
          )}

          {currentStep === 4 && (
            <DocumentsStep
              documents={documents}
              onUpload={handleFileUpload}
              onDelete={handleDeleteDocument}
            />
          )}

          {currentStep === 5 && (
            <ReviewStep
              formData={formData}
              documents={documents}
              user={user}
            />
          )}

          <div className="flex justify-between mt-8 pt-6 border-t">
            <Button
              variant="secondary"
              onClick={handlePrev}
              disabled={currentStep === 1}
              className="gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Previous
            </Button>

            {currentStep < 5 ? (
              <Button onClick={handleNext} className="gap-2">
                Next
                <ArrowRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button onClick={handleSubmit} isLoading={isSubmitting} className="gap-2">
                <Save className="w-4 h-4" />
                Submit Application
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

function PersonalDetailsStep({
  formData,
  onChange,
  errors,
}: {
  formData: Partial<ApplicationFormData>;
  onChange: (field: string, value: string) => void;
  errors: FormErrors;
}) {
  return (
    <div className="space-y-5">
      <h2 className="text-lg font-semibold text-gray-900">Personal Details</h2>

      <div className="grid sm:grid-cols-2 gap-4">
        <Input
          label="First Name"
          value={formData.firstName || ''}
          onChange={(e) => onChange('firstName', e.target.value)}
          error={errors.firstName}
          required
        />
        <Input
          label="Last Name"
          value={formData.lastName || ''}
          onChange={(e) => onChange('lastName', e.target.value)}
        />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <Input
          label="Date of Birth"
          type="date"
          value={formData.dob || ''}
          onChange={(e) => onChange('dob', e.target.value)}
          error={errors.dob}
          required
        />
        <Select
          label="Gender"
          value={formData.gender || ''}
          onChange={(e) => onChange('gender', e.target.value)}
          error={errors.gender}
          required
          options={[
            { value: 'male', label: 'Male' },
            { value: 'female', label: 'Female' },
            { value: 'other', label: 'Other' },
          ]}
          placeholder="Select gender"
        />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <Select
          label="Marital Status"
          value={formData.maritalStatus || ''}
          onChange={(e) => onChange('maritalStatus', e.target.value)}
          error={errors.maritalStatus}
          required
          options={[
            { value: 'single', label: 'Single' },
            { value: 'married', label: 'Married' },
            { value: 'divorced', label: 'Divorced' },
            { value: 'widowed', label: 'Widowed' },
          ]}
          placeholder="Select status"
        />
        <Input
          label="Place of Birth"
          value={formData.placeOfBirth || ''}
          onChange={(e) => onChange('placeOfBirth', e.target.value)}
          error={errors.placeOfBirth}
          required
        />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <Input
          label="Email"
          type="email"
          value={formData.email || ''}
          onChange={(e) => onChange('email', e.target.value)}
          error={errors.email}
          required
        />
        <Input
          label="Phone"
          type="tel"
          value={formData.phone || ''}
          onChange={(e) => onChange('phone', e.target.value)}
          error={errors.phone}
          required
        />
      </div>

      <Input
        label="Visible Distinguishing Mark"
        value={formData.visibleDistinguishingMark || ''}
        onChange={(e) => onChange('visibleDistinguishingMark', e.target.value)}
      />

      <Select
        label="Educational Qualification"
        value={formData.educationalQualification || ''}
        onChange={(e) => onChange('educationalQualification', e.target.value)}
        options={[
          { value: 'below_10', label: 'Below 10th' },
          { value: '10th', label: '10th Pass' },
          { value: '12th', label: '12th Pass' },
          { value: 'graduate', label: 'Graduate' },
          { value: 'post_graduate', label: 'Post Graduate' },
        ]}
        placeholder="Select qualification"
      />
    </div>
  );
}

function FamilyDetailsStep({
  formData,
  onChange,
  errors,
}: {
  formData: Partial<ApplicationFormData>;
  onChange: (field: string, value: string) => void;
  errors: FormErrors;
}) {
  return (
    <div className="space-y-5">
      <h2 className="text-lg font-semibold text-gray-900">Family Details</h2>

      <Input
        label="Father's Full Name"
        value={formData.fatherName || ''}
        onChange={(e) => onChange('fatherName', e.target.value)}
        error={errors.fatherName}
        required
      />

      <Input
        label="Mother's Full Name"
        value={formData.motherName || ''}
        onChange={(e) => onChange('motherName', e.target.value)}
        error={errors.motherName}
        required
      />

      <Input
        label="Spouse's Full Name (if married)"
        value={formData.spouseName || ''}
        onChange={(e) => onChange('spouseName', e.target.value)}
        error={errors.spouseName}
      />

      <Select
        label="Employment Type"
        value={formData.employmentType || ''}
        onChange={(e) => onChange('employmentType', e.target.value)}
        error={errors.employmentType}
        required
        options={[
          { value: 'government', label: 'Government Servant' },
          { value: 'private', label: 'Private Sector' },
          { value: 'public', label: 'Public Sector' },
          { value: 'self_employed', label: 'Self Employed' },
          { value: 'student', label: 'Student' },
          { value: 'retired', label: 'Retired' },
          { value: 'homemaker', label: 'Homemaker' },
          { value: 'other', label: 'Other' },
        ]}
        placeholder="Select employment type"
      />

      <Input
        label="Organization Name (if employed)"
        value={formData.organizationName || ''}
        onChange={(e) => onChange('organizationName', e.target.value)}
      />
    </div>
  );
}

function AddressStep({
  formData,
  onChange,
  errors,
}: {
  formData: Partial<ApplicationFormData>;
  onChange: (type: 'permanent' | 'present', field: string, value: string) => void;
  errors: FormErrors;
}) {
  const permAddr = formData.permanentAddress || { address: '', city: '', state: '', pincode: '' };
  const presAddr = formData.presentAddress || { address: '', city: '', state: '', pincode: '' };

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold text-gray-900">Address Details</h2>

      <div className="bg-gray-50 rounded-xl p-6">
        <h3 className="font-medium text-gray-900 mb-4">Permanent Address</h3>
        <div className="space-y-4">
          <Input
            label="Address"
            value={permAddr.address}
            onChange={(e) => onChange('permanent', 'address', e.target.value)}
            error={errors['permanentAddress.address']}
            required
            placeholder="House No., Street, Area"
          />
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="City"
              value={permAddr.city}
              onChange={(e) => onChange('permanent', 'city', e.target.value)}
              error={errors['permanentAddress.city']}
              required
            />
            <Input
              label="State"
              value={permAddr.state}
              onChange={(e) => onChange('permanent', 'state', e.target.value)}
              error={errors['permanentAddress.state']}
              required
            />
          </div>
          <Input
            label="Pincode"
            value={permAddr.pincode}
            onChange={(e) => onChange('permanent', 'pincode', e.target.value)}
            error={errors['permanentAddress.pincode']}
            required
            maxLength={6}
          />
        </div>
      </div>

      <div className="bg-gray-50 rounded-xl p-6">
        <h3 className="font-medium text-gray-900 mb-4">Present Address</h3>
        <div className="space-y-4">
          <Input
            label="Address"
            value={presAddr.address}
            onChange={(e) => onChange('present', 'address', e.target.value)}
            error={errors['presentAddress.address']}
            required
            placeholder="House No., Street, Area"
          />
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="City"
              value={presAddr.city}
              onChange={(e) => onChange('present', 'city', e.target.value)}
              error={errors['presentAddress.city']}
              required
            />
            <Input
              label="State"
              value={presAddr.state}
              onChange={(e) => onChange('present', 'state', e.target.value)}
              error={errors['presentAddress.state']}
              required
            />
          </div>
          <Input
            label="Pincode"
            value={presAddr.pincode}
            onChange={(e) => onChange('present', 'pincode', e.target.value)}
            error={errors['presentAddress.pincode']}
            required
            maxLength={6}
          />
        </div>
      </div>
    </div>
  );
}

function DocumentsStep({
  documents,
  onUpload,
  onDelete,
}: {
  documents: Document[];
  onUpload: (type: string, file: File) => void;
  onDelete: (id: string) => void;
}) {
  const [uploading, setUploading] = useState<string | null>(null);

  const handleFileChange = async (type: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploading(type);
      await onUpload(type, file);
      setUploading(null);
    }
  };

  return (
    <div className="space-y-5">
      <h2 className="text-lg font-semibold text-gray-900">Document Upload</h2>

      <div className="bg-primary-50 rounded-xl p-4 text-sm text-primary-700">
        <p>Please upload clear, readable copies of your documents. Accepted formats: JPEG, PNG, PDF (max 10MB)</p>
      </div>

      <div className="space-y-4">
        {DOCUMENT_TYPES.map((docType) => {
          const uploaded = documents.find((d) => d.type === docType.id);

          return (
            <div
              key={docType.id}
              className={clsx(
                'border-2 border-dashed rounded-xl p-6 transition-colors',
                uploaded ? 'border-success-300 bg-success-50' : 'border-gray-300'
              )}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={clsx(
                      'w-10 h-10 rounded-lg flex items-center justify-center',
                      uploaded ? 'bg-success-100' : 'bg-gray-100'
                    )}
                  >
                    {uploaded ? (
                      <CheckCircle className="w-5 h-5 text-success-600" />
                    ) : (
                      <FileText className="w-5 h-5 text-gray-400" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{docType.label}</p>
                    <p className="text-sm text-gray-500">
                      {uploaded ? uploaded.originalName : 'No file uploaded'}
                      {docType.required && <span className="text-error-500 ml-1">*</span>}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {uploaded ? (
                    <>
                      <span className="text-xs text-success-600 font-medium">
                        {(uploaded.size / 1024).toFixed(1)} KB
                      </span>
                      <button
                        onClick={() => onDelete(uploaded.id)}
                        className="p-2 text-gray-400 hover:text-error-500 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <label className="inline-flex items-center justify-center px-3 py-1.5 border-2 border-primary-600 text-primary-600 hover:bg-primary-50 rounded-lg text-sm font-medium cursor-pointer">
                      <Upload className="w-4 h-4 mr-1" />
                      {uploading === docType.id ? 'Uploading...' : 'Upload'}
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.pdf"
                        className="hidden"
                        onChange={(e) => handleFileChange(docType.id, e)}
                        disabled={uploading !== null}
                      />
                    </label>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ReviewStep({
  formData,
  documents,
  user,
}: {
  formData: Partial<ApplicationFormData>;
  documents: Document[];
  user: any;
}) {
  const requiredDocs = DOCUMENT_TYPES.filter((d) => d.required);
  const uploadedTypes = documents.map((d) => d.type);
  const allDocsUploaded = requiredDocs.every((d) => uploadedTypes.includes(d.id));

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold text-gray-900">Review Your Application</h2>

      <div className="space-y-4">
        <div className="bg-gray-50 rounded-xl p-6">
          <h3 className="font-medium text-gray-900 mb-3">Personal Information</h3>
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Name:</span>
              <p className="font-medium">{formData.firstName} {formData.lastName}</p>
            </div>
            <div>
              <span className="text-gray-500">Date of Birth:</span>
              <p className="font-medium">{formData.dob || user?.dob}</p>
            </div>
            <div>
              <span className="text-gray-500">Gender:</span>
              <p className="font-medium capitalize">{formData.gender}</p>
            </div>
            <div>
              <span className="text-gray-500">Marital Status:</span>
              <p className="font-medium capitalize">{formData.maritalStatus}</p>
            </div>
          </div>
        </div>

        <div className="bg-gray-50 rounded-xl p-6">
          <h3 className="font-medium text-gray-900 mb-3">Family Information</h3>
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Father's Name:</span>
              <p className="font-medium">{formData.fatherName}</p>
            </div>
            <div>
              <span className="text-gray-500">Mother's Name:</span>
              <p className="font-medium">{formData.motherName}</p>
            </div>
          </div>
        </div>

        <div className="bg-gray-50 rounded-xl p-6">
          <h3 className="font-medium text-gray-900 mb-3">Documents</h3>
          <div className="space-y-2">
            {DOCUMENT_TYPES.map((doc) => {
              const uploaded = documents.find((d) => d.type === doc.id);
              return (
                <div key={doc.id} className="flex items-center gap-2 text-sm">
                  {uploaded ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-success-500" />
                      <span>{doc.label}</span>
                    </>
                  ) : doc.required ? (
                    <>
                      <X className="w-4 h-4 text-error-500" />
                      <span className="text-error-500">{doc.label} (Required)</span>
                    </>
                  ) : (
                    <>
                      <span className="w-4 h-4 text-gray-300">-</span>
                      <span className="text-gray-500">{doc.label}</span>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {!allDocsUploaded && (
        <div className="bg-warning-50 border border-warning-200 rounded-xl p-4 text-sm text-warning-700">
          Please upload all required documents before submitting.
        </div>
      )}
    </div>
  );
}
