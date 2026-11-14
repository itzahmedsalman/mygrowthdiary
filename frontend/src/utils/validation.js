
export function validateRequired(value, fieldName) {
  if (!String(value ?? "").trim()) {
    return `${fieldName} is required`;
  }

  return "";
}

export function validateEmail(email) {
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!pattern.test(email)) {
    return "Please enter a valid email address";
  }

  return "";
}

export function validateProgress(value) {
  const number = Number(value);

  if (
    value === "" ||
    !Number.isFinite(number) ||
    number < 0 ||
    number > 100
  ) {
    return "Progress must be between 0 and 100";
  }

  return "";
}
