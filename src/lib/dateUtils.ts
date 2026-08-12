export const parseFirebaseDate = (dateVal: any): Date => {
  if (!dateVal) return new Date();
  if (typeof dateVal.toDate === 'function') {
    return dateVal.toDate();
  }
  if (typeof dateVal === 'string' || typeof dateVal === 'number') {
    return new Date(dateVal);
  }
  return new Date();
};
