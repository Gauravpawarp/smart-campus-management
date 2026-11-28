interface Proof {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}
interface Options {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  prefill: { name: string; email: string };
  handler: (proof: Proof) => void;
  modal: { ondismiss: () => void };
}
type Gateway = new (options: Options) => { open: () => void; on: (event: string, fn: () => void) => void };
declare global {
  interface Window {
    Razorpay?: Gateway;
  }
}
let loading: Promise<Gateway> | undefined;
export function checkout(): Promise<Gateway> {
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  loading ??= new Promise<Gateway>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () =>
      window.Razorpay ? resolve(window.Razorpay) : reject(new Error('Checkout could not start'));
    script.onerror = () => {
      script.remove();
      reject(new Error('Razorpay Checkout could not be loaded'));
    };
    document.head.append(script);
  }).catch((error) => {
    loading = undefined;
    throw error;
  });
  return loading;
}
export type { Proof };
