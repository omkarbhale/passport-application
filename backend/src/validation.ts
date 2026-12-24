import { z } from 'zod';

// Keep these rules in sync with frontend/src/utils/applicationValidation.ts.

export const REQUIRED_DOCUMENTS = ['aadhar', 'address_proof', 'photo'];

const required = (label: string) =>
  z.string({ error: `${label} is required` }).trim().min(1, `${label} is required`);

const isPastDate = (value: string) => {
  const date = new Date(`${value}T00:00:00Z`);
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(date.getTime()) &&
    date.toISOString().startsWith(value) &&
    date.getTime() < Date.now()
  );
};

const addressSchema = (label: string) =>
  z.object(
    {
      address: required(`${label} address`),
      city: required(`${label} city`),
      state: required(`${label} state`),
      pincode: required(`${label} pincode`).regex(
        /^[1-9]\d{5}$/,
        `${label} pincode must be 6 digits`
      ),
    },
    { error: `${label} address is required` }
  );

const formSchema = z.object({
  firstName: required('First name'),
  dob: required('Date of birth').refine(isPastDate, 'Enter a valid date of birth in the past'),
  gender: required('Gender'),
  maritalStatus: required('Marital status'),
  placeOfBirth: required('Place of birth'),
  email: required('Email').pipe(z.email('Enter a valid email address')),
  phone: required('Phone').refine(
    (value) => /^(\+91|0)?[6-9]\d{9}$/.test(value.replace(/[\s-]/g, '')),
    'Enter a valid 10-digit mobile number'
  ),
  fatherName: required("Father's name"),
  motherName: required("Mother's name"),
  employmentType: required('Employment type'),
  permanentAddress: addressSchema('Permanent'),
  presentAddress: addressSchema('Present'),
});

/** Returns the problems that block submission, keyed by field. Empty means valid. */
export function validateSubmission(
  formData: Record<string, unknown>,
  documentTypes: string[]
): Record<string, string> {
  const errors: Record<string, string> = {};

  const result = formSchema.safeParse(formData);
  if (!result.success) {
    for (const issue of result.error.issues) {
      const field = issue.path.join('.');
      errors[field] ??= issue.message;
    }
  }

  const { maritalStatus, spouseName } = formData;
  if (maritalStatus === 'married' && !(typeof spouseName === 'string' && spouseName.trim())) {
    errors.spouseName = "Spouse's name is required";
  }

  for (const type of REQUIRED_DOCUMENTS) {
    if (!documentTypes.includes(type)) {
      errors[`documents.${type}`] = 'Required document is missing';
    }
  }

  return errors;
}
