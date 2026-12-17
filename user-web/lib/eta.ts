/** Threshold (in minutes) where the timer switches from the green sprint icon to the 30-min amber icon. */
export const EXTENDED_ETA_THRESHOLD_MINUTES = 16;

/** Returns the delivery timer icon URL matching Blinkit's ETA buckets (< 16 mins vs >= 16 mins). */
export function getDeliveryTimerIcon(
  etaMinutes: number,
  variant: 'drawer' | 'chip' = 'drawer',
): string {
  if (etaMinutes >= EXTENDED_ETA_THRESHOLD_MINUTES) {
    return 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/blinkit-parity/icons/timer-30.png';
  }
  if (variant === 'chip') {
    return 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=90/assets/eta-icons/15-mins-filled.png';
  }
  return 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/blinkit-parity/icons/timer.png';
}
