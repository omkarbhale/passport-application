import type { Address, ApplicationFormData } from '@/types';

// Keep these rules in sync with backend/src/validation.ts, which has the final say.

export type FormErrors = Record<string, string>;

const isPastDate = (value: string) => {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.getTime() < Date.now();
};

function validatePersonal(data: Partial<ApplicationFormData>): FormErrors {
  const errors: FormErrors = {};
  if (!data.firstName?.trim()) errors.firstName = 'First name is required';
  if (!data.dob) errors.dob = 'Date of birth is required';
  else if (!isPastDate(data.dob)) errors.dob = 'Enter a valid date of birth in the past';
  if (!data.gender) errors.gender = 'Gender is required';
  if (!data.maritalStatus) errors.maritalStatus = 'Marital status is required';
  if (!data.placeOfBirth?.trim()) errors.placeOfBirth = 'Place of birth is required';
  if (!data.email?.trim()) errors.email = 'Email is required';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim()))
    errors.email = 'Enter a valid email address';
  if (!data.phone?.trim()) errors.phone = 'Phone is required';
  else if (!/^(\+91|0)?[6-9]\d{9}$/.test(data.phone.replace(/[\s-]/g, '')))
    errors.phone = 'Enter a valid 10-digit mobile number';
  return errors;
}

function validateFamily(data: Partial<ApplicationFormData>): FormErrors {
  const errors: FormErrors = {};
  if (!data.fatherName?.trim()) errors.fatherName = "Father's name is required";
  if (!data.motherName?.trim()) errors.motherName = "Mother's name is required";
  if (data.maritalStatus === 'married' && !data.spouseName?.trim())
    errors.spouseName = "Spouse's name is required";
  if (!data.employmentType) errors.employmentType = 'Employment type is required';
  return errors;
}

function validateAddress(
  key: 'permanentAddress' | 'presentAddress',
  label: string,
  address?: Address
): FormErrors {
  const errors: FormErrors = {};
  if (!address?.address?.trim()) errors[`${key}.address`] = `${label} address is required`;
  if (!address?.city?.trim()) errors[`${key}.city`] = `${label} city is required`;
  if (!address?.state?.trim()) errors[`${key}.state`] = `${label} state is required`;
  if (!address?.pincode?.trim()) errors[`${key}.pincode`] = `${label} pincode is required`;
  else if (!/^[1-9]\d{5}$/.test(address.pincode.trim()))
    errors[`${key}.pincode`] = `${label} pincode must be 6 digits`;
  return errors;
}

/** Validates form steps 1-3. Documents (step 4) are checked separately. */
export function validateStep(step: number, data: Partial<ApplicationFormData>): FormErrors {
  switch (step) {
    case 1:
      return validatePersonal(data);
    case 2:
      return validateFamily(data);
    case 3:
      return {
        ...validateAddress('permanentAddress', 'Permanent', data.permanentAddress),
        ...validateAddress('presentAddress', 'Present', data.presentAddress),
      };
    default:
      return {};
  }
}
