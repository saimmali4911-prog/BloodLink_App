import type { RegisterErrors, RegisterForm } from "./types";

const PK_PHONE = /^03\d{2}\s?\d{7}$/;

export function validateRegister(form: RegisterForm): RegisterErrors {
  const errors: RegisterErrors = {};

  if (form.fullName.trim().length < 3) {
    errors.fullName = "Enter your full name";
  }
  if (!PK_PHONE.test(form.phone.trim())) {
    errors.phone = "Use the format 03XX XXXXXXX";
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
