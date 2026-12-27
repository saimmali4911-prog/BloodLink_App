import type { RegisterErrors, RegisterForm } from "./types";

const PK_PHONE = /^03\d{9}$/;

export function validateRegister(form: RegisterForm): RegisterErrors {
  const errors: RegisterErrors = {};

  if (form.fullName.trim().length < 3) {
    errors.fullName = "Enter your full name";
  }
  const digits = form.phone.replace(/\D/g, "");
  if (!PK_PHONE.test(digits)) {
    errors.phone = "Enter an 11-digit phone number (03XXXXXXXXX)";
  }
  if (form.city.trim().length < 2) {
    errors.city = "Enter your city";
  }
  if (form.bloodGroup === null) {
    errors.bloodGroup = "Select your blood group";
  }
  if (form.password.length < 8) {
    errors.password = "Password must be at least 8 characters";
  }

  return errors;
}
