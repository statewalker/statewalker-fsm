const CM_PER_INCH = 2.54;

/** A plant spacing in inches as whole centimetres. */
export const spacingInCm = (inches) => Math.round(inches * CM_PER_INCH);
